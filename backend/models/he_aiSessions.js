/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-11 | 大模型：Gemini
 */
const { he_query, he_execute, he_transaction } = require('../config/he_db');
const { he_check, he_text, he_integer, he_choice } = require('../utils/he_validation');
const { he_estimateTokens, he_sendChat } = require('./he_llm');

async function he_listSessions() {
  return he_query(
    `SELECT s.*,
            (SELECT count(*) FROM he_ai_messages m WHERE m.session_id = s.id) AS message_count
     FROM he_ai_sessions s
     ORDER BY s.updated_at DESC, s.id DESC`
  );
}

async function he_getSession(he_idRaw) {
  const he_id = he_integer(he_idRaw, 'sessionId');
  const [he_row] = await he_query('SELECT * FROM he_ai_sessions WHERE id = ?', [he_id]);
  he_check(he_row, '对话会话不存在', 404);
  return he_row;
}

async function he_createSession({ title, persona = 'assistant', provider = 'siliconflow', model = '' } = {}) {
  const he_persona = he_choice(persona || 'assistant', ['assistant', 'support'], 'persona');
  const he_provider = he_choice(provider || 'siliconflow', ['siliconflow', 'qiniu'], 'provider');
  const he_title = he_text(title || (he_persona === 'support' ? '校园在线客服咨询' : '小团校园美食咨询'), 'title');
  const he_model = he_text(model || '', 'model', true);

  await he_execute(
    'INSERT INTO he_ai_sessions (title, persona, provider, model) VALUES (?, ?, ?, ?)',
    [he_title.slice(0, 40), he_persona, he_provider, he_model]
  );
  const [he_created] = await he_query('SELECT * FROM he_ai_sessions ORDER BY id DESC LIMIT 1');
  return he_created;
}

async function he_renameSession(he_idRaw, he_titleRaw) {
  const he_id = he_integer(he_idRaw, 'id');
  const he_title = he_text(he_titleRaw, 'title').slice(0, 40);
  const he_changes = await he_execute(
    'UPDATE he_ai_sessions SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [he_title, he_id]
  );
  he_check(he_changes > 0, '对话会话不存在', 404);
  return he_getSession(he_id);
}

async function he_deleteSession(he_idRaw) {
  const he_id = he_integer(he_idRaw, 'id');
  const he_changes = await he_execute('DELETE FROM he_ai_sessions WHERE id = ?', [he_id]);
  he_check(he_changes > 0, '对话会话不存在', 404);
  return { id: he_id };
}

async function he_listMessages(he_sessionIdRaw) {
  const he_sessionId = he_integer(he_sessionIdRaw, 'id');
  await he_getSession(he_sessionId);
  return he_query(
    'SELECT * FROM he_ai_messages WHERE session_id = ? ORDER BY id ASC',
    [he_sessionId]
  );
}

async function he_appendExchange(he_sessionId, he_userText, he_replyText, he_usage = {}, he_meta = {}) {
  return he_transaction((he_tx) => {
    const [he_session] = he_tx.he_query('SELECT * FROM he_ai_sessions WHERE id = ?', [he_sessionId]);
    he_check(he_session, '对话会话不存在', 404);
    const he_existingCount = he_tx.he_query('SELECT count(*) AS cnt FROM he_ai_messages WHERE session_id = ?', [he_sessionId])[0].cnt;

    he_tx.he_execute(
      'INSERT INTO he_ai_messages (session_id, role, content, prompt_tokens, completion_tokens, total_tokens) VALUES (?, ?, ?, ?, ?, ?)',
      [he_sessionId, 'user', he_userText, 0, 0, 0]
    );
    he_tx.he_execute(
      'INSERT INTO he_ai_messages (session_id, role, content, prompt_tokens, completion_tokens, total_tokens) VALUES (?, ?, ?, ?, ?, ?)',
      [
        he_sessionId,
        'assistant',
        he_replyText,
        Number(he_usage.prompt_tokens || 0),
        Number(he_usage.completion_tokens || 0),
        Number(he_usage.total_tokens || 0)
      ]
    );

    const he_nextTitle = he_existingCount === 0 && /^(小团校园美食咨询|校园在线客服咨询|新对话)/.test(he_session.title)
      ? he_userText.trim().slice(0, 22)
      : he_session.title;

    he_tx.he_execute(
      'UPDATE he_ai_sessions SET title = ?, persona = ?, provider = ?, model = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [
        he_nextTitle,
        he_meta.persona || he_session.persona,
        he_meta.provider || he_session.provider,
        he_meta.model || he_session.model,
        he_sessionId
      ]
    );
  });
}

async function he_compressSessionIfNeeded(he_sessionId, he_service, he_signal) {
  const he_session = await he_getSession(he_sessionId);
  const he_messages = await he_query(
    'SELECT id, role, content FROM he_ai_messages WHERE session_id = ? ORDER BY id ASC',
    [he_sessionId]
  );
  const he_totalEstTokens = he_messages.reduce((he_s, he_m) => he_s + he_estimateTokens(he_m.content), 0);

  if (he_messages.length <= 8 && he_totalEstTokens <= 1800) {
    return { compressed: false, summary: he_session.summary };
  }

  const he_older = he_messages.slice(0, Math.max(0, he_messages.length - 6));
  if (!he_older.length) {
    return { compressed: false, summary: he_session.summary };
  }

  const he_transcript = he_older
    .map((he_m) => `${he_m.role === 'user' ? '用户' : '小团'}：${he_m.content.slice(0, 120)}`)
    .join('\n');

  let he_newSummary = '';
  if (he_service?.key) {
    try {
      const he_res = await he_sendChat(
        [
          {
            role: 'system',
            content: '请用不超过 120 字的简洁中文，将以下校园美团历史对话压缩为关键需求与推荐结论摘要，保留历史已有重点。'
          },
          {
            role: 'user',
            content: `${he_session.summary ? `已有摘要：${he_session.summary}\n` : ''}新增较早对话：\n${he_transcript}`
          }
        ],
        he_service,
        he_signal,
        { maxTokens: 220, temperature: 0.2 }
      );
      he_newSummary = he_res.content.trim().slice(0, 320);
    } catch (he_err) {
      console.warn('[he_session_compress] LLM 摘要降级本地压缩:', he_err.message);
    }
  }

  if (!he_newSummary) {
    const he_userLines = he_older
      .filter((he_m) => he_m.role === 'user')
      .map((he_m) => he_m.content.trim().slice(0, 28));
    he_newSummary = `较早 ${he_older.length} 条对话重点：${he_userLines.slice(-4).join('；')}`.slice(0, 260);
  }

  await he_execute('UPDATE he_ai_sessions SET summary = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
    he_newSummary,
    he_sessionId
  ]);
  return { compressed: true, summary: he_newSummary };
}

async function he_saveAiRun(he_mode, he_inputText, he_resultObj, he_meta = {}) {
  const he_usage = he_meta.usage || {};
  await he_execute(
    'INSERT INTO he_ai_runs (mode, input_text, result_json, model, prompt_tokens, completion_tokens, total_tokens) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      he_mode,
      String(he_inputText || ''),
      JSON.stringify(he_resultObj),
      String(he_meta.model || ''),
      Number(he_usage.prompt_tokens || 0),
      Number(he_usage.completion_tokens || 0),
      Number(he_usage.total_tokens || 0)
    ]
  );
  const [he_row] = await he_query('SELECT * FROM he_ai_runs ORDER BY id DESC LIMIT 1');
  return { ...he_row, result: JSON.parse(he_row.result_json) };
}

async function he_listAiRuns(he_mode = '', he_limit = 15) {
  const he_safeLimit = Math.max(1, Math.min(50, Number(he_limit) || 15));
  const he_rows = he_mode
    ? await he_query('SELECT * FROM he_ai_runs WHERE mode = ? ORDER BY id DESC LIMIT ?', [he_mode, he_safeLimit])
    : await he_query('SELECT * FROM he_ai_runs ORDER BY id DESC LIMIT ?', [he_safeLimit]);
  return he_rows.map((he_r) => ({ ...he_r, result: JSON.parse(he_r.result_json) }));
}

module.exports = {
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
};
