/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-11 | 大模型：Gemini
 */
const he_https = require('node:https');

const he_agents = new Map();

const he_presetCatalog = [
  { id: 'deepseek-ai/DeepSeek-V4-Flash', provider: 'siliconflow', label: 'DeepSeek-V4-Flash（硅基免费）', inputPer1M: 0, outputPer1M: 0, isFree: true },
  { id: 'THUDM/GLM-4-9B-0414', provider: 'siliconflow', label: 'GLM-4-9B（硅基免费）', inputPer1M: 0, outputPer1M: 0, isFree: true },
  { id: 'Qwen/Qwen2.5-7B-Instruct', provider: 'siliconflow', label: 'Qwen2.5-7B（硅基免费）', inputPer1M: 0, outputPer1M: 0, isFree: true },
  { id: 'Qwen/Qwen3-8B', provider: 'siliconflow', label: 'Qwen3-8B（硅基免费）', inputPer1M: 0, outputPer1M: 0, isFree: true },
  { id: 'deepseek-ai/DeepSeek-V3', provider: 'siliconflow', label: 'DeepSeek-V3（硅基流动）', inputPer1M: 2, outputPer1M: 8, isFree: false },
  { id: 'qiniu/conatus-free', provider: 'qiniu', label: 'Conatus-Free（七牛免费）', inputPer1M: 0, outputPer1M: 0, isFree: true }
];

function he_agentFor(he_proxy) {
  const he_key = (he_proxy || process.env.HTTPS_PROXY || '').trim();
  if (!he_agents.has(he_key)) {
    he_agents.set(
      he_key,
      new he_https.Agent({ keepAlive: true, proxyEnv: { HTTPS_PROXY: he_key || undefined } })
    );
  }
  return he_agents.get(he_key);
}

function he_isValidApiKey(he_key) {
  if (typeof he_key !== 'string') return false;
  const he_trimmed = he_key.trim();
  if (!he_trimmed) return false;
  if (/^(your_|replace_with|sk-把这里|sk-你的)/i.test(he_trimmed)) return false;
  if (/^https?:\/\//i.test(he_trimmed)) return false;
  return true;
}

function he_resolveLlmService(he_provider = 'siliconflow', he_overrideModel = '') {
  const he_cleanProvider = he_provider === 'qiniu' ? 'qiniu' : 'siliconflow';
  if (he_overrideModel !== undefined && he_overrideModel !== null && he_overrideModel !== '') {
    if (typeof he_overrideModel !== 'string' || !/^[A-Za-z0-9._/-]{2,120}$/.test(he_overrideModel.trim())) {
      throw Object.assign(new Error('模型名称格式无效'), { he_status: 400 });
    }
  }

  let he_baseUrl;
  let he_key;
  let he_defaultModel;
  let he_proxy;
  let he_name;

  if (he_cleanProvider === 'qiniu') {
    he_name = '七牛云';
    he_baseUrl = (process.env.QINIU_BASE_URL || 'https://api.qnaigc.com/v1').trim().replace(/\/+$/, '');
    const he_genericUrl = (process.env.LLM_BASE_URL || '').trim();
    const he_genericKey = he_genericUrl.includes('qnaigc.com') ? process.env.LLM_API_KEY : '';
    he_key = (process.env.QINIU_API_KEY || he_genericKey || '').trim();
    he_defaultModel = (process.env.QINIU_MODEL || 'qiniu/conatus-free').trim();
    he_proxy = process.env.QINIU_PROXY || process.env.LLM_PROXY || '';
  } else {
    he_name = '硅基流动';
    const he_envBase = (process.env.SILICONFLOW_BASE_URL || process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1').trim();
    he_baseUrl = (he_envBase.includes('qnaigc.com') ? 'https://api.siliconflow.cn/v1' : he_envBase).replace(/\/+$/, '');
    he_key = (process.env.SILICONFLOW_API_KEY || process.env.LLM_API_KEY || '').trim();
    he_defaultModel = (process.env.SILICONFLOW_MODEL || process.env.LLM_MODEL || 'deepseek-ai/DeepSeek-V4-Flash').trim();
    he_proxy = process.env.SILICONFLOW_PROXY || process.env.LLM_PROXY || '';
  }

  if (!he_baseUrl.startsWith('https://')) {
    throw Object.assign(new Error('LLM_BASE_URL 需要使用 HTTPS'), { he_status: 503 });
  }
  try {
    new URL(he_baseUrl);
  } catch {
    throw Object.assign(new Error('LLM_BASE_URL 配置无效'), { he_status: 503 });
  }

  const he_model = (typeof he_overrideModel === 'string' && he_overrideModel.trim())
    ? he_overrideModel.trim()
    : he_defaultModel;

  return {
    provider: he_cleanProvider,
    name: he_name,
    configured: he_isValidApiKey(he_key),
    key: he_isValidApiKey(he_key) ? he_key : '',
    model: he_model,
    baseUrl: he_baseUrl,
    chatUrl: `${he_baseUrl}/chat/completions`,
    embedUrl: `${he_baseUrl}/embeddings`,
    embedModel: (process.env.LLM_EMBEDDING_MODEL || 'BAAI/bge-m3').trim(),
    agent: he_agentFor(he_proxy)
  };
}

function he_getModels(he_provider) {
  const he_defaultSf = (process.env.SILICONFLOW_MODEL || process.env.LLM_MODEL || 'deepseek-ai/DeepSeek-V4-Flash').trim();
  const he_defaultQn = (process.env.QINIU_MODEL || 'qiniu/conatus-free').trim();
  const he_seen = new Set();
  const he_list = [];

  const he_push = (he_id, he_prov, he_isDefault = false) => {
    const he_key = `${he_prov}:${he_id}`;
    if (!he_id || he_seen.has(he_key)) return;
    he_seen.add(he_key);
    const he_known = he_presetCatalog.find((he_m) => he_m.id === he_id);
    he_list.push({
      id: he_id,
      provider: he_prov,
      label: he_known ? he_known.label : he_id,
      inputPer1M: he_known ? he_known.inputPer1M : 0,
      outputPer1M: he_known ? he_known.outputPer1M : 0,
      isFree: he_known ? he_known.isFree : false,
      isDefault: he_isDefault
    });
  };

  he_push(he_defaultSf, 'siliconflow', true);
  he_push(he_defaultQn, 'qiniu', true);
  for (const he_item of he_presetCatalog) {
    he_push(he_item.id, he_item.provider, false);
  }
  const he_extra = (process.env.LLM_MODELS || '').split(',').map((he_s) => he_s.trim()).filter(Boolean);
  for (const he_id of he_extra) {
    he_push(he_id, 'siliconflow', false);
  }
  return he_provider ? he_list.filter((he_m) => he_m.provider === he_provider) : he_list;
}

function he_getProviders() {
  const he_sf = he_resolveLlmService('siliconflow');
  const he_qn = he_resolveLlmService('qiniu');
  return [
    {
      id: 'siliconflow',
      name: he_sf.name,
      baseUrl: he_sf.baseUrl,
      defaultModel: he_sf.model,
      configured: he_sf.configured
    },
    {
      id: 'qiniu',
      name: he_qn.name,
      baseUrl: he_qn.baseUrl,
      defaultModel: he_qn.model,
      configured: he_qn.configured
    }
  ];
}

function he_estimateTokens(he_text) {
  if (typeof he_text !== 'string' || !he_text) return 0;
  const he_han = (he_text.match(/[\p{Script=Han}]/gu) || []).length;
  const he_other = he_text.length - he_han;
  return Math.ceil(he_han + he_other / 3.5);
}

function he_normalizeUsage(he_rawUsage, he_messages, he_replyText) {
  if (
    he_rawUsage &&
    Number.isFinite(he_rawUsage.prompt_tokens) &&
    Number.isFinite(he_rawUsage.completion_tokens)
  ) {
    const he_prompt = Number(he_rawUsage.prompt_tokens);
    const he_completion = Number(he_rawUsage.completion_tokens);
    const he_total = Number.isFinite(he_rawUsage.total_tokens)
      ? Number(he_rawUsage.total_tokens)
      : he_prompt + he_completion;
    return {
      prompt_tokens: he_prompt,
      completion_tokens: he_completion,
      total_tokens: he_total,
      estimated: false
    };
  }
  const he_prompt = (Array.isArray(he_messages) ? he_messages : []).reduce(
    (he_sum, he_m) => he_sum + 4 + he_estimateTokens(he_m?.content || ''),
    0
  );
  const he_completion = he_estimateTokens(he_replyText);
  return {
    prompt_tokens: he_prompt,
    completion_tokens: he_completion,
    total_tokens: he_prompt + he_completion,
    estimated: true
  };
}

function he_estimateCost(he_modelId, he_usage) {
  const he_match = he_getModels().find((he_m) => he_m.id === he_modelId);
  const he_inputRate = he_match ? he_match.inputPer1M : 0;
  const he_outputRate = he_match ? he_match.outputPer1M : 0;
  const he_isFree = he_match ? he_match.isFree : (he_inputRate === 0 && he_outputRate === 0);
  const he_prompt = Number(he_usage?.prompt_tokens || 0);
  const he_completion = Number(he_usage?.completion_tokens || 0);
  const he_totalCny = Number(
    ((he_prompt / 1e6) * he_inputRate + (he_completion / 1e6) * he_outputRate).toFixed(6)
  );
  return {
    currency: 'CNY',
    input_per_1m: he_inputRate,
    output_per_1m: he_outputRate,
    total_cny: he_totalCny,
    is_free: he_isFree
  };
}

function he_parseUpstreamError(he_statusCode, he_headers, he_text, he_serviceName) {
  let he_detail;
  try {
    he_detail = JSON.parse(he_text);
  } catch { /* 上游错误响应可能非 JSON */ }

  if (he_statusCode === 429) {
    const he_reason = he_detail?.error?.code;
    let he_message = '请求过于频繁，触发限流，请稍后重试。';
    if (he_reason === 'insufficient_quota') he_message = '可用额度不足，请检查平台账号额度。';
    if (he_reason === 'free_campaign_global_limit') he_message = '免费模型当前并发已达上限，请稍后重试。';
    const he_error = new Error(he_serviceName + he_message);
    he_error.he_status = 429;
    he_error.retryAfter = he_headers['retry-after'];
    return he_error;
  }

  const he_reasons = {
    401: 'API Key 无效或格式错误（请检查 Authorization: Bearer 与 .env 密钥）。',
    402: '账号余额或认证专享礼券不足。',
    403: '当前密钥无权调用该模型。',
    404: '模型 ID 不存在或 BaseURL 缺少 /v1。'
  };
  const he_upstreamMsg = he_detail?.error?.message || he_detail?.message;
  const he_tail = he_upstreamMsg ? `（${String(he_upstreamMsg).slice(0, 120)}）` : '';
  const he_error = new Error(
    `${he_serviceName}${he_reasons[he_statusCode] || `返回错误（HTTP ${he_statusCode}）`}${he_tail}`
  );
  he_error.he_status = he_statusCode >= 500 ? 502 : he_statusCode;
  return he_error;
}

function he_combinedSignal(he_signal, he_ms = 60000) {
  const he_timeout = AbortSignal.timeout(he_ms);
  return he_signal ? AbortSignal.any([he_signal, he_timeout]) : he_timeout;
}

function he_openRequest(he_url, he_service, he_body, he_signal, he_timeoutMs = 60000) {
  return new Promise((he_resolve, he_reject) => {
    const he_req = he_https.request(
      he_url,
      {
        agent: he_service.agent,
        method: 'POST',
        signal: he_combinedSignal(he_signal, he_timeoutMs),
        headers: {
          Authorization: `Bearer ${he_service.key}`,
          'Content-Type': 'application/json'
        }
      },
      he_resolve
    );
    he_req.on('error', he_reject);
    he_req.end(he_body);
  });
}

async function he_sendChat(he_messages, he_service, he_signal, he_options = {}) {
  const he_payload = {
    model: he_service.model,
    messages: he_messages,
    max_tokens: he_options.maxTokens ?? 768,
    stream: false
  };
  if (typeof he_options.temperature === 'number') {
    he_payload.temperature = he_options.temperature;
  }
  const he_response = await he_openRequest(
    he_service.chatUrl,
    he_service,
    JSON.stringify(he_payload),
    he_signal,
    60000
  );
  let he_text = '';
  he_response.setEncoding('utf8');
  for await (const he_chunk of he_response) he_text += he_chunk;
  if (he_response.statusCode !== 200) {
    throw he_parseUpstreamError(he_response.statusCode, he_response.headers, he_text, he_service.name);
  }
  const he_parsed = JSON.parse(he_text);
  const he_reply = he_parsed.choices?.[0]?.message?.content;
  if (typeof he_reply !== 'string' || !he_reply.trim()) {
    throw new Error('模型未返回有效文本，请重试');
  }
  return {
    content: he_reply,
    usage: he_normalizeUsage(he_parsed.usage, he_messages, he_reply),
    model: he_parsed.model || he_service.model
  };
}

async function he_sendChatStream(he_messages, he_service, he_signal, he_options = {}, he_onDelta) {
  const he_payload = {
    model: he_service.model,
    messages: he_messages,
    max_tokens: he_options.maxTokens ?? 768,
    stream: true
  };
  if (typeof he_options.temperature === 'number') {
    he_payload.temperature = he_options.temperature;
  }
  const he_response = await he_openRequest(
    he_service.chatUrl,
    he_service,
    JSON.stringify(he_payload),
    he_signal,
    60000
  );
  if (he_response.statusCode !== 200) {
    let he_errText = '';
    he_response.setEncoding('utf8');
    for await (const he_chunk of he_response) he_errText += he_chunk;
    throw he_parseUpstreamError(he_response.statusCode, he_response.headers, he_errText, he_service.name);
  }

  let he_buffer = '';
  let he_content = '';
  let he_rawUsage = null;
  let he_actualModel = he_service.model;
  let he_done = false;

  const he_processLine = (he_line) => {
    const he_trimmed = he_line.trim();
    if (!he_trimmed || !he_trimmed.startsWith('data:')) return;
    const he_dataStr = he_trimmed.slice(5).trim();
    if (he_dataStr === '[DONE]') {
      he_done = true;
      return;
    }
    let he_packet;
    try {
      he_packet = JSON.parse(he_dataStr);
    } catch {
      return;
    }
    if (he_packet.model) he_actualModel = he_packet.model;
    if (he_packet.usage) he_rawUsage = he_packet.usage;
    const he_delta = he_packet.choices?.[0]?.delta?.content;
    if (typeof he_delta === 'string' && he_delta.length > 0) {
      he_content += he_delta;
      if (typeof he_onDelta === 'function') he_onDelta(he_delta);
    }
  };

  hlcLoop: {
    he_response.setEncoding('utf8');
    for await (const he_chunk of he_response) {
      he_buffer += he_chunk;
      const he_lines = he_buffer.split(/\r?\n/);
      he_buffer = he_lines.pop() || '';
      for (const he_line of he_lines) {
        he_processLine(he_line);
        if (he_done) break hlcLoop;
      }
    }
  }
  if (!he_done && he_buffer.trim()) {
    he_processLine(he_buffer);
  }
  if (!he_content.trim()) {
    throw new Error('模型流式输出未返回有效文本，请重试');
  }
  return {
    content: he_content,
    usage: he_normalizeUsage(he_rawUsage, he_messages, he_content),
    model: he_actualModel
  };
}

async function he_embedTexts(he_texts, he_service, he_signal) {
  if (!Array.isArray(he_texts) || !he_texts.length) return [];
  if (!he_service?.key || !he_service?.embedUrl) {
    throw new Error('缺少向量化服务配置');
  }
  const he_vectors = [];
  for (let he_i = 0; he_i < he_texts.length; he_i += 16) {
    const he_batch = he_texts.slice(he_i, he_i + 16);
    const he_response = await he_openRequest(
      he_service.embedUrl,
      he_service,
      JSON.stringify({ model: he_service.embedModel || 'BAAI/bge-m3', input: he_batch }),
      he_signal,
      15000
    );
    let he_text = '';
    he_response.setEncoding('utf8');
    for await (const he_chunk of he_response) he_text += he_chunk;
    if (he_response.statusCode !== 200) {
      throw he_parseUpstreamError(he_response.statusCode, he_response.headers, he_text, he_service.name);
    }
    const he_parsed = JSON.parse(he_text);
    const he_items = Array.isArray(he_parsed.data)
      ? [...he_parsed.data].sort((he_a, he_b) => he_a.index - he_b.index)
      : [];
    if (he_items.length !== he_batch.length) {
      throw new Error('向量接口返回条数不匹配');
    }
    for (const he_item of he_items) {
      if (!Array.isArray(he_item.embedding) || !he_item.embedding.length) {
        throw new Error('向量接口返回空向量');
      }
      he_vectors.push(he_item.embedding.map((he_v) => Number(Number(he_v).toFixed(6))));
    }
  }
  return he_vectors;
}

module.exports = {
  he_resolveLlmService,
  he_getModels,
  he_getProviders,
  he_sendChat,
  he_sendChatStream,
  he_embedTexts,
  he_estimateTokens,
  he_normalizeUsage,
  he_estimateCost
};
