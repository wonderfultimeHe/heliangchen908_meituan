function hlc908_matchDoc(hlc908_text) {
  const hlc908_rules = [[3,/退|取消|售后|错送|洒漏/],[6,/券|会员/],[2,/配送|送达|外卖架|宿舍|送到/],[7,/酒店|住宿|标准间/],
    [8,/食安|食品安全|封签|包装/],[1,/营业|几点|时间|早餐|食堂/],[4,/茶|喝|饮|咖啡|拿铁/],[5,/聚餐|火锅|披萨|拼单/]];
  const hlc908_hit = hlc908_rules.find(hlc908_rule => hlc908_rule[1].test(hlc908_text));
  return hlc908_hit && hlc908_seed.docs.find(hlc908_doc => hlc908_doc.id === hlc908_hit[0]);
}

function hlc908_newSession(hlc908_body) {
  const hlc908_entry = { id: Date.now(), title: hlc908_body.message?.slice(0,16) || '新对话',
    persona: hlc908_body.persona, messages: [], message_count: 0 };
  hlc908_sessions.unshift(hlc908_entry);
  return hlc908_entry;
}

function hlc908_demoAssistant(hlc908_path, hlc908_method, hlc908_body) {
  if (hlc908_path === '/ai/config') return { defaultProvider: 'local', defaultModel: 'demo',
    providers: [{ id: 'local', name: '本地演示' }], models: [{ id: 'demo', provider: 'local', label: '校园示例数据' }] };
  if (hlc908_path === '/ai/documents') return hlc908_seed.docs;
  if (hlc908_path === '/ai/runs') return [];
  if (hlc908_path === '/ai/sessions') return hlc908_method === 'GET' ? hlc908_sessions : hlc908_newSession(hlc908_body);
  if (hlc908_path.startsWith('/ai/sessions/')) {
    const hlc908_id = Number(hlc908_path.split('/')[3]);
    const hlc908_session = hlc908_sessions.find(hlc908_s => hlc908_s.id === hlc908_id);
    if (!hlc908_session) throw new Error('会话已结束');
    if (hlc908_method === 'DELETE') hlc908_sessions.splice(hlc908_sessions.indexOf(hlc908_session),1);
    if (hlc908_method === 'PUT') hlc908_session.title = hlc908_body.title;
    return { session: hlc908_session, messages: [...hlc908_session.messages] };
  }
  if (hlc908_path === '/ai/review') {
    const hlc908_text = hlc908_body.text;
    const hlc908_pos = /满意|好吃|美味|新鲜|推荐|不错|喜欢|很快|便宜|赞/.test(hlc908_text);
    const hlc908_neg = /差|慢|太贵|难吃|失望|洒|破损|超时|漏|不满意/.test(hlc908_text);
    const hlc908_aspects = ['口味','味道','包装','配送','价格','服务','分量'].filter(hlc908_word => hlc908_text.includes(hlc908_word));
    return { mode: 'local', attempts: 1, valid: true, result: { sentiment: hlc908_pos && hlc908_neg ? 'mixed' :
      hlc908_neg ? 'negative' : hlc908_pos ? 'positive' : 'neutral', summary: hlc908_text.slice(0,60),
      aspects: hlc908_aspects, entities: [], need_review: hlc908_neg } };
  }
  const hlc908_text = hlc908_body.question || hlc908_body.message || '';
  const hlc908_doc = hlc908_matchDoc(hlc908_text);
  const hlc908_hint = '可以试试问我“食堂几点开门”“配送到哪里”或“怎么领取神券”。';
  if (hlc908_path === '/ai/rag') return { mode: 'local', reply: hlc908_doc ? hlc908_doc.text + ' [1]' : hlc908_hint,
    sources: hlc908_doc ? [{ docName: hlc908_doc.name, text: hlc908_doc.text }] : [] };
  const hlc908_session = hlc908_sessions.find(hlc908_s => hlc908_s.id === hlc908_body.sessionId) || hlc908_newSession(hlc908_body);
  const hlc908_ids = /拿铁|咖啡/.test(hlc908_text) ? [12] : /蔬菜|清淡|水果|寿司/.test(hlc908_text) ? [10,11] :
    /住宿|酒店/.test(hlc908_text) ? [9] : /茶|饮|喝|柠檬/.test(hlc908_text) ? [2,3,4] :
    /聚餐|火锅|披萨|双人/.test(hlc908_text) ? [7,8] : [1,6];
  const hlc908_support = hlc908_body.persona === 'support' || [1,2,3,6,8].includes(hlc908_doc?.id) && !/米饭|午餐|推荐/.test(hlc908_text);
  const hlc908_picks = hlc908_support ? [] : hlc908_ids.map(hlc908_demoProduct);
  const hlc908_reply = hlc908_support ? (hlc908_doc?.text || hlc908_hint) :
    '可以看看这几款校园餐品。\n\n' + hlc908_picks.map(hlc908_p => '- **' + hlc908_p.title + '** · ¥' + hlc908_p.price + '，' + hlc908_p.shop).join('\n');
  hlc908_session.messages.push({ role: 'user', content: hlc908_text },{ role: 'assistant', content: hlc908_reply, matchedProducts: hlc908_picks });
  hlc908_session.message_count = hlc908_session.messages.length;
  return { mode: 'local', model: '本地关键词推荐', sessionId: hlc908_session.id, reply: hlc908_reply, matchedProducts: hlc908_picks };
}

async function hlc908_localReply(hlc908_path, hlc908_options) {
  const hlc908_data = await hlc908_api(hlc908_path, { method:'POST', body:JSON.parse(hlc908_options.body) });
  return Response.json({ code: 0, msg: 'ok', data: hlc908_data });
}



const hlc908_aiState = {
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

const hlc908_quickPromptsMap = {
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
      ['营业时间', '查看食堂开放时间', '软件园校区食堂取餐区几点开门和关门？', 'hlc908_clock_color.svg'],
      ['配送范围', '能送到哪栋楼', '美团校园外卖能送到教学楼和宿舍哪些位置？', 'hlc908_house.svg'],
      ['洒漏退款', '包装破损怎么办', '如果奶茶送到宿舍包装破损洒漏怎么申请售后退款？', 'hlc908_bubbletea.svg'],
      ['神券规则', '怎么领券和使用', '校园每日神券在哪里领取，能和特价团一起用吗？', 'hlc908_gift_color.svg']
    ]
  }
};

function hlc908_renderProviderAndModels() {
  const hlc908_provSel = document.querySelector('.hlc908_provider_select');
  const hlc908_modSel = document.querySelector('.hlc908_model_select');
  const hlc908_pill = document.querySelector('.hlc908_key_pill');
  if (!hlc908_provSel || !hlc908_modSel || !hlc908_aiState.config) return;

  const hlc908_providers = hlc908_aiState.config.providers || [];
  hlc908_provSel.innerHTML = hlc908_providers
    .map((hlc908_p) => `<option value="${hlc908_escapeHtml(hlc908_p.id)}">${hlc908_escapeHtml(hlc908_p.name)}</option>`)
    .join('');
  hlc908_provSel.value = hlc908_aiState.provider;

  const hlc908_models = (hlc908_aiState.config.models || []).filter((hlc908_m) => hlc908_m.provider === hlc908_aiState.provider);
  hlc908_modSel.innerHTML = hlc908_models
    .map((hlc908_m) => `<option value="${hlc908_escapeHtml(hlc908_m.id)}">${hlc908_escapeHtml(hlc908_m.label)}</option>`)
    .join('');
  if (hlc908_models.some((hlc908_m) => hlc908_m.id === hlc908_aiState.model)) {
    hlc908_modSel.value = hlc908_aiState.model;
  } else if (hlc908_models[0]) {
    hlc908_aiState.model = hlc908_models[0].id;
    hlc908_modSel.value = hlc908_aiState.model;
  }

  const hlc908_activeProv = hlc908_providers.find((hlc908_p) => hlc908_p.id === hlc908_aiState.provider);
  if (hlc908_pill) {
    const hlc908_live = Boolean(hlc908_activeProv?.configured);
    hlc908_pill.textContent = hlc908_live ? `${hlc908_activeProv.name} · 云端实时` : '本地关键词演示';
    if (hlc908_aiState.config.economy && hlc908_live) {
      hlc908_pill.textContent = `默认本地推荐 · 全站每日最多 ${hlc908_aiState.config.dailyLimit} 次云端对话`;
      document.querySelector('.hlc908_once_cloud').hidden = false;
    }
    hlc908_pill.classList.toggle('hlc908_key_pill_live', hlc908_live);
  }
}

function hlc908_renderQuickPrompts() {
  const hlc908_box = document.querySelector('.hlc908_quick_prompts');
  if (!hlc908_box) return;
  const hlc908_group = hlc908_quickPromptsMap[hlc908_aiState.persona] || hlc908_quickPromptsMap.assistant;
  document.querySelector('.hlc908_greeting').textContent = hlc908_aiState.persona === 'support'
    ? '嗨，遇到什么问题了？' : '嗨，我能帮你做点什么？';
  hlc908_box.innerHTML = `
    <div class="hlc908_prompt_feature">
      <img src="${hlc908_imgSrc(hlc908_group.image)}" alt="">
      <strong>${hlc908_escapeHtml(hlc908_group.title)}</strong>
      <span>${hlc908_escapeHtml(hlc908_group.subtitle)}</span>
      <div class="hlc908_prompt_options">
        ${hlc908_group.options.map(([hlc908_label, hlc908_prompt]) => `
          <button type="button" data-quick-prompt="${hlc908_escapeHtml(hlc908_prompt)}">${hlc908_escapeHtml(hlc908_label)}</button>
        `).join('')}
      </div>
    </div>
    ${hlc908_group.cards.map(([hlc908_title, hlc908_subtitle, hlc908_prompt, hlc908_image]) => `
      <button type="button" class="hlc908_quick_prompt_btn" data-quick-prompt="${hlc908_escapeHtml(hlc908_prompt)}">
        <img src="${hlc908_imgSrc(hlc908_image)}" alt="">
        <strong>${hlc908_escapeHtml(hlc908_title)}</strong>
        <span>${hlc908_escapeHtml(hlc908_subtitle)}</span>
      </button>
    `).join('')}`;

  document.querySelectorAll('[data-persona]').forEach((hlc908_btn) => {
    const hlc908_active = hlc908_btn.dataset.persona === hlc908_aiState.persona;
    hlc908_btn.classList.toggle('hlc908_sort_active', hlc908_active);
    hlc908_btn.setAttribute('aria-pressed', String(hlc908_active));
  });
}

function hlc908_renderSummaryBanner() {
  const hlc908_banner = document.querySelector('.hlc908_session_summary');
  if (!hlc908_banner) return;
  if (hlc908_aiState.summary) {
    hlc908_banner.hidden = false;
    hlc908_banner.textContent = `上下文压缩摘要（自动保留早期对话重点）：${hlc908_aiState.summary}`;
  } else {
    hlc908_banner.hidden = true;
    hlc908_banner.textContent = '';
  }
}

function hlc908_appendProductRow(hlc908_wrap, hlc908_products) {
  if (!Array.isArray(hlc908_products) || !hlc908_products.length) return;
  const hlc908_row = document.createElement('div');
  hlc908_row.className = 'hlc908_ai_products_row';
  hlc908_row.innerHTML = hlc908_products.map((hlc908_p) => `
    <a class="hlc908_ai_prod_chip" href="./detail.html?id=${hlc908_p.id}">
      <img src="${hlc908_imgSrc(hlc908_p.image)}" alt="${hlc908_escapeHtml(hlc908_p.title)}">
      <div class="hlc908_ai_item_text">
        <div class="hlc908_ai_item_title">${hlc908_escapeHtml(hlc908_p.title)}</div>
        <div class="hlc908_ai_item_shop">${hlc908_escapeHtml(hlc908_p.shop)}</div>
        <strong class="hlc908_ai_item_price">¥${hlc908_formatYuan(hlc908_p.price)}</strong>
      </div>
    </a>
  `).join('');
  hlc908_wrap.appendChild(hlc908_row);
}

function hlc908_appendBubble(hlc908_role, hlc908_content, hlc908_products = []) {
  const hlc908_log = document.querySelector('.hlc908_chat_log');
  if (!hlc908_log) return null;

  const hlc908_wrap = document.createElement('div');
  hlc908_wrap.className = `hlc908_msg_wrap ${hlc908_role === 'user' ? 'hlc908_msg_user' : 'hlc908_msg_assistant'}`;

  const hlc908_label = document.createElement('span');
  hlc908_label.className = 'hlc908_msg_role';
  hlc908_label.textContent = hlc908_role === 'user' ? '我' : (hlc908_aiState.persona === 'support' ? '校园在线客服' : '小团 AI');

  const hlc908_bubble = document.createElement('div');
  hlc908_bubble.className = 'hlc908_msg_bubble';
  if (hlc908_role === 'assistant' && typeof window.hlc908_renderMarkdown === 'function') {
    window.hlc908_renderMarkdown(hlc908_bubble, hlc908_content || '正在思考...');
  } else {
    hlc908_bubble.textContent = hlc908_content;
  }

  hlc908_wrap.append(hlc908_label, hlc908_bubble);
  hlc908_appendProductRow(hlc908_wrap, hlc908_products);
  hlc908_log.appendChild(hlc908_wrap);
  hlc908_log.scrollTop = hlc908_log.scrollHeight;
  return { wrap: hlc908_wrap, bubble: hlc908_bubble };
}

function hlc908_updateChatView() {
  const hlc908_hasMessages = hlc908_aiState.messages.length > 0;
  const hlc908_busy = Boolean(hlc908_aiState.abortController);
  document.querySelector('.hlc908_chat_intro').hidden = hlc908_hasMessages;
  document.querySelector('.hlc908_chat_log').hidden = !hlc908_hasMessages;
  document.querySelector('.hlc908_chat_reset').hidden = !hlc908_hasMessages || hlc908_busy;
  document.querySelector('.hlc908_rename_session_btn').disabled = !hlc908_aiState.sessionId;
  document.querySelector('.hlc908_del_session_btn').disabled = !hlc908_aiState.sessionId;
  document.querySelector('.hlc908_export_chat_btn').disabled = !hlc908_hasMessages;
  document.querySelector('.hlc908_ai_menu').disabled = hlc908_busy;
  document.querySelectorAll('[data-persona]').forEach((hlc908_btn) => { hlc908_btn.disabled = hlc908_busy; });
}

function hlc908_renderChatLog() {
  const hlc908_log = document.querySelector('.hlc908_chat_log');
  hlc908_log.replaceChildren();
  document.querySelector('.hlc908_chat_status').textContent = '';
  document.querySelector('.hlc908_ai_usage').textContent = '';
  hlc908_updateChatView();
  for (const hlc908_m of hlc908_aiState.messages) {
    hlc908_appendBubble(hlc908_m.role, hlc908_m.content, hlc908_m.matchedProducts || []);
  }
}

function hlc908_renderSessionOptions() {
  const hlc908_sel = document.querySelector('.hlc908_session_select');
  hlc908_sel.innerHTML = '<option value="">新对话</option>' + hlc908_aiState.sessions
    .map((hlc908_s) => `<option value="${hlc908_s.id}">${hlc908_escapeHtml(hlc908_s.title)} · ${hlc908_s.persona === 'support' ? '客服' : '助手'} · ${hlc908_s.message_count} 条</option>`)
    .join('');
  hlc908_sel.value = hlc908_aiState.sessionId || '';
}

function hlc908_resetChat() {
  hlc908_aiState.sessionId = null;
  hlc908_aiState.messages = [];
  hlc908_aiState.summary = '';
  document.querySelector('.hlc908_chat_input').value = '';
  hlc908_renderSessionOptions();
  hlc908_renderSummaryBanner();
  hlc908_renderQuickPrompts();
  hlc908_renderChatLog();
}

async function hlc908_loadSessions(hlc908_selectId) {
  try {
    hlc908_aiState.sessions = (await hlc908_api('/ai/sessions')) || [];
    hlc908_renderSessionOptions();
    if (hlc908_selectId) await hlc908_openSession(hlc908_selectId);
  } catch (hlc908_err) {
    console.error('[hlc908_ai_sessions_error]', hlc908_err);
    hlc908_toast(hlc908_err.message);
  }
}

async function hlc908_openSession(hlc908_id) {
  const hlc908_data = await hlc908_api(`/ai/sessions/${hlc908_id}/messages`);
  hlc908_aiState.sessionId = hlc908_data.session.id;
  hlc908_aiState.persona = hlc908_data.session.persona || 'assistant';
  hlc908_aiState.summary = hlc908_data.session.summary || '';
  hlc908_aiState.messages = hlc908_data.messages || [];

  const hlc908_sel = document.querySelector('.hlc908_session_select');
  if (hlc908_sel) hlc908_sel.value = String(hlc908_aiState.sessionId);
  hlc908_renderQuickPrompts();
  hlc908_renderSummaryBanner();
  hlc908_renderChatLog();
}

async function hlc908_consumeSse(hlc908_response, hlc908_handlers) {
  const hlc908_reader = hlc908_response.body.getReader();
  const hlc908_decoder = new TextDecoder('utf-8');
  let hlc908_buffer = '';

  const hlc908_processLine = (hlc908_line) => {
    const hlc908_trimmed = hlc908_line.trim();
    if (!hlc908_trimmed.startsWith('data:')) return;
    const hlc908_str = hlc908_trimmed.slice(5).trim();
    if (!hlc908_str) return;
    let hlc908_ev;
    try {
      hlc908_ev = JSON.parse(hlc908_str);
    } catch {
      return;
    }
    if (hlc908_ev.type === 'meta' && hlc908_handlers.onMeta) hlc908_handlers.onMeta(hlc908_ev);
    else if (hlc908_ev.type === 'delta' && hlc908_handlers.onDelta) hlc908_handlers.onDelta(hlc908_ev.text || '');
    else if (hlc908_ev.type === 'done' && hlc908_handlers.onDone) hlc908_handlers.onDone(hlc908_ev.data);
    else if (hlc908_ev.type === 'error') throw new Error(hlc908_ev.msg || '模型调用失败');
  };

  while (true) {
    const { value: hlc908_chunk, done: hlc908_done } = await hlc908_reader.read();
    if (hlc908_done) break;
    hlc908_buffer += hlc908_decoder.decode(hlc908_chunk, { stream: true });
    const hlc908_lines = hlc908_buffer.split(/\r?\n/);
    hlc908_buffer = hlc908_lines.pop() || '';
    for (const hlc908_line of hlc908_lines) hlc908_processLine(hlc908_line);
  }
  hlc908_buffer += hlc908_decoder.decode();
  if (hlc908_buffer.trim()) hlc908_processLine(hlc908_buffer);
}

async function hlc908_sendMessage(hlc908_textRaw) {
  const hlc908_text = String(hlc908_textRaw || '').trim();
  const hlc908_sendBtn = document.querySelector('.hlc908_send_chat_btn');
  const hlc908_cancelBtn = document.querySelector('.hlc908_cancel_chat_btn');
  const hlc908_status = document.querySelector('.hlc908_chat_status');
  const hlc908_log = document.querySelector('.hlc908_chat_log');
  if (!hlc908_text || hlc908_sendBtn?.disabled) return;

  const hlc908_userMsg = { role: 'user', content: hlc908_text };
  hlc908_aiState.messages.push(hlc908_userMsg);
  hlc908_aiState.abortController = new AbortController();
  hlc908_updateChatView();
  hlc908_appendBubble('user', hlc908_text);

  const hlc908_botNode = hlc908_appendBubble('assistant', '正在思考…');
  hlc908_sendBtn.disabled = true;
  hlc908_sendBtn.hidden = true;
  hlc908_cancelBtn.hidden = false;
  if (hlc908_status) {
    hlc908_status.classList.remove('hlc908_ai_status_err');
    hlc908_status.textContent = '正在等待小团回复...';
  }

  let hlc908_accText = '';
  let hlc908_doneData = null;

  try {
    const hlc908_payload = {
      sessionId: hlc908_aiState.sessionId,
      message: hlc908_text,
      persona: hlc908_aiState.persona,
      provider: hlc908_aiState.provider,
      model: hlc908_aiState.model,
      stream: true
    };
    const hlc908_once = document.querySelector('.hlc908_once_cloud');
    const hlc908_headers = { 'Content-Type': 'application/json' };
    if (hlc908_aiState.config?.economy && hlc908_once.getAttribute('aria-pressed') === 'true') {
      hlc908_once.setAttribute('aria-pressed', 'false');
      hlc908_once.textContent = '单次云端';
      hlc908_payload.cloud = true;
      hlc908_headers.Authorization = 'Bearer ' + hlc908_getToken();
    }


    const hlc908_resp = await hlc908_localReply('/ai/chat', {
      method: 'POST',
      signal: hlc908_aiState.abortController.signal,
        headers: hlc908_headers,
      body: JSON.stringify(hlc908_payload)
    });

    const hlc908_ctype = hlc908_resp.headers.get('Content-Type') || '';
    if (!hlc908_resp.ok || hlc908_ctype.includes('application/json')) {
      const hlc908_json = await hlc908_resp.json();

      if (!hlc908_resp.ok || hlc908_json.code !== 0) throw new Error(hlc908_json.msg || `HTTP ${hlc908_resp.status}`);
      hlc908_doneData = hlc908_json.data;
      hlc908_accText = hlc908_doneData.reply;
      window.hlc908_renderMarkdown(hlc908_botNode.bubble, hlc908_accText);
    } else {
      await hlc908_consumeSse(hlc908_resp, {
        onDelta(hlc908_piece) {
          hlc908_accText += hlc908_piece;
          window.hlc908_renderMarkdown(hlc908_botNode.bubble, hlc908_accText);
          if (hlc908_log) hlc908_log.scrollTop = hlc908_log.scrollHeight;
        },
        onDone(hlc908_data) {
          hlc908_doneData = hlc908_data;

        }
      });
    }

    if (!hlc908_doneData) throw new Error('流式响应提前结束，请重试');
    hlc908_aiState.sessionId = hlc908_doneData.sessionId;
    hlc908_aiState.summary = hlc908_doneData.summary || '';
    hlc908_aiState.messages.push({
      role: 'assistant',
      content: hlc908_doneData.reply,
      matchedProducts: hlc908_doneData.matchedProducts || []
    });
    hlc908_appendProductRow(hlc908_botNode.wrap, hlc908_doneData.matchedProducts || []);
    hlc908_renderSummaryBanner();

    const hlc908_usage = hlc908_doneData.usage || {};
    hlc908_status.textContent = hlc908_doneData.mode === 'llm' ? '云端大模型' : '本地推荐';
    document.querySelector('.hlc908_ai_usage').textContent = hlc908_doneData.model;
    hlc908_log.scrollTop = hlc908_log.scrollHeight;
    await hlc908_loadSessions();
  } catch (hlc908_err) {
    console.error('[hlc908_llm_error] /api/ai/chat:', hlc908_err);
    hlc908_aiState.messages.pop();
    hlc908_botNode?.wrap.remove();
    hlc908_log.lastElementChild?.remove();
    const hlc908_input = document.querySelector('.hlc908_chat_input');
    if (!hlc908_input.value) hlc908_input.value = hlc908_text;
    if (hlc908_status) {
      hlc908_status.classList.add('hlc908_ai_status_err');
      hlc908_status.textContent = hlc908_err.name === 'AbortError' ? '已停止等待回复' : hlc908_err.message;
    }
    hlc908_toast(hlc908_err.name === 'AbortError' ? '已取消等待' : hlc908_err.message);
  } finally {
    hlc908_aiState.abortController = null;
    hlc908_sendBtn.disabled = false;
    hlc908_sendBtn.hidden = false;
    hlc908_cancelBtn.hidden = true;
    hlc908_updateChatView();
  }
}

async function hlc908_loadDocuments() {
  const hlc908_listEl = document.querySelector('.hlc908_doc_list');
  if (!hlc908_listEl) return;
  try {
    const hlc908_docs = (await hlc908_api('/ai/documents')) || [];
    if (!hlc908_docs.length) {
      hlc908_listEl.innerHTML = '<p class="hlc908_doc_empty">暂无文档，请上传 .txt 或 .md 文件</p>';
      return;
    }
    hlc908_listEl.innerHTML = hlc908_docs.map((hlc908_d) => `
      <div class="hlc908_doc_item">
        <div class="hlc908_ai_item_text">
          <strong class="hlc908_doc_name">${hlc908_escapeHtml(hlc908_d.name)}</strong>
          <small class="hlc908_doc_meta">${hlc908_d.parts} 个片段 · ${hlc908_d.size} 字节 · ${hlc908_escapeHtml(hlc908_d.vector_mode)}</small>
        </div>
        
      </div>
    `).join('');
  } catch (hlc908_err) {
    hlc908_listEl.innerHTML = `<p class="hlc908_doc_error">加载失败：${hlc908_escapeHtml(hlc908_err.message)}</p>`;
  }
}

function hlc908_renderRagSources(hlc908_sources) {
  const hlc908_box = document.querySelector('.hlc908_rag_sources');
  if (!hlc908_box) return;
  hlc908_box.innerHTML = (hlc908_sources || []).map((hlc908_s, hlc908_idx) => `
    <div class="hlc908_cite_card" data-cite-card="${hlc908_idx + 1}">
      <div class="hlc908_cite_head">
        <span>[${hlc908_idx + 1}] ${hlc908_escapeHtml(hlc908_s.docName)}</span>
        <span class="hlc908_cite_score">示例资料</span>
      </div>
      <p class="hlc908_cite_text">${hlc908_escapeHtml(hlc908_s.text)}</p>
    </div>
  `).join('');
}

function hlc908_renderReviewResult(hlc908_data) {
  const hlc908_box = document.querySelector('.hlc908_review_result_box');
  if (!hlc908_box) return;
  const hlc908_r = hlc908_data.result || {};
  const hlc908_sentLabels = { positive: '正面好评', negative: '负面差评', mixed: '褒贬混合', neutral: '中性含糊' };
  const hlc908_pct = Math.round(Number(hlc908_r.confidence || 0) * 100);
  const hlc908_aspectsHtml = (hlc908_r.aspects || []).map((hlc908_a) => `<span class="hlc908_tag_chip">${hlc908_escapeHtml(hlc908_a)}</span>`).join('');
  const hlc908_entitiesHtml = (hlc908_r.entities || []).map((hlc908_e) => `<span class="hlc908_tag_chip">${hlc908_escapeHtml(hlc908_e.name)} (${hlc908_escapeHtml(hlc908_e.type)})</span>`).join('') || '<span class="hlc908_entity_empty">未识别明确实体</span>';

  hlc908_box.hidden = false;
  hlc908_box.innerHTML = `
    <div class="hlc908_review_header">
      <span class="hlc908_sentiment_pill hlc908_sent_${hlc908_escapeHtml(hlc908_r.sentiment || 'neutral')}">${hlc908_sentLabels[hlc908_r.sentiment] || hlc908_r.sentiment}</span>
      
      <span class="hlc908_tag_chip">${hlc908_r.need_review ? '需人工复核' : '校验通过'}</span>
    </div>
    <p class="hlc908_review_summary"><strong>摘要：</strong>${hlc908_escapeHtml(hlc908_r.summary || '')}</p>
    <div><strong class="hlc908_review_label">评价维度：</strong><div class="hlc908_tags_row">${hlc908_aspectsHtml}</div></div>
    <div><strong class="hlc908_review_label">提取实体：</strong><div class="hlc908_tags_row">${hlc908_entitiesHtml}</div></div>
    <pre class="hlc908_json_pre">${hlc908_escapeHtml(JSON.stringify(hlc908_r, null, 2))}</pre>
  `;
}

async function hlc908_loadReviewRuns() {
  const hlc908_box = document.querySelector('.hlc908_review_runs');
  if (!hlc908_box) return;
  try {
    const hlc908_runs = (await hlc908_api('/ai/runs?mode=review&limit=8')) || [];
    hlc908_box.innerHTML = hlc908_runs.map((hlc908_run) => `
      <div class="hlc908_cite_card">
        <div class="hlc908_review_run_head">
          <span class="hlc908_sentiment_pill hlc908_sent_${hlc908_escapeHtml(hlc908_run.result?.sentiment || 'neutral')}">${hlc908_escapeHtml(hlc908_run.result?.sentiment || '-')}</span>
          <small class="hlc908_review_model">${hlc908_escapeHtml(hlc908_run.model || '')}</small>
        </div>
        <div class="hlc908_review_input_text">“${hlc908_escapeHtml(hlc908_run.input_text)}”</div>
        <div class="hlc908_review_run_summary">摘要：${hlc908_escapeHtml(hlc908_run.result?.summary || '')}</div>
      </div>
    `).join('');
  } catch (hlc908_err) {
    console.error('[hlc908_ai_runs_error]', hlc908_err);
  }
}

async function hlc908_initAi() {
  hlc908_renderBottomNav('ai');
  const hlc908_settings = document.querySelector('.hlc908_ai_settings');
  document.querySelector('.hlc908_ai_menu').addEventListener('click', () => hlc908_settings.showModal());
  hlc908_settings.addEventListener('click', (hlc908_event) => {
    if (hlc908_event.target === hlc908_settings || hlc908_event.target.closest('.hlc908_modal_close')) hlc908_settings.close();
  });
  if (new URLSearchParams(location.search).get('persona') === 'support') hlc908_aiState.persona = 'support';
  hlc908_resetChat();

  document.querySelector('.hlc908_provider_select')?.addEventListener('change', (hlc908_ev) => {
    hlc908_aiState.provider = hlc908_ev.target.value;
    const hlc908_p = (hlc908_aiState.config?.providers || []).find((hlc908_x) => hlc908_x.id === hlc908_aiState.provider);
    hlc908_aiState.model = hlc908_p?.defaultModel || '';
    hlc908_renderProviderAndModels();
    hlc908_toast(`已切换至 ${hlc908_p?.name || hlc908_aiState.provider}`);
  });

  document.querySelector('.hlc908_model_select')?.addEventListener('change', (hlc908_ev) => {
    hlc908_aiState.model = hlc908_ev.target.value;
  });

  document.querySelector('.hlc908_ai_mode_tabs')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_tab = hlc908_ev.target.closest('[data-mode]');
    if (!hlc908_tab) return;
    hlc908_aiState.mode = hlc908_tab.dataset.mode;
    document.querySelectorAll('.hlc908_ai_mode_tab').forEach((hlc908_t) => {
      const hlc908_active = hlc908_t.dataset.mode === hlc908_aiState.mode;
      hlc908_t.classList.toggle('hlc908_sort_active', hlc908_active);
      hlc908_t.setAttribute('aria-selected', String(hlc908_active));
    });
    document.querySelectorAll('.hlc908_ai_panel').forEach((hlc908_p) => {
      hlc908_p.classList.toggle('hlc908_ai_panel_active', hlc908_p.dataset.panel === hlc908_aiState.mode);
    });
  });

  document.querySelector('.hlc908_once_cloud')?.addEventListener('click', (hlc908_ev) => {
    if (!hlc908_getToken()) return hlc908_toast('请先登录，再选择单次云端');
    const hlc908_once = hlc908_ev.currentTarget;
    const hlc908_enabled = hlc908_once.getAttribute('aria-pressed') !== 'true';
    hlc908_once.setAttribute('aria-pressed', String(hlc908_enabled));
    hlc908_once.textContent = hlc908_enabled ? '下条云端 ✓' : '单次云端';
    if (hlc908_enabled) hlc908_toast('仅下一条发往硅基流动，限 300 字，请勿提供隐私信息');
  });

  document.querySelector('.hlc908_persona_row')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_btn = hlc908_ev.target.closest('[data-persona]');
    if (!hlc908_btn || hlc908_btn.dataset.persona === hlc908_aiState.persona) return;
    hlc908_aiState.persona = hlc908_btn.dataset.persona;
    hlc908_resetChat();
  });

  document.querySelector('.hlc908_chat_reset').addEventListener('click', hlc908_resetChat);

  document.querySelector('.hlc908_session_select').addEventListener('change', async (hlc908_event) => {
    const hlc908_id = Number(hlc908_event.target.value);
    try {
      if (hlc908_id) await hlc908_openSession(hlc908_id);
      else hlc908_resetChat();
      hlc908_settings.close();
      document.querySelector('[data-mode="chat"]').click();
    } catch (hlc908_error) {
      hlc908_toast(hlc908_error.message);
    }
  });

  document.querySelector('.hlc908_new_session_btn')?.addEventListener('click', async () => {
    try {
      const hlc908_created = await hlc908_api('/ai/sessions', {
        method: 'POST',
        body: { persona: hlc908_aiState.persona, provider: hlc908_aiState.provider, model: hlc908_aiState.model }
      });
      await hlc908_loadSessions(hlc908_created.id);
      hlc908_settings.close();
      document.querySelector('[data-mode="chat"]').click();
      hlc908_toast('已创建新对话');
    } catch (hlc908_err) {
      hlc908_toast(hlc908_err.message);
    }
  });

  document.querySelector('.hlc908_rename_session_btn')?.addEventListener('click', () => {
    if (!hlc908_aiState.sessionId) return;
    hlc908_settings.close();
    const hlc908_curr = hlc908_aiState.sessions.find((hlc908_s) => hlc908_s.id === hlc908_aiState.sessionId);
    hlc908_openModal(
      '重命名对话',
      `<form class="hlc908_rename_form">
        <input class="hlc908_input_field" name="title" required maxlength="40" value="${hlc908_escapeHtml(hlc908_curr?.title || '')}">
        <button type="submit" class="hlc908_primary_btn">保存</button>
      </form>`
    );
    document.querySelector('.hlc908_rename_form')?.addEventListener('submit', async (hlc908_ev) => {
      hlc908_ev.preventDefault();
      const hlc908_title = hlc908_ev.target.querySelector('input[name="title"]').value.trim();
      if (!hlc908_title) return;
      try {
        await hlc908_api(`/ai/sessions/${hlc908_aiState.sessionId}`, { method: 'PUT', body: { title: hlc908_title } });
        hlc908_closeModal();
        await hlc908_loadSessions(hlc908_aiState.sessionId);
        hlc908_toast('会话名称已更新');
      } catch (hlc908_err) {
        hlc908_toast(hlc908_err.message);
      }
    });
  });

  document.querySelector('.hlc908_del_session_btn')?.addEventListener('click', async () => {
    if (!hlc908_aiState.sessionId || !window.confirm('删除这段对话及其中的消息？')) return;
    try {
      await hlc908_api(`/ai/sessions/${hlc908_aiState.sessionId}`, { method: 'DELETE' });
      hlc908_resetChat();
      await hlc908_loadSessions();
      hlc908_settings.close();
      hlc908_toast('会话已删除');
    } catch (hlc908_err) {
      hlc908_toast(hlc908_err.message);
    }
  });

  document.querySelector('.hlc908_quick_prompts')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_btn = hlc908_ev.target.closest('[data-quick-prompt]');
    if (!hlc908_btn) return;
    hlc908_sendMessage(hlc908_btn.dataset.quickPrompt);
  });

  const hlc908_chatInput = document.querySelector('.hlc908_chat_input');
  hlc908_chatInput?.addEventListener('keydown', (hlc908_ev) => {
    if (hlc908_ev.key === 'Enter' && !hlc908_ev.shiftKey && !hlc908_ev.isComposing) {
      hlc908_ev.preventDefault();
      document.querySelector('.hlc908_chat_form')?.requestSubmit();
    }
  });

  document.querySelector('.hlc908_chat_form')?.addEventListener('submit', (hlc908_ev) => {
    hlc908_ev.preventDefault();
    const hlc908_val = hlc908_chatInput ? hlc908_chatInput.value : '';
    if (!hlc908_val.trim() || hlc908_aiState.abortController) return;
    if (hlc908_chatInput) hlc908_chatInput.value = '';
    hlc908_sendMessage(hlc908_val);
  });

  document.querySelector('.hlc908_cancel_chat_btn')?.addEventListener('click', () => {
    hlc908_aiState.abortController?.abort();
  });

  document.querySelector('.hlc908_export_chat_btn')?.addEventListener('click', () => {
    if (!hlc908_aiState.messages.length) {
      hlc908_toast('当前会话暂无消息可导出');
      return;
    }
    const hlc908_lines = [`# 小团 AI 对话记录`, ''];
    for (const hlc908_m of hlc908_aiState.messages) {
      hlc908_lines.push(`## ${hlc908_m.role === 'user' ? '用户' : '小团'}`, '', hlc908_m.content, '');
    }
    const hlc908_blob = new Blob([hlc908_lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const hlc908_url = URL.createObjectURL(hlc908_blob);
    const hlc908_a = document.createElement('a');
    hlc908_a.href = hlc908_url;
    hlc908_a.download = `he-xiaotuan-chat-${Date.now()}.md`;
    document.body.appendChild(hlc908_a);
    hlc908_a.click();
    hlc908_a.remove();
    URL.revokeObjectURL(hlc908_url);
  });

  document.querySelector('.hlc908_rag_upload_btn')?.addEventListener('click', () => {
    const hlc908_fileInput = document.querySelector('.hlc908_rag_file_input');
    const hlc908_file = hlc908_fileInput?.files?.[0];
    if (!hlc908_file) {
      hlc908_toast('请先选择 .txt 或 .md 文件');
      return;
    }
    const hlc908_reader = new FileReader();
    hlc908_reader.onload = async () => {
      try {
        await hlc908_api('/ai/documents', {
          method: 'POST',
          body: { name: hlc908_file.name, content: String(hlc908_reader.result || ''), provider: hlc908_aiState.provider }
        });
        if (hlc908_fileInput) hlc908_fileInput.value = '';
        hlc908_toast('文档已切片并入库');
        await hlc908_loadDocuments();
      } catch (hlc908_err) {
        hlc908_toast(hlc908_err.message);
      }
    };
    hlc908_reader.readAsText(hlc908_file, 'utf-8');
  });

  document.querySelector('.hlc908_doc_list')?.addEventListener('click', async (hlc908_ev) => {
    const hlc908_del = hlc908_ev.target.closest('[data-del-doc]');
    if (!hlc908_del) return;
    try {
      await hlc908_api(`/ai/documents/${hlc908_del.dataset.delDoc}`, { method: 'DELETE' });
      hlc908_toast('文档已删除');
      await hlc908_loadDocuments();
    } catch (hlc908_err) {
      hlc908_toast(hlc908_err.message);
    }
  });

  document.querySelector('.hlc908_rag_form')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_btn = hlc908_ev.target.closest('[data-rag-q]');
    if (!hlc908_btn) return;
    const hlc908_inp = document.querySelector('.hlc908_rag_input');
    if (hlc908_inp) hlc908_inp.value = hlc908_btn.dataset.ragQ;
  });

  document.querySelector('.hlc908_rag_form')?.addEventListener('submit', async (hlc908_ev) => {
    hlc908_ev.preventDefault();
    const hlc908_inp = document.querySelector('.hlc908_rag_input');
    const hlc908_question = hlc908_inp?.value.trim() || '';
    const hlc908_status = document.querySelector('.hlc908_rag_status');
    const hlc908_box = document.querySelector('.hlc908_rag_answer_box');
    const hlc908_body = document.querySelector('.hlc908_rag_answer_body');
    const hlc908_btn = document.querySelector('.hlc908_rag_submit_btn');
    if (!hlc908_question) return;

    if (hlc908_btn) hlc908_btn.disabled = true;
    if (hlc908_status) hlc908_status.textContent = '正在检索知识库并生成回答...';
    if (hlc908_box) hlc908_box.hidden = false;
    if (hlc908_body) hlc908_body.textContent = '检索中...';

    const hlc908_onCite = (hlc908_num) => {
      document.querySelectorAll('.hlc908_cite_card').forEach((hlc908_c) => hlc908_c.classList.remove('hlc908_cite_highlight'));
      const hlc908_target = document.querySelector(`[data-cite-card="${hlc908_num}"]`);
      if (hlc908_target) {
        hlc908_target.classList.add('hlc908_cite_highlight');
        hlc908_target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    try {
      const hlc908_payload = { question: hlc908_question, provider: hlc908_aiState.provider, model: hlc908_aiState.model, stream: true };

      const hlc908_resp = await hlc908_localReply('/ai/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hlc908_payload)
      });
      const hlc908_ctype = hlc908_resp.headers.get('Content-Type') || '';
      let hlc908_acc = '';
      let hlc908_done = null;

      if (!hlc908_resp.ok || hlc908_ctype.includes('application/json')) {
        const hlc908_json = await hlc908_resp.json();

        if (!hlc908_resp.ok || hlc908_json.code !== 0) throw new Error(hlc908_json.msg);
        hlc908_done = hlc908_json.data;
        hlc908_renderRagSources(hlc908_done.sources);
        window.hlc908_renderMarkdown(hlc908_body, hlc908_done.reply, { onCite: hlc908_onCite });
      } else {
        await hlc908_consumeSse(hlc908_resp, {
          onMeta(hlc908_meta) {
            hlc908_renderRagSources(hlc908_meta.sources);
          },
          onDelta(hlc908_piece) {
            hlc908_acc += hlc908_piece;
            window.hlc908_renderMarkdown(hlc908_body, hlc908_acc, { onCite: hlc908_onCite });
          },
          onDone(hlc908_data) {
            hlc908_done = hlc908_data;

          }
        });
      }
      if (hlc908_status && hlc908_done) {
        hlc908_status.textContent = `${hlc908_done.mode === 'llm' ? '云端大模型' : '本地关键词检索'} · 引用 ${(hlc908_done.sources || []).length} 条`;
      }
    } catch (hlc908_err) {
      console.error('[hlc908_llm_error] /api/ai/rag:', hlc908_err);
      if (hlc908_status) hlc908_status.textContent = hlc908_err.message;
      hlc908_toast(hlc908_err.message);
    } finally {
      if (hlc908_btn) hlc908_btn.disabled = false;
    }
  });

  document.querySelector('.hlc908_review_form')?.addEventListener('click', async (hlc908_ev) => {
    const hlc908_sample = hlc908_ev.target.closest('[data-rev-sample]');
    const hlc908_inp = document.querySelector('.hlc908_review_input');
    if (hlc908_sample && hlc908_inp) {
      hlc908_inp.value = hlc908_sample.dataset.revSample;
      return;
    }
    if (hlc908_ev.target.closest('.hlc908_pull_real_comment') && hlc908_inp) {
      try {
        const hlc908_det = await hlc908_api('/products/detail?id=1');
        const hlc908_c = hlc908_det?.comments?.[0]?.content;
        hlc908_inp.value = hlc908_c || '锅包肉外酥里嫩，配送速度很快！';
        hlc908_toast('已填入数据库真实商品评价');
      } catch (hlc908_err) {
        hlc908_toast(hlc908_err.message);
      }
    }
  });

  document.querySelector('.hlc908_review_form')?.addEventListener('submit', async (hlc908_ev) => {
    hlc908_ev.preventDefault();
    const hlc908_inp = document.querySelector('.hlc908_review_input');
    const hlc908_text = hlc908_inp?.value.trim() || '';
    const hlc908_status = document.querySelector('.hlc908_review_status');
    const hlc908_btn = document.querySelector('.hlc908_review_submit_btn');
    if (!hlc908_text) return;

    if (hlc908_btn) hlc908_btn.disabled = true;
    if (hlc908_status) hlc908_status.textContent = '正在执行 JSON 结构化分析...';
    try {
      const hlc908_data = await hlc908_api('/ai/review', {
        method: 'POST',
        body: { text: hlc908_text, provider: hlc908_aiState.provider, model: hlc908_aiState.model }
      });
      hlc908_renderReviewResult(hlc908_data);
      if (hlc908_status) {
        hlc908_status.textContent = `${hlc908_data.mode === 'llm' ? '云端大模型' : '关键词演示'} · 尝试 ${hlc908_data.attempts} 次 · 校验${hlc908_data.valid ? '通过' : '转人工'}`;
      }
      await hlc908_loadReviewRuns();
    } catch (hlc908_err) {
      if (hlc908_status) hlc908_status.textContent = hlc908_err.message;
      hlc908_toast(hlc908_err.message);
    } finally {
      if (hlc908_btn) hlc908_btn.disabled = false;
    }
  });

  try {
    hlc908_aiState.config = await hlc908_api('/ai/config');
    hlc908_aiState.provider = hlc908_aiState.config.defaultProvider || 'siliconflow';
    hlc908_aiState.model = hlc908_aiState.config.defaultModel || '';
    hlc908_renderProviderAndModels();
  } catch (hlc908_err) {
    hlc908_toast(`加载 AI 配置失败：${hlc908_err.message}`);
  }
  await Promise.all([hlc908_loadSessions(), hlc908_loadDocuments(), hlc908_loadReviewRuns()]);
}

document.addEventListener('DOMContentLoaded', hlc908_initAi);
