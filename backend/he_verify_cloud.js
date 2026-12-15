/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
const he_assert = require('node:assert/strict');
const { test: he_test } = require('node:test');
const { randomBytes: he_randomBytes } = require('node:crypto');
const { once: he_once } = require('node:events');
const { Writable: he_Writable, Readable: he_Readable } = require('node:stream');

he_test('模拟 Upstash REST 和模型响应，不连接任何云服务', async (he_t) => {
  Object.assign(process.env, {
    HE_STORAGE_TEST_LOCAL: '0', HE_AI_DAILY_LIMIT: '2',
    UPSTASH_REDIS_REST_URL: 'https://demo.upstash.io',
    UPSTASH_REDIS_REST_TOKEN: 'test-only', HE_SNAPSHOT_SECRET: he_randomBytes(32).toString('hex'),
    JWT_SECRET: he_randomBytes(32).toString('hex'), SILICONFLOW_API_KEY: 'unit-test',
    SILICONFLOW_BASE_URL: 'https://example.invalid/v1', SILICONFLOW_PROXY: ''
  });
  let he_value = null;
  let he_offline = false;
  let he_calls = 0;
  let he_budget = 0;
  const he_fetch = global.fetch;
  he_t.mock.method(global, 'fetch', async (he_url, he_init) => {
    he_assert.equal(he_url, 'https://demo.upstash.io');
    const [he_cmd, he_script, , he_key, he_expected, he_next] = JSON.parse(he_init.body);
    if (he_offline) return new Response(null, { status: 503 });
    if (he_cmd === 'GET') return Response.json({ result: he_value });
    he_assert.equal(he_cmd, 'EVAL');
    if (he_key.startsWith('he:campus:chat:')) {
      he_assert.match(he_script, /INCR/);
      return Response.json({ result: he_budget++ < Number(he_expected) ? 1 : 0 });
    }
    he_assert.match(he_script, /string.sub/);
    if ((he_value?.slice(0, 16) || '') !== he_expected) return Response.json({ result: 0 });
    he_value = he_next;
    return Response.json({ result: 1 });
  });
  he_t.mock.method(require('node:https'), 'request', (he_url, he_options, he_callback) => {
    he_calls++;
    he_assert.equal(he_url, 'https://example.invalid/v1/chat/completions');
    return new he_Writable({
      write(he_chunk, he_encoding, he_done) {
        const he_body = JSON.parse(he_chunk.toString());
        he_assert.equal(he_body.model, 'Qwen/Qwen2.5-7B-Instruct');
        he_assert.equal(he_body.max_tokens, 160);
        he_assert.equal(he_body.messages.length, 2);
        const he_reply = he_body.stream
          ? 'data: {"choices":[{"delta":{"content":"OK"}}]}\n\ndata: [DONE]\n\n'
          : '{"choices":[{"message":{"content":"OK"}}]}';
        const he_response = he_Readable.from([Buffer.from(he_reply)]);
        he_response.statusCode = 200;
        he_response.headers = {};
        he_callback(he_response);
        he_done();
      }
    });
  });

  function he_reload() {
    for (const he_module of ['./config/he_db', './config/he_cloud']) delete require.cache[require.resolve(he_module)];
    return require('./config/he_db');
  }
  const he_old = he_reload();
  await he_old.he_initializeDatabase();
  const he_first = he_value;
  const he_db = he_reload();
  const he_sql = 'UPDATE he_products SET shop = ? WHERE id = 1';
  const he_shop = async () => (await he_db.he_query('SELECT shop FROM he_products WHERE id = 1'))[0].shop;
  await he_db.he_execute(he_sql, ['he_private_shop']);
  he_assert.notEqual(he_value, he_first);
  he_assert.ok(!Buffer.from(he_value, 'base64').includes('he_private_shop'));
  await he_assert.rejects(he_old.he_execute(he_sql, ['stale']), { he_status: 409 });
  he_offline = true;
  await he_assert.rejects(he_db.he_execute(he_sql, ['offline']), { he_status: 503 });
  await he_assert.rejects(he_shop(), { he_status: 503 });
  he_offline = false;
  he_assert.equal(await he_shop(), 'he_private_shop');
  const he_valid = he_value;
  he_value = he_valid.slice(0, 30) + (he_valid[30] === 'a' ? 'b' : 'a') + he_valid.slice(31);
  await he_assert.rejects(he_reload().he_initializeDatabase(), { he_status: 503 });
  he_value = he_valid;
  const he_new = he_reload();
  await he_new.he_initializeDatabase();
  he_assert.equal((await he_new.he_query('SELECT shop FROM he_products WHERE id=1'))[0].shop, 'he_private_shop');
  await Promise.all(['A', 'B'].map((he_name) => he_new.he_execute(he_sql, [he_name])));
  he_assert.equal((await he_new.he_query('SELECT shop FROM he_products WHERE id=1'))[0].shop, 'B');
  const he_user = (await he_new.he_query('SELECT * FROM he_users WHERE id=1'))[0];
  const he_token = require('./utils/he_credentials').he_issueToken(he_user);
  const he_server = require('./app').listen(0, '127.0.0.1');
  await he_once(he_server, 'listening');
  he_t.after(() => he_server.close());
  const he_base = 'http://127.0.0.1:' + he_server.address().port + '/api';
  const he_status = await (await he_fetch(he_base + '/health')).json();
  he_assert.equal(he_status.data.storage, 'upstash-encrypted');
  const he_config = await (await he_fetch(he_base + '/ai/config')).json();
  he_assert.equal(he_config.data.economy, true);
  he_assert.equal(he_config.data.dailyLimit, 2);
  he_assert.equal(he_config.data.providers[0].configured, true);
  const he_chat = (he_extra = {}, he_auth = true) => he_fetch(he_base + '/ai/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: he_auth ? 'Bearer ' + he_token : '' },
    body: JSON.stringify({ message: '饮品', persist: false, ...he_extra })
  });
  he_assert.equal((await (await he_chat()).json()).data.mode, 'local-fallback');
  he_assert.equal((await he_chat({ cloud: true }, false)).status, 401);
  he_assert.equal((await he_chat({ cloud: true, message: '问'.repeat(301) })).status, 400);
  he_assert.equal(he_calls, 0);
  he_assert.equal((await (await he_chat({ cloud: true, model: 'expensive', provider: 'qiniu' })).json()).data.mode, 'llm');
  he_assert.match(await (await he_chat({ cloud: true, stream: true })).text(), /"mode":"llm"/);
  he_assert.equal((await he_chat({ cloud: true })).status, 429);
  he_assert.equal(he_calls, 2);
});
