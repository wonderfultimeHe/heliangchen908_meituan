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
const he_express = require('express');

he_test('验证码、注册登录、权限和持久化', async (he_testContext) => {
  const he_dir = he_fs.mkdtempSync(he_path.join(he_os.tmpdir(), 'he_auth_'));
  he_testContext.after(() => he_fs.rmSync(he_dir, { recursive: true, force: true }));
  process.env.DB_PATH = he_path.join(he_dir, 'he_test.sqlite');
  process.env.JWT_SECRET = he_crypto.randomBytes(32).toString('hex');
  const he_app = require('./app');
  const { he_initializeDatabase, he_getSqlModule } = require('./config/he_db');
  const { he_requireAdmin } = require('./middlewares/he_authMiddleware');
  const { he_issueToken } = require('./utils/he_credentials');
  const { he_createCaptcha } = require('./utils/he_captcha');
  await he_initializeDatabase();

  // 管理员探针只挂在临时测试服务上。
  const he_testApp = he_express();
  he_testApp.get('/he_admin_check', he_requireAdmin, (he_req, he_res) => he_res.json({
    code: 0, msg: 'ok', data: he_req.he_user
  }));
  he_testApp.use(he_app);
  const he_server = he_testApp.listen(0, '127.0.0.1');
  await he_once(he_server, 'listening');
  he_testContext.after(() => new Promise((he_resolve) => he_server.close(he_resolve)));
  const he_origin = `http://127.0.0.1:${he_server.address().port}`;

  async function he_request(he_pathname, he_status, he_body, he_token) {
    const he_headers = {};
    if (he_body !== undefined) he_headers['Content-Type'] = 'application/json';
    if (he_token) he_headers.Authorization = `Bearer ${he_token}`;
    const he_response = await fetch(he_origin + he_pathname, {
      method: he_body === undefined ? 'GET' : 'POST',
      headers: he_headers, body: JSON.stringify(he_body), signal: AbortSignal.timeout(5000)
    });
    const he_json = await he_response.json();
    he_assert.equal(he_response.status, he_status, he_pathname + ' ' + he_json.msg);
    he_assert.equal(he_json.code, he_status < 400 ? 0 : he_status);
    if (he_status >= 400) he_assert.equal(he_json.data, null);
    return he_json;
  }

  async function he_challenge() {
    const { data: he_data } = await he_request('/api/user/captcha', 200);
    he_assert.match(he_data.codeText, /^[A-Z2-9]{4}$/);
    he_assert.equal(he_data.expiresIn, 300);
    return { captchaId: he_data.captchaId, captchaCode: he_data.codeText };
  }

  const he_new = { username: 'he_auth_test', password: 'FreshCampus908', nickname: '临时同学',
    phone: '13900000000', email: 'campus@example.test' };
  const he_register = '/api/user/register';
  const he_login = '/api/user/login';
  const he_profile = '/api/user/profile';
  const he_coupon = '/api/user/coupon';
  const he_first = await he_challenge();
  const { data: he_newUser } = await he_request(he_register, 201, { ...he_new, ...he_first, role: 'admin' });
  he_assert.equal(he_newUser.role, 'student');
  he_assert.equal(he_newUser.phone, '139****0000');
  he_assert.equal(he_newUser.email, 'c***@example.test');
  he_assert.deepEqual(Object.keys(he_newUser).sort(),
    ['id', 'username', 'nickname', 'phone', 'email', 'role', 'coupon_claimed', 'created_at'].sort());
  await he_request(he_register, 409, { ...he_new, ...await he_challenge() });
  await he_request(he_login, 400, { ...he_new, ...he_first });
  for (const he_field of [{ username: 'ab' }, { password: '12345' }, { nickname: '  ' },
    { phone: '123' }, { email: 'invalid' }]) {
    await he_request(he_register, 400, { ...he_new, ...he_field, ...await he_challenge() });
  }
  const he_wrong = await he_challenge();
  await he_request(he_login, 400, { ...he_new, ...he_wrong, captchaCode: '0000' });
  await he_request(he_login, 400, { ...he_new, ...he_wrong });
  await he_request(he_login, 401, { ...he_new, password: 'Incorrect908', ...await he_challenge() });
  const { data: he_loginData } = await he_request(he_login, 200, { ...he_new, ...await he_challenge() });
  he_assert.deepEqual(he_loginData.user, he_newUser);
  const he_token = he_loginData.token;
  const he_claims = JSON.parse(Buffer.from(he_token.split('.')[1], 'base64url'));
  he_assert.equal(he_claims.exp - he_claims.iat, 86400);

  // 用隔离时钟签发已超时的真实凭据，再恢复正常时间走 HTTP 校验。
  he_testContext.mock.timers.enable({ apis: ['Date'], now: Date.now() - 86401000 });
  const he_expiredToken = he_issueToken(he_newUser);
  const he_expiredCaptcha = he_createCaptcha();
  he_testContext.mock.timers.reset();
  await he_request(he_login, 400, { ...he_new, captchaId: he_expiredCaptcha.captchaId, captchaCode: he_expiredCaptcha.codeText });
  for (const he_invalid of [undefined, 'invalid', he_token + 'x', he_expiredToken]) {
    const he_denied = await he_request(he_profile, 401, undefined, he_invalid);
    he_assert.equal(he_denied.msg, '未登录或登录已过期');
  }
  await he_request(he_coupon, 401, {});
  he_assert.deepEqual((await he_request(he_profile, 200, undefined, he_token)).data, he_newUser);
  for (let he_i = 0; he_i < 2; he_i++) {
    he_assert.equal((await he_request(he_coupon, 200, {}, he_token)).data.coupon_claimed, 1);
  }
  he_assert.equal((await he_request(he_profile, 200, undefined, he_token)).data.coupon_claimed, 1);

  for (const [he_name, he_password, he_role] of [
    ['he_admin', 'CampusAdmin-908', 'admin'], ['he_student01', 'CampusStudent-908', 'student']
  ]) {
    const { data: he_demo } = await he_request(he_login, 200, {
      username: he_name, password: he_password, ...await he_challenge()
    });
    he_assert.equal(he_demo.user.role, he_role);
    const he_result = await he_request('/he_admin_check', he_role === 'admin' ? 200 : 403, undefined, he_demo.token);
    if (he_role === 'student') he_assert.equal(he_result.msg, '需要管理员权限');
  }
  const he_SQL = await he_getSqlModule();
  const he_disk = new he_SQL.Database(he_fs.readFileSync(process.env.DB_PATH));
  try {
    const [[he_hash, he_salt, he_claimed]] = he_disk.exec(
      'SELECT password_hash, salt, coupon_claimed FROM he_users WHERE username = ?', [he_new.username]
    )[0].values;
    he_assert.match(he_salt, /^[0-9a-f]{32}$/);
    he_assert.equal(he_crypto.scryptSync(he_new.password, he_salt, 64).toString('hex'), he_hash);
    he_assert.equal(he_claimed, 1);
  } finally {
    he_disk.close();
  }
});
