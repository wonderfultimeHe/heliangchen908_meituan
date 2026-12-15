/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */

const he_aiState = {
  config: null,
  provider: 'siliconflow',
  model: '',
  mode: 'chat',
  persona: 'assistant',
  sessions: [],
  sessionId: null,
  messages: [],
  summary: '',
  abortController: null
};

const he_quickPromptsMap = {
  assistant: {
    title: '外卖推荐', subtitle: '按口味和预算挑好吃的', image: 'pork.jpg',
    options: [
      ['20 元吃饱', '推荐一份软件园校区20元以内的午餐，想吃肉和米饭'],
      ['清淡一点', '今天想吃清淡的蔬菜和水果，推荐几款校园餐品']
    ],
    cards: [
      ['食堂吃什么', '热菜配米饭', '推荐一份软件园食堂的热菜配米饭', 'stirfry.jpg'],
      ['来杯奶茶', '10 元以内的饮品', '软件园附近10元以内好喝的奶茶柠檬水', 'tea.jpg'],
      ['周末聚餐', '火锅还是披萨', '周末和同学两个人聚餐吃火锅还是披萨好', 'hotpot.jpg'],
      ['早八咖啡', '课前来杯热拿铁', '早上八点上课前买什么热拿铁或早点', 'coffee.jpg']
    ]
  },
  support: {
    title: '取餐指南', subtitle: '了解校内取餐安排', image: 'mixuetea.jpg',
    options: [
      ['去哪取餐', '软件园校区宿舍和教学楼附近有哪些取餐位置？'],
      ['几点关门', '食堂取餐区几点关门？']
    ],
    cards: [
      ['营业时间', '查看食堂开放时间', '软件园校区食堂取餐区几点开门和关门？', 'he_clock_color.svg'],
      ['配送范围', '能送到哪栋楼', '美团校园外卖能送到教学楼和宿舍哪些位置？', 'he_house.svg'],
      ['洒漏退款', '包装破损怎么办', '如果奶茶送到宿舍包装破损洒漏怎么申请售后退款？', 'he_bubbletea.svg'],
      ['神券规则', '怎么领券和使用', '校园每日神券在哪里领取，能和特价团一起用吗？', 'he_gift_color.svg']
    ]
  }
};

function he_renderProviderAndModels() {
  const he_provSel = document.querySelector('.he_provider_select');
  const he_modSel = document.querySelector('.he_model_select');
  const he_pill = document.querySelector('.he_key_pill');
  if (!he_provSel || !he_modSel || !he_aiState.config) return;

  const he_providers = he_aiState.config.providers || [];
  he_provSel.innerHTML = he_providers
    .map((he_p) => `<option value="${he_escapeHtml(he_p.id)}">${he_escapeHtml(he_p.name)}${he_p.configured ? ' (已配Key)' : ' (未配Key)'}</option>`)
    .join('');
  he_provSel.value = he_aiState.provider;

  const he_models = (he_aiState.config.models || []).filter((he_m) => he_m.provider === he_aiState.provider);
  he_modSel.innerHTML = he_models
    .map((he_m) => `<option value="${he_escapeHtml(he_m.id)}">${he_escapeHtml(he_m.label)}</option>`)
    .join('');
  if (he_models.some((he_m) => he_m.id === he_aiState.model)) {
    he_modSel.value = he_aiState.model;
  } else if (he_models[0]) {
    he_aiState.model = he_models[0].id;
    he_modSel.value = he_aiState.model;
  }

  const he_activeProv = he_providers.find((he_p) => he_p.id === he_aiState.provider);
  if (he_pill) {
    const he_live = Boolean(he_activeProv?.configured);
    he_pill.textContent = he_live ? `${he_activeProv.name} · 云端实时` : '本地库降级模式';
    if (he_aiState.config.economy && he_live) {
      he_pill.textContent = `默认本地推荐 · 全站每日最多 ${he_aiState.config.dailyLimit} 次云端对话`;
      document.querySelector('.he_once_cloud').hidden = false;
    }
    he_pill.classList.toggle('he_key_pill_live', he_live);
  }
}

function he_renderQuickPrompts() {
  const he_box = document.querySelector('.he_quick_prompts');
  if (!he_box) return;
  const he_group = he_quickPromptsMap[he_aiState.persona] || he_quickPromptsMap.assistant;
  document.querySelector('.he_greeting').textContent = he_aiState.persona === 'support'
    ? '嗨，遇到什么问题了？' : '嗨，我能帮你做点什么？';
  he_box.innerHTML = `
    <div class="he_prompt_feature">
      <img src="${he_imgSrc(he_group.image)}" alt="">
      <strong>${he_escapeHtml(he_group.title)}</strong>
      <span>${he_escapeHtml(he_group.subtitle)}</span>
      <div class="he_prompt_options">
        ${he_group.options.map(([he_label, he_prompt]) => `
          <button type="button" data-quick-prompt="${he_escapeHtml(he_prompt)}">${he_escapeHtml(he_label)}</button>
        `).join('')}
      </div>
    </div>
    ${he_group.cards.map(([he_title, he_subtitle, he_prompt, he_image]) => `
      <button type="button" class="he_quick_prompt_btn" data-quick-prompt="${he_escapeHtml(he_prompt)}">
        <img src="${he_imgSrc(he_image)}" alt="">
        <strong>${he_escapeHtml(he_title)}</strong>
        <span>${he_escapeHtml(he_subtitle)}</span>
      </button>
    `).join('')}`;

  document.querySelectorAll('[data-persona]').forEach((he_btn) => {
    const he_active = he_btn.dataset.persona === he_aiState.persona;
    he_btn.classList.toggle('he_sort_active', he_active);
    he_btn.setAttribute('aria-pressed', String(he_active));
  });
}

function he_renderSummaryBanner() {
  const he_banner = document.querySelector('.he_session_summary');
  if (!he_banner) return;
  if (he_aiState.summary) {
    he_banner.hidden = false;
    he_banner.textContent = `上下文压缩摘要（自动保留早期对话重点）：${he_aiState.summary}`;
  } else {
    he_banner.hidden = true;
    he_banner.textContent = '';
  }
}

function he_appendProductRow(he_wrap, he_products) {
  if (!Array.isArray(he_products) || !he_products.length) return;
  const he_row = document.createElement('div');
  he_row.className = 'he_ai_products_row';
  he_row.innerHTML = he_products.map((he_p) => `
    <a class="he_ai_prod_chip" href="./detail.html?id=${he_p.id}">
      <img src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
      <div class="he_ai_item_text">
        <div class="he_ai_item_title">${he_escapeHtml(he_p.title)}</div>
        <div class="he_ai_item_shop">${he_escapeHtml(he_p.shop)}</div>
        <strong class="he_ai_item_price">¥${he_formatYuan(he_p.price)}</strong>
      </div>
    </a>
  `).join('');
  he_wrap.appendChild(he_row);
}

function he_appendBubble(he_role, he_content, he_products = []) {
  const he_log = document.querySelector('.he_chat_log');
  if (!he_log) return null;

  const he_wrap = document.createElement('div');
  he_wrap.className = `he_msg_wrap ${he_role === 'user' ? 'he_msg_user' : 'he_msg_assistant'}`;

  const he_label = document.createElement('span');
  he_label.className = 'he_msg_role';
  he_label.textContent = he_role === 'user' ? '我' : (he_aiState.persona === 'support' ? '校园在线客服' : '小团 AI');

  const he_bubble = document.createElement('div');
  he_bubble.className = 'he_msg_bubble';
  if (he_role === 'assistant' && typeof window.he_renderMarkdown === 'function') {
    window.he_renderMarkdown(he_bubble, he_content || '正在思考...');
  } else {
    he_bubble.textContent = he_content;
  }

  he_wrap.append(he_label, he_bubble);
  he_appendProductRow(he_wrap, he_products);
  he_log.appendChild(he_wrap);
  he_log.scrollTop = he_log.scrollHeight;
  return { wrap: he_wrap, bubble: he_bubble };
}

function he_updateChatView() {
  const he_hasMessages = he_aiState.messages.length > 0;
  const he_busy = Boolean(he_aiState.abortController);
  document.querySelector('.he_chat_intro').hidden = he_hasMessages;
  document.querySelector('.he_chat_log').hidden = !he_hasMessages;
  document.querySelector('.he_chat_reset').hidden = !he_hasMessages || he_busy;
  document.querySelector('.he_rename_session_btn').disabled = !he_aiState.sessionId;
  document.querySelector('.he_del_session_btn').disabled = !he_aiState.sessionId;
  document.querySelector('.he_export_chat_btn').disabled = !he_hasMessages;
  document.querySelector('.he_ai_menu').disabled = he_busy;
  document.querySelectorAll('[data-persona]').forEach((he_btn) => { he_btn.disabled = he_busy; });
}

function he_renderChatLog() {
  const he_log = document.querySelector('.he_chat_log');
  he_log.replaceChildren();
  document.querySelector('.he_chat_status').textContent = '';
  document.querySelector('.he_ai_usage').textContent = '';
  he_updateChatView();
  for (const he_m of he_aiState.messages) {
    he_appendBubble(he_m.role, he_m.content, he_m.matchedProducts || []);
  }
}

function he_renderSessionOptions() {
  const he_sel = document.querySelector('.he_session_select');
  he_sel.innerHTML = '<option value="">新对话</option>' + he_aiState.sessions
    .map((he_s) => `<option value="${he_s.id}">${he_escapeHtml(he_s.title)} · ${he_s.persona === 'support' ? '客服' : '助手'} · ${he_s.message_count} 条</option>`)
    .join('');
  he_sel.value = he_aiState.sessionId || '';
}

function he_resetChat() {
  he_aiState.sessionId = null;
  he_aiState.messages = [];
  he_aiState.summary = '';
  document.querySelector('.he_chat_input').value = '';
  he_renderSessionOptions();
  he_renderSummaryBanner();
  he_renderQuickPrompts();
  he_renderChatLog();
}

async function he_loadSessions(he_selectId) {
  try {
    he_aiState.sessions = (await he_api('/ai/sessions')) || [];
    he_renderSessionOptions();
    if (he_selectId) await he_openSession(he_selectId);
  } catch (he_err) {
    console.error('[he_ai_sessions_error]', he_err);
    he_toast(he_err.message);
  }
}

async function he_openSession(he_id) {
  const he_data = await he_api(`/ai/sessions/${he_id}/messages`);
  he_aiState.sessionId = he_data.session.id;
  he_aiState.persona = he_data.session.persona || 'assistant';
  he_aiState.summary = he_data.session.summary || '';
  he_aiState.messages = he_data.messages || [];

  const he_sel = document.querySelector('.he_session_select');
  if (he_sel) he_sel.value = String(he_aiState.sessionId);
  he_renderQuickPrompts();
  he_renderSummaryBanner();
  he_renderChatLog();
}

async function he_consumeSse(he_response, he_handlers) {
  const he_reader = he_response.body.getReader();
  const he_decoder = new TextDecoder('utf-8');
  let he_buffer = '';

  const he_processLine = (he_line) => {
    const he_trimmed = he_line.trim();
    if (!he_trimmed.startsWith('data:')) return;
    const he_str = he_trimmed.slice(5).trim();
    if (!he_str) return;
    let he_ev;
    try {
      he_ev = JSON.parse(he_str);
    } catch {
      return;
    }
    if (he_ev.type === 'meta' && he_handlers.onMeta) he_handlers.onMeta(he_ev);
    else if (he_ev.type === 'delta' && he_handlers.onDelta) he_handlers.onDelta(he_ev.text || '');
    else if (he_ev.type === 'done' && he_handlers.onDone) he_handlers.onDone(he_ev.data);
    else if (he_ev.type === 'error') throw new Error(he_ev.msg || '模型调用失败');
  };

  while (true) {
    const { value: he_chunk, done: he_done } = await he_reader.read();
    if (he_done) break;
    he_buffer += he_decoder.decode(he_chunk, { stream: true });
    const he_lines = he_buffer.split(/\r?\n/);
    he_buffer = he_lines.pop() || '';
    for (const he_line of he_lines) he_processLine(he_line);
  }
  he_buffer += he_decoder.decode();
  if (he_buffer.trim()) he_processLine(he_buffer);
}

async function he_sendMessage(he_textRaw) {
  const he_text = String(he_textRaw || '').trim();
  const he_sendBtn = document.querySelector('.he_send_chat_btn');
  const he_cancelBtn = document.querySelector('.he_cancel_chat_btn');
  const he_status = document.querySelector('.he_chat_status');
  const he_log = document.querySelector('.he_chat_log');
  if (!he_text || he_sendBtn?.disabled) return;

  const he_userMsg = { role: 'user', content: he_text };
  he_aiState.messages.push(he_userMsg);
  he_aiState.abortController = new AbortController();
  he_updateChatView();
  he_appendBubble('user', he_text);

  const he_botNode = he_appendBubble('assistant', '正在思考…');
  he_sendBtn.disabled = true;
  he_sendBtn.hidden = true;
  he_cancelBtn.hidden = false;
  if (he_status) {
    he_status.classList.remove('he_ai_status_err');
    he_status.textContent = '正在等待小团回复...';
  }

  let he_accText = '';
  let he_doneData = null;

  try {
    const he_payload = {
      sessionId: he_aiState.sessionId,
      message: he_text,
      persona: he_aiState.persona,
      provider: he_aiState.provider,
      model: he_aiState.model,
      stream: true
    };
    const he_once = document.querySelector('.he_once_cloud');
    const he_headers = { 'Content-Type': 'application/json' };
    if (he_aiState.config?.economy && he_once.getAttribute('aria-pressed') === 'true') {
      he_once.setAttribute('aria-pressed', 'false');
      he_once.textContent = '单次云端';
      he_payload.cloud = true;
      he_headers.Authorization = 'Bearer ' + he_getToken();
    }
    console.log('[he_llm_req] POST /api/ai/chat:', he_payload);

    const he_resp = await fetch('/api/ai/chat', {
      method: 'POST',
      signal: he_aiState.abortController.signal,
        headers: he_headers,
      body: JSON.stringify(he_payload)
    });

    const he_ctype = he_resp.headers.get('Content-Type') || '';
    if (!he_resp.ok || he_ctype.includes('application/json')) {
      const he_json = await he_resp.json();
      console.log('[he_llm_res] POST /api/ai/chat:', he_json);
      if (!he_resp.ok || he_json.code !== 0) throw new Error(he_json.msg || `HTTP ${he_resp.status}`);
      he_doneData = he_json.data;
      he_accText = he_doneData.reply;
      window.he_renderMarkdown(he_botNode.bubble, he_accText);
    } else {
      await he_consumeSse(he_resp, {
        onDelta(he_piece) {
          he_accText += he_piece;
          window.he_renderMarkdown(he_botNode.bubble, he_accText);
          if (he_log) he_log.scrollTop = he_log.scrollHeight;
        },
        onDone(he_data) {
          he_doneData = he_data;
          console.log('[he_llm_res] POST /api/ai/chat (SSE done):', he_data);
        }
      });
    }

    if (!he_doneData) throw new Error('流式响应提前结束，请重试');
    he_aiState.sessionId = he_doneData.sessionId;
    he_aiState.summary = he_doneData.summary || '';
    he_aiState.messages.push({
      role: 'assistant',
      content: he_doneData.reply,
      matchedProducts: he_doneData.matchedProducts || []
    });
    he_appendProductRow(he_botNode.wrap, he_doneData.matchedProducts || []);
    he_renderSummaryBanner();

    const he_usage = he_doneData.usage || {};
    he_status.textContent = he_doneData.mode === 'llm' ? '云端大模型' : '本地推荐';
    document.querySelector('.he_ai_usage').textContent = `${he_doneData.model} · Token ${he_usage.prompt_tokens || 0}/${he_usage.completion_tokens || 0}/${he_usage.total_tokens || 0}${he_doneData.compressed ? ' · 已自动压缩历史' : ''}`;
    he_log.scrollTop = he_log.scrollHeight;
    await he_loadSessions();
  } catch (he_err) {
    console.error('[he_llm_error] /api/ai/chat:', he_err);
    he_aiState.messages.pop();
    he_botNode?.wrap.remove();
    he_log.lastElementChild?.remove();
    const he_input = document.querySelector('.he_chat_input');
    if (!he_input.value) he_input.value = he_text;
    if (he_status) {
      he_status.classList.add('he_ai_status_err');
      he_status.textContent = he_err.name === 'AbortError' ? '已停止等待回复' : he_err.message;
    }
    he_toast(he_err.name === 'AbortError' ? '已取消等待' : he_err.message);
  } finally {
    he_aiState.abortController = null;
    he_sendBtn.disabled = false;
    he_sendBtn.hidden = false;
    he_cancelBtn.hidden = true;
    he_updateChatView();
  }
}

async function he_loadDocuments() {
  const he_listEl = document.querySelector('.he_doc_list');
  if (!he_listEl) return;
  try {
    const he_docs = (await he_api('/ai/documents')) || [];
    if (!he_docs.length) {
      he_listEl.innerHTML = '<p class="he_doc_empty">暂无文档，请上传 .txt 或 .md 文件</p>';
      return;
    }
    he_listEl.innerHTML = he_docs.map((he_d) => `
      <div class="he_doc_item">
        <div class="he_ai_item_text">
          <strong class="he_doc_name">${he_escapeHtml(he_d.name)}</strong>
          <small class="he_doc_meta">${he_d.parts} 个片段 · ${he_d.size} 字节 · ${he_escapeHtml(he_d.vector_mode)}</small>
        </div>
        <button type="button" class="he_secondary_btn" data-del-doc="${he_d.id}">删除</button>
      </div>
    `).join('');
  } catch (he_err) {
    he_listEl.innerHTML = `<p class="he_doc_error">加载失败：${he_escapeHtml(he_err.message)}</p>`;
  }
}

function he_renderRagSources(he_sources) {
  const he_box = document.querySelector('.he_rag_sources');
  if (!he_box) return;
  he_box.innerHTML = (he_sources || []).map((he_s, he_idx) => `
    <div class="he_cite_card" data-cite-card="${he_idx + 1}">
      <div class="he_cite_head">
        <span>[${he_idx + 1}] ${he_escapeHtml(he_s.docName)}</span>
        <span class="he_cite_score">相似度 ${he_s.score}</span>
      </div>
      <p class="he_cite_text">${he_escapeHtml(he_s.text)}</p>
    </div>
  `).join('');
}

function he_renderReviewResult(he_data) {
  const he_box = document.querySelector('.he_review_result_box');
  if (!he_box) return;
  const he_r = he_data.result || {};
  const he_sentLabels = { positive: '正面好评', negative: '负面差评', mixed: '褒贬混合', neutral: '中性含糊' };
  const he_pct = Math.round(Number(he_r.confidence || 0) * 100);
  const he_aspectsHtml = (he_r.aspects || []).map((he_a) => `<span class="he_tag_chip">${he_escapeHtml(he_a)}</span>`).join('');
  const he_entitiesHtml = (he_r.entities || []).map((he_e) => `<span class="he_tag_chip">${he_escapeHtml(he_e.name)} (${he_escapeHtml(he_e.type)})</span>`).join('') || '<span class="he_entity_empty">未识别明确实体</span>';

  he_box.hidden = false;
  he_box.innerHTML = `
    <div class="he_review_header">
      <span class="he_sentiment_pill he_sent_${he_escapeHtml(he_r.sentiment || 'neutral')}">${he_sentLabels[he_r.sentiment] || he_r.sentiment}</span>
      <span class="he_review_confidence">置信度 ${he_pct}%</span>
      <span class="he_tag_chip">${he_r.need_review ? '需人工复核' : '校验通过'}</span>
    </div>
    <p class="he_review_summary"><strong>摘要：</strong>${he_escapeHtml(he_r.summary || '')}</p>
    <div><strong class="he_review_label">评价维度：</strong><div class="he_tags_row">${he_aspectsHtml}</div></div>
    <div><strong class="he_review_label">提取实体：</strong><div class="he_tags_row">${he_entitiesHtml}</div></div>
    <pre class="he_json_pre">${he_escapeHtml(JSON.stringify(he_r, null, 2))}</pre>
  `;
}

async function he_loadReviewRuns() {
  const he_box = document.querySelector('.he_review_runs');
  if (!he_box) return;
  try {
    const he_runs = (await he_api('/ai/runs?mode=review&limit=8')) || [];
    he_box.innerHTML = he_runs.map((he_run) => `
      <div class="he_cite_card">
        <div class="he_review_run_head">
          <span class="he_sentiment_pill he_sent_${he_escapeHtml(he_run.result?.sentiment || 'neutral')}">${he_escapeHtml(he_run.result?.sentiment || '-')}</span>
          <small class="he_review_model">${he_escapeHtml(he_run.model || '')}</small>
        </div>
        <div class="he_review_input_text">“${he_escapeHtml(he_run.input_text)}”</div>
        <div class="he_review_run_summary">摘要：${he_escapeHtml(he_run.result?.summary || '')}</div>
      </div>
    `).join('');
  } catch (he_err) {
    console.error('[he_ai_runs_error]', he_err);
  }
}

async function he_initAi() {
  he_renderBottomNav('ai');
  const he_settings = document.querySelector('.he_ai_settings');
  document.querySelector('.he_ai_menu').addEventListener('click', () => he_settings.showModal());
  he_settings.addEventListener('click', (he_event) => {
    if (he_event.target === he_settings || he_event.target.closest('.he_modal_close')) he_settings.close();
  });
  if (new URLSearchParams(location.search).get('persona') === 'support') he_aiState.persona = 'support';
  he_resetChat();

  document.querySelector('.he_provider_select')?.addEventListener('change', (he_ev) => {
    he_aiState.provider = he_ev.target.value;
    const he_p = (he_aiState.config?.providers || []).find((he_x) => he_x.id === he_aiState.provider);
    he_aiState.model = he_p?.defaultModel || '';
    he_renderProviderAndModels();
    he_toast(`已切换至 ${he_p?.name || he_aiState.provider}`);
  });

  document.querySelector('.he_model_select')?.addEventListener('change', (he_ev) => {
    he_aiState.model = he_ev.target.value;
  });

  document.querySelector('.he_ai_mode_tabs')?.addEventListener('click', (he_ev) => {
    const he_tab = he_ev.target.closest('[data-mode]');
    if (!he_tab) return;
    he_aiState.mode = he_tab.dataset.mode;
    document.querySelectorAll('.he_ai_mode_tab').forEach((he_t) => {
      const he_active = he_t.dataset.mode === he_aiState.mode;
      he_t.classList.toggle('he_sort_active', he_active);
      he_t.setAttribute('aria-selected', String(he_active));
    });
    document.querySelectorAll('.he_ai_panel').forEach((he_p) => {
      he_p.classList.toggle('he_ai_panel_active', he_p.dataset.panel === he_aiState.mode);
    });
  });

  document.querySelector('.he_once_cloud')?.addEventListener('click', (he_ev) => {
    if (!he_getToken()) return he_toast('请先登录，再选择单次云端');
    const he_once = he_ev.currentTarget;
    const he_enabled = he_once.getAttribute('aria-pressed') !== 'true';
    he_once.setAttribute('aria-pressed', String(he_enabled));
    he_once.textContent = he_enabled ? '下条云端 ✓' : '单次云端';
    if (he_enabled) he_toast('仅下一条发往硅基流动，限 300 字，请勿提供隐私信息');
  });

  document.querySelector('.he_persona_row')?.addEventListener('click', (he_ev) => {
    const he_btn = he_ev.target.closest('[data-persona]');
    if (!he_btn || he_btn.dataset.persona === he_aiState.persona) return;
    he_aiState.persona = he_btn.dataset.persona;
    he_resetChat();
  });

  document.querySelector('.he_chat_reset').addEventListener('click', he_resetChat);

  document.querySelector('.he_session_select').addEventListener('change', async (he_event) => {
    const he_id = Number(he_event.target.value);
    try {
      if (he_id) await he_openSession(he_id);
      else he_resetChat();
      he_settings.close();
      document.querySelector('[data-mode="chat"]').click();
    } catch (he_error) {
      he_toast(he_error.message);
    }
  });

  document.querySelector('.he_new_session_btn')?.addEventListener('click', async () => {
    try {
      const he_created = await he_api('/ai/sessions', {
        method: 'POST',
        body: { persona: he_aiState.persona, provider: he_aiState.provider, model: he_aiState.model }
      });
      await he_loadSessions(he_created.id);
      he_settings.close();
      document.querySelector('[data-mode="chat"]').click();
      he_toast('已创建新对话');
    } catch (he_err) {
      he_toast(he_err.message);
    }
  });

  document.querySelector('.he_rename_session_btn')?.addEventListener('click', () => {
    if (!he_aiState.sessionId) return;
    he_settings.close();
    const he_curr = he_aiState.sessions.find((he_s) => he_s.id === he_aiState.sessionId);
    he_openModal(
      '重命名对话',
      `<form class="he_rename_form">
        <input class="he_input_field" name="title" required maxlength="40" value="${he_escapeHtml(he_curr?.title || '')}">
        <button type="submit" class="he_primary_btn">保存</button>
      </form>`
    );
    document.querySelector('.he_rename_form')?.addEventListener('submit', async (he_ev) => {
      he_ev.preventDefault();
      const he_title = he_ev.target.querySelector('input[name="title"]').value.trim();
      if (!he_title) return;
      try {
        await he_api(`/ai/sessions/${he_aiState.sessionId}`, { method: 'PUT', body: { title: he_title } });
        he_closeModal();
        await he_loadSessions(he_aiState.sessionId);
        he_toast('会话名称已更新');
      } catch (he_err) {
        he_toast(he_err.message);
      }
    });
  });

  document.querySelector('.he_del_session_btn')?.addEventListener('click', async () => {
    if (!he_aiState.sessionId || !window.confirm('删除这段对话及其中的消息？')) return;
    try {
      await he_api(`/ai/sessions/${he_aiState.sessionId}`, { method: 'DELETE' });
      he_resetChat();
      await he_loadSessions();
      he_settings.close();
      he_toast('会话已删除');
    } catch (he_err) {
      he_toast(he_err.message);
    }
  });

  document.querySelector('.he_quick_prompts')?.addEventListener('click', (he_ev) => {
    const he_btn = he_ev.target.closest('[data-quick-prompt]');
    if (!he_btn) return;
    he_sendMessage(he_btn.dataset.quickPrompt);
  });

  const he_chatInput = document.querySelector('.he_chat_input');
  he_chatInput?.addEventListener('keydown', (he_ev) => {
    if (he_ev.key === 'Enter' && !he_ev.shiftKey && !he_ev.isComposing) {
      he_ev.preventDefault();
      document.querySelector('.he_chat_form')?.requestSubmit();
    }
  });

  document.querySelector('.he_chat_form')?.addEventListener('submit', (he_ev) => {
    he_ev.preventDefault();
    const he_val = he_chatInput ? he_chatInput.value : '';
    if (!he_val.trim() || he_aiState.abortController) return;
    if (he_chatInput) he_chatInput.value = '';
    he_sendMessage(he_val);
  });

  document.querySelector('.he_cancel_chat_btn')?.addEventListener('click', () => {
    he_aiState.abortController?.abort();
  });

  document.querySelector('.he_export_chat_btn')?.addEventListener('click', () => {
    if (!he_aiState.messages.length) {
      he_toast('当前会话暂无消息可导出');
      return;
    }
    const he_lines = [`# 小团 AI 对话记录`, ''];
    for (const he_m of he_aiState.messages) {
      he_lines.push(`## ${he_m.role === 'user' ? '用户' : '小团'}`, '', he_m.content, '');
    }
    const he_blob = new Blob([he_lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const he_url = URL.createObjectURL(he_blob);
    const he_a = document.createElement('a');
    he_a.href = he_url;
    he_a.download = `he-xiaotuan-chat-${Date.now()}.md`;
    document.body.appendChild(he_a);
    he_a.click();
    he_a.remove();
    URL.revokeObjectURL(he_url);
  });

  document.querySelector('.he_rag_upload_btn')?.addEventListener('click', () => {
    const he_fileInput = document.querySelector('.he_rag_file_input');
    const he_file = he_fileInput?.files?.[0];
    if (!he_file) {
      he_toast('请先选择 .txt 或 .md 文件');
      return;
    }
    const he_reader = new FileReader();
    he_reader.onload = async () => {
      try {
        await he_api('/ai/documents', {
          method: 'POST',
          body: { name: he_file.name, content: String(he_reader.result || ''), provider: he_aiState.provider }
        });
        if (he_fileInput) he_fileInput.value = '';
        he_toast('文档已切片并入库');
        await he_loadDocuments();
      } catch (he_err) {
        he_toast(he_err.message);
      }
    };
    he_reader.readAsText(he_file, 'utf-8');
  });

  document.querySelector('.he_doc_list')?.addEventListener('click', async (he_ev) => {
    const he_del = he_ev.target.closest('[data-del-doc]');
    if (!he_del) return;
    try {
      await he_api(`/ai/documents/${he_del.dataset.delDoc}`, { method: 'DELETE' });
      he_toast('文档已删除');
      await he_loadDocuments();
    } catch (he_err) {
      he_toast(he_err.message);
    }
  });

  document.querySelector('.he_rag_form')?.addEventListener('click', (he_ev) => {
    const he_btn = he_ev.target.closest('[data-rag-q]');
    if (!he_btn) return;
    const he_inp = document.querySelector('.he_rag_input');
    if (he_inp) he_inp.value = he_btn.dataset.ragQ;
  });

  document.querySelector('.he_rag_form')?.addEventListener('submit', async (he_ev) => {
    he_ev.preventDefault();
    const he_inp = document.querySelector('.he_rag_input');
    const he_question = he_inp?.value.trim() || '';
    const he_status = document.querySelector('.he_rag_status');
    const he_box = document.querySelector('.he_rag_answer_box');
    const he_body = document.querySelector('.he_rag_answer_body');
    const he_btn = document.querySelector('.he_rag_submit_btn');
    if (!he_question) return;

    if (he_btn) he_btn.disabled = true;
    if (he_status) he_status.textContent = '正在检索知识库并生成回答...';
    if (he_box) he_box.hidden = false;
    if (he_body) he_body.textContent = '检索中...';

    const he_onCite = (he_num) => {
      document.querySelectorAll('.he_cite_card').forEach((he_c) => he_c.classList.remove('he_cite_highlight'));
      const he_target = document.querySelector(`[data-cite-card="${he_num}"]`);
      if (he_target) {
        he_target.classList.add('he_cite_highlight');
        he_target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    try {
      const he_payload = { question: he_question, provider: he_aiState.provider, model: he_aiState.model, stream: true };
      console.log('[he_llm_req] POST /api/ai/rag:', he_payload);
      const he_resp = await fetch('/api/ai/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(he_payload)
      });
      const he_ctype = he_resp.headers.get('Content-Type') || '';
      let he_acc = '';
      let he_done = null;

      if (!he_resp.ok || he_ctype.includes('application/json')) {
        const he_json = await he_resp.json();
        console.log('[he_llm_res] POST /api/ai/rag:', he_json);
        if (!he_resp.ok || he_json.code !== 0) throw new Error(he_json.msg);
        he_done = he_json.data;
        he_renderRagSources(he_done.sources);
        window.he_renderMarkdown(he_body, he_done.reply, { onCite: he_onCite });
      } else {
        await he_consumeSse(he_resp, {
          onMeta(he_meta) {
            he_renderRagSources(he_meta.sources);
          },
          onDelta(he_piece) {
            he_acc += he_piece;
            window.he_renderMarkdown(he_body, he_acc, { onCite: he_onCite });
          },
          onDone(he_data) {
            he_done = he_data;
            console.log('[he_llm_res] POST /api/ai/rag (SSE done):', he_data);
          }
        });
      }
      if (he_status && he_done) {
        he_status.textContent = `${he_done.mode === 'llm' ? '云端大模型' : '本地 TF-IDF 检索'} · 引用 ${(he_done.sources || []).length} 条`;
      }
    } catch (he_err) {
      console.error('[he_llm_error] /api/ai/rag:', he_err);
      if (he_status) he_status.textContent = he_err.message;
      he_toast(he_err.message);
    } finally {
      if (he_btn) he_btn.disabled = false;
    }
  });

  document.querySelector('.he_review_form')?.addEventListener('click', async (he_ev) => {
    const he_sample = he_ev.target.closest('[data-rev-sample]');
    const he_inp = document.querySelector('.he_review_input');
    if (he_sample && he_inp) {
      he_inp.value = he_sample.dataset.revSample;
      return;
    }
    if (he_ev.target.closest('.he_pull_real_comment') && he_inp) {
      try {
        const he_det = await he_api('/products/detail?id=1');
        const he_c = he_det?.comments?.[0]?.content;
        he_inp.value = he_c || '锅包肉外酥里嫩，配送速度很快！';
        he_toast('已填入数据库真实商品评价');
      } catch (he_err) {
        he_toast(he_err.message);
      }
    }
  });

  document.querySelector('.he_review_form')?.addEventListener('submit', async (he_ev) => {
    he_ev.preventDefault();
    const he_inp = document.querySelector('.he_review_input');
    const he_text = he_inp?.value.trim() || '';
    const he_status = document.querySelector('.he_review_status');
    const he_btn = document.querySelector('.he_review_submit_btn');
    if (!he_text) return;

    if (he_btn) he_btn.disabled = true;
    if (he_status) he_status.textContent = '正在执行 JSON 结构化分析...';
    try {
      const he_data = await he_api('/ai/review', {
        method: 'POST',
        body: { text: he_text, provider: he_aiState.provider, model: he_aiState.model }
      });
      he_renderReviewResult(he_data);
      if (he_status) {
        he_status.textContent = `${he_data.mode === 'llm' ? '云端大模型' : '本地规则兜底'} · 尝试 ${he_data.attempts} 次 · 校验${he_data.valid ? '通过' : '转人工'}`;
      }
      await he_loadReviewRuns();
    } catch (he_err) {
      if (he_status) he_status.textContent = he_err.message;
      he_toast(he_err.message);
    } finally {
      if (he_btn) he_btn.disabled = false;
    }
  });

  try {
    he_aiState.config = await he_api('/ai/config');
    he_aiState.provider = he_aiState.config.defaultProvider || 'siliconflow';
    he_aiState.model = he_aiState.config.defaultModel || '';
    he_renderProviderAndModels();
  } catch (he_err) {
    he_toast(`加载 AI 配置失败：${he_err.message}`);
  }
  await Promise.all([he_loadSessions(), he_loadDocuments(), he_loadReviewRuns()]);
}

document.addEventListener('DOMContentLoaded', he_initAi);
