/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
const { he_query } = require('../config/he_db');
const { he_economy, he_cloud, he_reserveChat, he_limit } = require('../config/he_cloud');
const he_budgetModel = 'Qwen/Qwen2.5-7B-Instruct';

// 公开演示环境只允许用户明确选择的单次聊天访问云端。
function he_serviceFor(he_provider, he_model, he_requested = false) {
  if (!he_economy) return he_resolveLlmService(he_provider, he_model);
  const he_service = he_resolveLlmService('siliconflow', he_budgetModel);
  if (!he_requested || !he_cloud || !he_limit) return { ...he_service, key: '', configured: false };
  return he_service;
}
const { he_sendSuccess, he_sendError } = require('../utils/he_response');
const { he_check, he_text, he_choice } = require('../utils/he_validation');
const {
  he_resolveLlmService,
  he_getModels,
  he_getProviders,
  he_sendChat,
  he_sendChatStream,
  he_normalizeUsage,
  he_estimateCost
} = require('../models/he_llm');
const {
  he_listDocuments,
  he_createDocument,
  he_deleteDocument,
  he_rankDocuments
} = require('../models/he_knowledge');
const {
  he_reviewSystemPrompt,
  he_extractJson,
  he_validateReview,
  he_localAnalyzeReview,
  he_fallbackReviewResult
} = require('../models/he_review');
const {
  he_listSessions,
  he_getSession,
  he_createSession,
  he_renameSession,
  he_deleteSession,
  he_listMessages,
  he_appendExchange,
  he_compressSessionIfNeeded,
  he_saveAiRun,
  he_listAiRuns
} = require('../models/he_aiSessions');

function he_bindAbort(he_res) {
  const he_abort = new AbortController();
  he_res.once('close', () => {
    if (!he_res.writableEnded) he_abort.abort();
  });
  return he_abort;
}

function he_initSse(he_res) {
  he_res.status(200);
  he_res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  he_res.setHeader('Cache-Control', 'no-cache, no-transform');
  he_res.setHeader('Connection', 'keep-alive');
  he_res.setHeader('X-Accel-Buffering', 'no');
  he_res.flushHeaders();
  return (he_payload) => {
    if (he_res.destroyed || he_res.writableEnded) return;
    he_res.write(`data: ${JSON.stringify(he_payload)}\n\n`);
    if (typeof he_res.flush === 'function') he_res.flush();
  };
}

function he_mapLlmError(he_err, he_serviceName) {
  if (he_err.he_status === 429) return he_err;
  if (he_err.name === 'AbortError' || he_err.name === 'TimeoutError') {
    return Object.assign(new Error('等待大模型回复超时，请稍后重试。'), { he_status: 504 });
  }
  if (he_err.he_status && he_err.he_status >= 400) return he_err;
  const he_msg = he_err.code ? `${he_serviceName}服务连接失败（${he_err.code}），请检查网络或配置。` : he_err.message;
  return Object.assign(new Error(he_msg), { he_status: 502 });
}

async function he_matchCampusProducts(he_question) {
  const he_products = await he_query(
    `SELECT p.id, p.title, p.shop, p.image, p.price, p.original_price, p.sales, p.rating, p.address, p.description, p.tags, c.name AS category_name
     FROM he_products p
     JOIN he_categories c ON c.id = p.category_id
     WHERE p.status = 'active'
     ORDER BY p.sales DESC, p.id ASC`
  );
  if (!he_products.length) return { all: [], matched: [] };

  const he_q = String(he_question || '').toLowerCase();
  const he_priceCapMatch = he_q.match(/(\d+(?:\.\d+)?)\s*元\s*(?:以内|以下|左右)?/);
  const he_priceCap = he_priceCapMatch ? Number(he_priceCapMatch[1]) : null;
  const he_terms = (he_q.match(/[\p{Script=Han}]{2,}|[a-z0-9]+/gu) || []);

  const he_scored = he_products.map((he_p) => {
    let he_score = 0;
    const he_blob = `${he_p.title} ${he_p.shop} ${he_p.category_name} ${he_p.tags} ${he_p.description} ${he_p.address}`.toLowerCase();
    for (const he_t of he_terms) {
      if (he_blob.includes(he_t)) he_score += 3;
      for (let he_i = 0; he_i < he_t.length - 1; he_i += 1) {
        if (he_blob.includes(he_t.slice(he_i, he_i + 2))) he_score += 1;
      }
    }
    if (he_q.includes('热') && /热|火锅|现炒|米饭|拿铁/.test(he_blob)) he_score += 2;
    if (he_q.includes('便宜') || he_q.includes('省钱') || he_q.includes('特价')) {
      he_score += Math.max(0, 20 - he_p.price) * 0.2;
    }
    if (he_priceCap !== null && he_p.price <= he_priceCap) he_score += 4;
    if (he_priceCap !== null && he_p.price > he_priceCap) he_score -= 3;
    return { product: he_p, score: he_score };
  });

  he_scored.sort((he_a, he_b) => he_b.score - he_a.score || he_b.product.sales - he_a.product.sales);
  const he_topHits = he_scored.filter((he_x) => he_x.score > 0).slice(0, 3).map((he_x) => he_x.product);
  const he_matched = he_topHits.length ? he_topHits : he_products.slice(0, 3);
  return { all: he_products, matched: he_matched };
}

function he_buildSystemPrompt(he_persona, he_catalog, he_summary) {
  const he_menuLines = he_catalog
    .slice(0, 12)
    .map((he_p) => `- [ID:${he_p.id}] ${he_p.title} | 店铺：${he_p.shop} | 分类：${he_p.category_name} | 现价 ¥${he_p.price}（原价 ¥${he_p.original_price}）| 评分 ${he_p.rating} | 地址：${he_p.address}`)
    .join('\n');

  const he_basePrompt = he_persona === 'support'
    ? [
        '你是大连东软信息学院（软件园校区）美团校园生活服务的专属在线客服。',
        '职责范围：仅回答校园商户营业时间（日常 07:00–21:30）、招牌菜品价格与店铺、校内配送/自提范围（食堂取餐区、A/B座教学楼架、宿舍东门南门）、退换货与售后规则、每日神券领取说明。',
        '安全约束：绝不索要用户密码、token 或验证码；绝不虚构不存在的商品或订单操作；遇到与校园美团服务无关的问题（如代写代码、闲聊八卦、高风险政治医疗建议等），请礼貌说明客服范围并引导用户留言或切换至「小团助手」。',
        '当前校园在售商品清单如下（务必严格引用以下真实价格与店铺名称）：',
        he_menuLines
      ]
    : [
        '你是大连东软信息学院（软件园校区）美团校园生活助手「小团」，亲切、简洁、实用。',
        '请结合下方真实在售数据库商品清单，用 Markdown（加粗店铺名、分条推荐）为同学推荐最合适的餐品、饮品、团购或住宿方案，不要编造未上架的商品或虚假价格。',
        '当前在售商品清单：',
        he_menuLines
      ];

  if (he_summary) {
    he_basePrompt.push(`历史较早对话摘要（供上下文参考）：${he_summary}`);
  }
  return he_basePrompt.join('\n');
}

function he_buildChatFallback(he_persona, he_userText, he_matched, he_ragHints) {
  const he_q = String(he_userText || '').trim();
  if (he_persona === 'support') {
    const he_offTopic = /写代码|python|java|作业|股票|天气|数学|翻译/i.test(he_q)
      && !/餐|饭|茶|喝|咖啡|火锅|配送|几点|营业|退款|售后|券|店|买|订/.test(he_q);
    if (he_offTopic) {
      return [
        '您好！我是**美团软件园校园在线客服**，仅负责解答**校园商户营业时间、招牌菜品与价格、校内配送自提范围、退款售后及神券规则**相关问题。',
        '',
        '您咨询的内容超出校园客服服务范围，建议留言说明需求，或切换到「**小团助手**」标签继续咨询。'
      ].join('\n');
    }
    const he_docLines = he_ragHints.length
      ? he_ragHints.map((he_s, he_idx) => `${he_idx + 1}. ${he_s.text}`).join('\n')
      : '校园食堂与周边商户日常营业时间为 07:00–21:30，支持到店自取或校内配送。';
    const he_prodLines = he_matched
      .map((he_p) => `- **${he_p.shop}**｜${he_p.title}（¥${he_p.price}，地址：${he_p.address}）`)
      .join('\n');
    return he_prodLines ? `${he_docLines}\n\n**相关在售服务**\n${he_prodLines}` : he_docLines;
  }

  if (!he_matched.length) return '附近暂时没有在售商品，稍后再来看看吧。';
  const he_recList = he_matched
    .map((he_p) => `**${he_p.title}** · ¥${he_p.price} · ★ ${he_p.rating}\n${he_p.shop}（${he_p.address}）`)
    .join('\n\n');

  return [
    '在软件园校区附近，可以看看这几款。',
    '',
    he_recList,
    '',
    '点下方商品卡片就能看详情。'
  ].join('\n');
}

async function he_streamTextChunks(he_writeSse, he_text) {
  const he_step = 8;
  for (let he_i = 0; he_i < he_text.length; he_i += he_step) {
    he_writeSse({ type: 'delta', text: he_text.slice(he_i, he_i + he_step) });
    await new Promise((he_r) => setTimeout(he_r, 12));
  }
}

function he_getAiConfig(he_req, he_res) {
  if (he_economy) {
    const he_service = he_serviceFor('siliconflow', he_budgetModel, true);
    return he_sendSuccess(he_res, {
      economy: true, dailyLimit: he_cloud ? he_limit : 0,
      defaultProvider: he_service.provider, defaultModel: he_budgetModel,
      providers: [{ id: he_service.provider, name: he_service.name, defaultModel: he_budgetModel, configured: he_service.configured }],
      models: he_getModels('siliconflow').filter((he_model) => he_model.id === he_budgetModel)
    });
  }
  const he_providers = he_getProviders();
  const he_models = he_getModels();
  const he_defaultProvider = he_providers.find((he_p) => he_p.configured)?.id || 'siliconflow';
  const he_defaultModel = he_providers.find((he_p) => he_p.id === he_defaultProvider)?.defaultModel || he_models[0]?.id || '';
  return he_sendSuccess(he_res, {
    defaultProvider: he_defaultProvider,
    defaultModel: he_defaultModel,
    providers: he_providers,
    models: he_models
  });
}

async function he_getSessions(he_req, he_res) {
  return he_sendSuccess(he_res, await he_listSessions());
}

async function he_postSession(he_req, he_res) {
  const he_session = await he_createSession(he_req.body || {});
  return he_sendSuccess(he_res, he_session, '会话创建成功', 201);
}

async function he_putSession(he_req, he_res) {
  const he_session = await he_renameSession(he_req.params.id, he_req.body?.title);
  return he_sendSuccess(he_res, he_session, '会话已重命名');
}

async function he_removeSession(he_req, he_res) {
  return he_sendSuccess(he_res, await he_deleteSession(he_req.params.id), '会话已删除');
}

async function he_getSessionMessages(he_req, he_res) {
  const he_session = await he_getSession(he_req.params.id);
  const he_messages = await he_listMessages(he_session.id);
  return he_sendSuccess(he_res, { session: he_session, messages: he_messages });
}

async function he_postChat(he_req, he_res) {
  const he_body = he_req.body || {};
  const he_persona = he_choice(he_body.persona || 'assistant', ['assistant', 'support'], 'persona');
  const he_provider = he_choice(he_body.provider || 'siliconflow', ['siliconflow', 'qiniu'], 'provider');
  const he_wantStream = he_body.stream === true;
  const he_service = he_serviceFor(he_provider, he_body.model || '', he_body.cloud === true);

  let he_userMessage = '';
  let he_historyMsgs = [];
  let he_session = null;

  if (Array.isArray(he_body.messages) && he_body.messages.length) {
    he_check(he_body.messages.length <= 20, '单次最多携带 20 条上下文消息');
    for (const he_m of he_body.messages) {
      he_check(
        he_m && ['user', 'assistant'].includes(he_m.role) && typeof he_m.content === 'string' && he_m.content.trim() && he_m.content.length <= 4000,
        'messages 格式无效'
      );
    }
    const he_last = he_body.messages[he_body.messages.length - 1];
    he_check(he_last.role === 'user', '最后一条消息必须为用户提问');
    he_userMessage = he_last.content.trim();
    he_historyMsgs = he_body.messages.slice(0, -1).map((he_m) => ({ role: he_m.role, content: he_m.content.trim() }));
  } else {
    he_userMessage = he_text(he_body.message, 'message');
    he_check(he_userMessage.length <= 4000, '提问内容不能超过 4000 字符');
  }

  if (he_economy && he_body.cloud === true) {
    he_check(he_userMessage.length <= 300, '单次云端提问最多 300 字');
    if (!he_service.configured) return he_sendError(he_res, '云端未启用，请使用本地推荐', 503, 503);
    if (!(await he_reserveChat())) return he_sendError(he_res, '今日云端额度已用完，请使用本地推荐', 429, 429);
  }
  if (he_body.sessionId !== undefined && he_body.sessionId !== null && he_body.sessionId !== '') {
    he_session = await he_getSession(he_body.sessionId);
    if (!he_historyMsgs.length) {
      const he_savedRows = await he_listMessages(he_session.id);
      he_historyMsgs = he_savedRows.slice(-8).map((he_r) => ({ role: he_r.role, content: he_r.content }));
    }
  } else if (he_body.persist !== false) {
    he_session = await he_createSession({
      title: he_userMessage.slice(0, 22),
      persona: he_persona,
      provider: he_service.provider,
      model: he_service.model
    });
  }

  const { all: he_catalog, matched: he_matched } = await he_matchCampusProducts(he_userMessage);
  const he_systemPrompt = he_economy
    ? he_buildSystemPrompt(he_persona, he_matched.slice(0, 3), '').slice(0, 750) + '\n用中文在 80 字内回答。'
    : he_buildSystemPrompt(he_persona, he_catalog, he_session?.summary || '');
  const he_llmMessages = [
    { role: 'system', content: he_systemPrompt },
    ...(he_economy ? [] : he_historyMsgs.slice(-8)),
    { role: 'user', content: he_userMessage }
  ];

  console.log('[he_llm_req] /api/ai/chat', {
    provider: he_service.provider,
    model: he_service.model,
    persona: he_persona,
    configured: he_service.configured,
    sessionId: he_session?.id || null,
    messagesCount: he_llmMessages.length,
    userMessage: he_userMessage
  });

  const he_abort = he_bindAbort(he_res);
  const he_matchedPublic = he_matched.map((he_p) => ({
    id: he_p.id,
    title: he_p.title,
    shop: he_p.shop,
    price: he_p.price,
    original_price: he_p.original_price,
    image: he_p.image,
    rating: he_p.rating
  }));

  if (he_wantStream) {
    const he_write = he_initSse(he_res);
    he_write({
      type: 'meta',
      sessionId: he_session?.id || null,
      provider: he_service.provider,
      model: he_service.model,
      persona: he_persona,
      matchedProducts: he_matchedPublic
    });
    try {
      let he_replyText = '';
      let he_usage;
      let he_actualModel = he_service.model;
      let he_mode = 'llm';

      if (he_service.configured) {
        const he_resStream = await he_sendChatStream(
          he_llmMessages,
          he_service,
          he_abort.signal,
          { temperature: he_persona === 'support' ? 0.25 : 0.65, maxTokens: he_economy ? 160 : 768 },
          (he_delta) => he_write({ type: 'delta', text: he_delta })
        );
        he_replyText = he_resStream.content;
        he_usage = he_resStream.usage;
        he_actualModel = he_resStream.model;
      } else {
        he_mode = 'local-fallback';
        const he_ragHints = he_persona === 'support' ? await he_rankDocuments(he_userMessage, null, he_abort.signal, 2) : [];
        he_replyText = he_buildChatFallback(he_persona, he_userMessage, he_matched, he_ragHints);
        await he_streamTextChunks(he_write, he_replyText);
        he_usage = he_normalizeUsage(null, he_llmMessages, he_replyText);
      }

      let he_comp = { compressed: false, summary: he_session?.summary || '' };
      if (he_session) {
        await he_appendExchange(he_session.id, he_userMessage, he_replyText, he_usage, {
          persona: he_persona,
          provider: he_service.provider,
          model: he_actualModel
        });
        he_comp = await he_compressSessionIfNeeded(he_session.id, !he_economy && he_service.configured ? he_service : null, he_abort.signal);
      }

      const he_cost = he_estimateCost(he_actualModel, he_usage);
      console.log('[he_llm_res] /api/ai/chat', { mode: he_mode, model: he_actualModel, replyPreview: he_replyText.slice(0, 120), usage: he_usage });

      he_write({
        type: 'done',
        data: {
          reply: he_replyText,
          mode: he_mode,
          provider: he_service.provider,
          model: he_actualModel,
          persona: he_persona,
          sessionId: he_session?.id || null,
          compressed: he_comp.compressed,
          summary: he_comp.summary,
          usage: he_usage,
          cost: he_cost,
          matchedProducts: he_matchedPublic
        }
      });
      return he_res.end();
    } catch (he_err) {
      if (he_res.destroyed) return;
      const he_mapped = he_mapLlmError(he_err, he_service.name);
      console.error('[he_llm_error] /api/ai/chat:', he_mapped.message);
      he_write({ type: 'error', code: he_mapped.he_status || 502, msg: he_mapped.message });
      return he_res.end();
    }
  }

  try {
    let he_replyText = '';
    let he_usage;
    let he_actualModel = he_service.model;
    let he_mode = 'llm';

    if (he_service.configured) {
      const he_chatResult = await he_sendChat(he_llmMessages, he_service, he_abort.signal, {
        maxTokens: he_economy ? 160 : 768,
        temperature: he_persona === 'support' ? 0.25 : 0.65
      });
      he_replyText = he_chatResult.content;
      he_usage = he_chatResult.usage;
      he_actualModel = he_chatResult.model;
    } else {
      he_mode = 'local-fallback';
      const he_ragHints = he_persona === 'support' ? await he_rankDocuments(he_userMessage, null, he_abort.signal, 2) : [];
      he_replyText = he_buildChatFallback(he_persona, he_userMessage, he_matched, he_ragHints);
      he_usage = he_normalizeUsage(null, he_llmMessages, he_replyText);
    }

    let he_comp = { compressed: false, summary: he_session?.summary || '' };
    if (he_session) {
      await he_appendExchange(he_session.id, he_userMessage, he_replyText, he_usage, {
        persona: he_persona,
        provider: he_service.provider,
        model: he_actualModel
      });
      he_comp = await he_compressSessionIfNeeded(he_session.id, !he_economy && he_service.configured ? he_service : null, he_abort.signal);
    }

    const he_cost = he_estimateCost(he_actualModel, he_usage);
    console.log('[he_llm_res] /api/ai/chat', { mode: he_mode, model: he_actualModel, replyPreview: he_replyText.slice(0, 120), usage: he_usage });

    return he_sendSuccess(
      he_res,
      {
        reply: he_replyText,
        mode: he_mode,
        provider: he_service.provider,
        model: he_actualModel,
        persona: he_persona,
        sessionId: he_session?.id || null,
        compressed: he_comp.compressed,
        summary: he_comp.summary,
        usage: he_usage,
        cost: he_cost,
        matchedProducts: he_matchedPublic
      },
      '回复成功'
    );
  } catch (he_err) {
    const he_mapped = he_mapLlmError(he_err, he_service.name);
    if (he_mapped.retryAfter) he_res.set('Retry-After', he_mapped.retryAfter);
    console.error('[he_llm_error] /api/ai/chat:', he_mapped.message);
    return he_sendError(he_res, he_mapped.message, he_mapped.he_status || 502, he_mapped.he_status || 502);
  }
}

async function he_getDocuments(he_req, he_res) {
  return he_sendSuccess(he_res, await he_listDocuments());
}

async function he_postDocument(he_req, he_res) {
  const { name: he_name, content: he_content, provider: he_provider } = he_req.body || {};
  let he_service = null;
  try {
    he_service = he_serviceFor(he_provider || 'siliconflow', '');
    if (!he_service.configured) he_service = null;
  } catch {
    he_service = null;
  }
  const he_doc = await he_createDocument(he_name, he_content, he_service, he_bindAbort(he_res).signal);
  return he_sendSuccess(he_res, he_doc, '知识库文档已切片入库', 201);
}

async function he_removeDocument(he_req, he_res) {
  return he_sendSuccess(he_res, await he_deleteDocument(he_req.params.id), '已删除知识库文档');
}

async function he_postRag(he_req, he_res) {
  const he_body = he_req.body || {};
  const he_question = he_text(he_body.question, 'question');
  he_check(he_question.length <= 2000, '问题长度不能超过 2000 字符');
  const he_provider = he_choice(he_body.provider || 'siliconflow', ['siliconflow', 'qiniu'], 'provider');
  const he_wantStream = he_body.stream === true;
  const he_service = he_serviceFor(he_provider, he_body.model || '');
  const he_abort = he_bindAbort(he_res);

  const he_sources = await he_rankDocuments(he_question, he_service.configured ? he_service : null, he_abort.signal, 3);
  const he_context = he_sources.length
    ? he_sources.map((he_s, he_idx) => `[${he_idx + 1}]（来源：${he_s.docName} · 相似度 ${he_s.score}）\n${he_s.text}`).join('\n\n')
    : '当前知识库暂无文档。';

  const he_messages = [
    {
      role: 'system',
      content: [
        '你是大连东软信息学院美团校园服务知识库问答助手。',
        '严格依据下方检索到的知识片段作答，并在正文中用 [1]、[2]、[3] 标明引用来源编号；如知识片段未提及，请如实告知未在知识库中找到。',
        '',
        he_context
      ].join('\n')
    },
    { role: 'user', content: he_question }
  ];

  console.log('[he_llm_req] /api/ai/rag', { provider: he_service.provider, model: he_service.model, question: he_question, sourcesCount: he_sources.length });

  const he_fallbackRag = () => {
    if (!he_sources.length || he_sources[0].score === 0) {
      return `在当前校园知识库中未匹配到与「${he_question}」高度相关的条款；你可以尝试补充关键词，或上传新的 .txt / .md 规则文件后再试。`;
    }
    const he_lines = he_sources
      .map((he_s, he_i) => `- **[${he_i + 1}] ${he_s.docName}**：${he_s.text}`)
      .join('\n');
    return `### 知识库检索解答\n\n根据校园服务知识库检索结果，为你整理如下 [1]：\n\n${he_lines}\n\n> 已附上可点击的来源引用卡片（当前未配云端 Key，使用本地 TF-IDF 检索摘要模式）。`;
  };

  if (he_wantStream) {
    const he_write = he_initSse(he_res);
    he_write({ type: 'meta', sources: he_sources, provider: he_service.provider, model: he_service.model });
    try {
      let he_replyText = '';
      let he_usage;
      let he_actualModel = he_service.model;
      let he_mode = 'llm';

      if (he_service.configured) {
        const he_streamRes = await he_sendChatStream(
          he_messages,
          he_service,
          he_abort.signal,
          { temperature: 0.2 },
          (he_delta) => he_write({ type: 'delta', text: he_delta })
        );
        he_replyText = he_streamRes.content;
        he_usage = he_streamRes.usage;
        he_actualModel = he_streamRes.model;
      } else {
        he_mode = 'local-fallback';
        he_replyText = he_fallbackRag();
        await he_streamTextChunks(he_write, he_replyText);
        he_usage = he_normalizeUsage(null, he_messages, he_replyText);
      }

      const he_cost = he_estimateCost(he_actualModel, he_usage);
      const he_run = await he_saveAiRun('rag', he_question, { reply: he_replyText, sources: he_sources }, { model: he_actualModel, usage: he_usage });
      console.log('[he_llm_res] /api/ai/rag', { mode: he_mode, runId: he_run.id, replyPreview: he_replyText.slice(0, 100) });

      he_write({
        type: 'done',
        data: { id: he_run.id, reply: he_replyText, sources: he_sources, mode: he_mode, provider: he_service.provider, model: he_actualModel, usage: he_usage, cost: he_cost }
      });
      return he_res.end();
    } catch (he_err) {
      if (he_res.destroyed) return;
      const he_mapped = he_mapLlmError(he_err, he_service.name);
      he_write({ type: 'error', code: he_mapped.he_status || 502, msg: he_mapped.message });
      return he_res.end();
    }
  }

  try {
    let he_replyText = '';
    let he_usage;
    let he_actualModel = he_service.model;
    let he_mode = 'llm';

    if (he_service.configured) {
      const he_chatRes = await he_sendChat(he_messages, he_service, he_abort.signal, { temperature: 0.2 });
      he_replyText = he_chatRes.content;
      he_usage = he_chatRes.usage;
      he_actualModel = he_chatRes.model;
    } else {
      he_mode = 'local-fallback';
      he_replyText = he_fallbackRag();
      he_usage = he_normalizeUsage(null, he_messages, he_replyText);
    }

    const he_cost = he_estimateCost(he_actualModel, he_usage);
    const he_run = await he_saveAiRun('rag', he_question, { reply: he_replyText, sources: he_sources }, { model: he_actualModel, usage: he_usage });
    console.log('[he_llm_res] /api/ai/rag', { mode: he_mode, runId: he_run.id, replyPreview: he_replyText.slice(0, 100) });

    return he_sendSuccess(he_res, {
      id: he_run.id,
      reply: he_replyText,
      sources: he_sources,
      mode: he_mode,
      provider: he_service.provider,
      model: he_actualModel,
      usage: he_usage,
      cost: he_cost
    });
  } catch (he_err) {
    const he_mapped = he_mapLlmError(he_err, he_service.name);
    return he_sendError(he_res, he_mapped.message, he_mapped.he_status || 502, he_mapped.he_status || 502);
  }
}

async function he_postReview(he_req, he_res) {
  const he_body = he_req.body || {};
  const he_input = he_text(he_body.text, 'text');
  he_check(he_input.length <= 2000, '评论文本不能超过 2000 字符');
  const he_provider = he_choice(he_body.provider || 'siliconflow', ['siliconflow', 'qiniu'], 'provider');
  const he_service = he_serviceFor(he_provider, he_body.model || '');
  const he_abort = he_bindAbort(he_res);

  console.log('[he_llm_req] /api/ai/review', { provider: he_service.provider, model: he_service.model, configured: he_service.configured, inputText: he_input });

  let he_result = null;
  let he_valid = false;
  let he_attempts = 0;
  let he_mode = 'llm';
  let he_usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0, estimated: true };
  let he_actualModel = he_service.model;

  if (he_service.configured) {
    let he_msgs = [
      { role: 'system', content: he_reviewSystemPrompt },
      { role: 'user', content: `待分析评论：${he_input}` }
    ];
    for (let he_try = 1; he_try <= 2; he_try += 1) {
      he_attempts = he_try;
      let he_resChat;
      try {
        he_resChat = await he_sendChat(he_msgs, he_service, he_abort.signal, { temperature: 0.1, maxTokens: 420 });
      } catch (he_err) {
        const he_mapped = he_mapLlmError(he_err, he_service.name);
        return he_sendError(he_res, he_mapped.message, he_mapped.he_status || 502, he_mapped.he_status || 502);
      }
      he_actualModel = he_resChat.model;
      he_usage = {
        prompt_tokens: he_usage.prompt_tokens + he_resChat.usage.prompt_tokens,
        completion_tokens: he_usage.completion_tokens + he_resChat.usage.completion_tokens,
        total_tokens: he_usage.total_tokens + he_resChat.usage.total_tokens,
        estimated: he_resChat.usage.estimated
      };
      const he_parsed = he_extractJson(he_resChat.content);
      const he_checkRes = he_validateReview(he_parsed);
      if (he_checkRes.ok) {
        he_result = he_parsed;
        he_valid = true;
        break;
      }
      he_msgs = [
        ...he_msgs,
        { role: 'assistant', content: he_resChat.content },
        { role: 'user', content: `输出未通过 JSON 校验：${he_checkRes.errors.join('；')}。请严格修正后仅输出一个合法 JSON 对象。` }
      ];
    }
    if (!he_valid) {
      he_result = he_fallbackReviewResult();
    }
  } else {
    he_mode = 'local-fallback';
    he_attempts = 1;
    he_result = he_localAnalyzeReview(he_input);
    he_valid = he_validateReview(he_result).ok;
    he_usage = he_normalizeUsage(null, [{ content: he_input }], JSON.stringify(he_result));
  }

  const he_cost = he_estimateCost(he_actualModel, he_usage);
  const he_run = await he_saveAiRun('review', he_input, he_result, { model: he_actualModel, usage: he_usage });
  console.log('[he_llm_res] /api/ai/review', { mode: he_mode, valid: he_valid, result: he_result });

  return he_sendSuccess(he_res, {
    id: he_run.id,
    result: he_result,
    valid: he_valid,
    attempts: he_attempts,
    mode: he_mode,
    provider: he_service.provider,
    model: he_actualModel,
    usage: he_usage,
    cost: he_cost
  });
}

async function he_getRuns(he_req, he_res) {
  const he_mode = he_req.query.mode || '';
  if (he_mode) he_choice(he_mode, ['rag', 'review'], 'mode');
  return he_sendSuccess(he_res, await he_listAiRuns(he_mode, he_req.query.limit));
}

module.exports = {
  he_getAiConfig,
  he_getSessions,
  he_postSession,
  he_putSession,
  he_removeSession,
  he_getSessionMessages,
  he_postChat,
  he_getDocuments,
  he_postDocument,
  he_removeDocument,
  he_postRag,
  he_postReview,
  he_getRuns
};
