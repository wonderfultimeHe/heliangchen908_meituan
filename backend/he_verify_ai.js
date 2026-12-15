/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
process.env.HE_STORAGE_TEST_LOCAL = '1';
const he_assert = require('node:assert/strict');
const he_crypto = require('node:crypto');
const he_fs = require('node:fs');
const he_os = require('node:os');
const he_path = require('node:path');
const { once: he_once } = require('node:events');
const { test: he_test } = require('node:test');

he_test('小团 LLM 对话、客服、RAG 知识库与评论结构化分析验收', async (he_t) => {
  const he_dir = he_fs.mkdtempSync(he_path.join(he_os.tmpdir(), 'he_ai_'));
  he_t.after(() => he_fs.rmSync(he_dir, { recursive: true, force: true }));

  process.env.DB_PATH = he_path.join(he_dir, 'he_ai_test.sqlite');
  process.env.JWT_SECRET = he_crypto.randomBytes(32).toString('hex');
  process.env.LLM_API_KEY = '';
  process.env.SILICONFLOW_API_KEY = '';
  process.env.QINIU_API_KEY = '';
  process.env.LLM_BASE_URL = '';

  const he_app = require('./app');
  const { he_initializeDatabase, he_query } = require('./config/he_db');
  const { he_validateReview } = require('./models/he_review');
  await he_initializeDatabase();

  const he_server = he_app.listen(0, '127.0.0.1');
  await he_once(he_server, 'listening');
  he_t.after(() => new Promise((he_done) => he_server.close(he_done)));
  const he_origin = `http://127.0.0.1:${he_server.address().port}`;

  async function he_jsonReq(he_method, he_pathname, he_body, he_expected = 200) {
    const he_res = await fetch(he_origin + '/api/ai' + he_pathname, {
      method: he_method,
      headers: { 'Content-Type': 'application/json' },
      body: he_body === undefined ? undefined : JSON.stringify(he_body),
      signal: AbortSignal.timeout(5000)
    });
    const he_json = await he_res.json();
    he_assert.equal(he_res.status, he_expected, `${he_method} ${he_pathname}: ${he_json.msg}`);
    he_assert.equal(he_json.code, he_expected < 400 ? 0 : he_expected);
    return he_json.data;
  }

  await he_t.test('数据库 v3 四张 AI 业务表种子数量与前端静态资源校验', async () => {
    for (const he_tbl of ['he_ai_sessions', 'he_ai_messages', 'he_ai_documents', 'he_ai_runs']) {
      const he_rows = await he_query(`SELECT id FROM ${he_tbl}`);
      he_assert.ok(he_rows.length >= 8, `${he_tbl} 至少需要 8 条数据，当前 ${he_rows.length}`);
    }
    he_assert.deepEqual(await he_query('PRAGMA foreign_key_check'), []);

    for (const he_asset of ['/ai.html', '/js/he_markdown.js', '/js/he_ai.js']) {
      const he_r = await fetch(he_origin + he_asset);
      he_assert.equal(he_r.status, 200, he_asset);
      const he_text = await he_r.text();
      he_assert.ok(!/SILICONFLOW_API_KEY|QINIU_API_KEY|LLM_API_KEY/.test(he_text), `${he_asset} 不应含后端密钥环境变量名`);
    }
  });

  await he_t.test('AI 配置、会话管理、小团/客服双人设流式与压缩', async () => {
    const he_cfg = await he_jsonReq('GET', '/config');
    he_assert.equal(he_cfg.providers.length, 2);
    he_assert.ok(he_cfg.providers.every((he_p) => he_p.configured === false && !('key' in he_p)));
    he_assert.ok(he_cfg.models.some((he_m) => he_m.provider === 'qiniu'));

    const he_session = await he_jsonReq('POST', '/sessions', {
      title: '验收会话',
      persona: 'assistant',
      provider: 'siliconflow'
    }, 201);
    const he_renamed = await he_jsonReq('PUT', `/sessions/${he_session.id}`, { title: '软件园午餐实测' });
    he_assert.equal(he_renamed.title, '软件园午餐实测');

    const he_chat = await he_jsonReq('POST', '/chat', {
      sessionId: he_session.id,
      message: '推荐 10 元以内解渴的柠檬水或奶茶',
      persona: 'assistant',
      provider: 'siliconflow',
      stream: false
    });
    he_assert.equal(he_chat.mode, 'local-fallback');
    he_assert.ok(Array.isArray(he_chat.matchedProducts) && he_chat.matchedProducts.length > 0);
    for (const he_product of he_chat.matchedProducts) {
      const [he_record] = await he_query('SELECT image FROM he_products WHERE id = ?', [he_product.id]);
      he_assert.equal(he_product.image, he_record.image);
    }
    he_assert.ok(he_chat.usage.total_tokens > 0);

    // 测试 SSE 流式输出 + 校园客服人设拒答无关问题
    const he_sseRes = await fetch(he_origin + '/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: he_session.id,
        message: '帮我写一段 Python 快速排序代码',
        persona: 'support',
        provider: 'qiniu',
        stream: true
      })
    });
    he_assert.equal(he_sseRes.status, 200);
    he_assert.ok((he_sseRes.headers.get('content-type') || '').includes('text/event-stream'));
    const he_sseText = await he_sseRes.text();
    he_assert.ok(he_sseText.includes('"type":"delta"'));
    he_assert.ok(he_sseText.includes('"type":"done"'));
    he_assert.ok(he_sseText.includes('校园在线客服'));

    // 连续追加轮次触发摘要压缩（超过 8 条消息）
    let he_lastChat = null;
    for (let he_i = 1; he_i <= 4; he_i += 1) {
      he_lastChat = await he_jsonReq('POST', '/chat', {
        sessionId: he_session.id,
        message: `第${he_i}轮追问：锅包肉和拿铁多少钱？`,
        persona: 'assistant',
        stream: false
      });
    }
    he_assert.equal(he_lastChat.compressed, true);
    he_assert.ok(he_lastChat.summary.length > 0);

    const he_hist = await he_jsonReq('GET', `/sessions/${he_session.id}/messages`);
    he_assert.equal(he_hist.messages.length, 12);
    await he_jsonReq('DELETE', `/sessions/${he_session.id}`);
    he_assert.equal((await he_query('SELECT id FROM he_ai_messages WHERE session_id = ?', [he_session.id])).length, 0);
  });

  await he_t.test('RAG 知识库上传、引用检索与删除', async () => {
    const he_doc = await he_jsonReq('POST', '/documents', {
      name: 'night_snack_notice.md',
      content: '大连东软软件园夜间加餐档口营业至 23:00，支持东门外卖柜取餐与满 20 减 3 元校园券。'
    }, 201);
    he_assert.equal(he_doc.name, 'night_snack_notice.md');
    const he_docs = await he_jsonReq('GET', '/documents');
    he_assert.ok(he_docs.some((he_d) => he_d.id === he_doc.id));

    const he_rag = await he_jsonReq('POST', '/rag', {
      question: '夜间加餐档口营业到几点，在哪里取餐？',
      stream: false
    });
    he_assert.equal(he_rag.mode, 'local-fallback');
    he_assert.ok(he_rag.sources.some((he_s) => he_s.docName === 'night_snack_notice.md'));
    he_assert.ok(he_rag.reply.includes('[1]'));

    await he_jsonReq('DELETE', `/documents/${he_doc.id}`);
  });

  await he_t.test('Harness Engineering 评论结构化 JSON 提取与历史落库', async () => {
    const he_rev = await he_jsonReq('POST', '/review', {
      text: '锅包肉送到宿舍还是脆的，就是米饭稍微硬了点。'
    });
    he_assert.equal(he_rev.valid, true);
    he_assert.equal(he_validateReview(he_rev.result).ok, true);
    he_assert.equal(he_rev.result.sentiment, 'mixed');
    he_assert.ok(he_rev.result.entities.some((he_e) => he_e.name === '锅包肉'));

    const he_runs = await he_jsonReq('GET', '/runs?mode=review&limit=5');
    he_assert.ok(he_runs.some((he_r) => he_r.id === he_rev.id));
  });
});
