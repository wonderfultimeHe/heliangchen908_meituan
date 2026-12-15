/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
process.env.HE_STORAGE_TEST_LOCAL = '1';
const he_assert = require('node:assert/strict');
const he_fs = require('node:fs');
const he_os = require('node:os');
const he_path = require('node:path');
const he_crypto = require('node:crypto');
const { once: he_once } = require('node:events');
const { test: he_test } = require('node:test');

he_test('后台静态资源、权限与运营闭环', async (he_context) => {
  const he_dir = he_fs.mkdtempSync(he_path.join(he_os.tmpdir(), 'he_admin_'));
  process.env.DB_PATH = he_path.join(he_dir, 'he_verify.sqlite');
  process.env.JWT_SECRET = he_crypto.randomBytes(32).toString('hex');
  const he_app = require('./app');
  const { he_initializeDatabase } = require('./config/he_db');
  he_context.after(() => he_fs.rmSync(he_dir, { recursive: true, force: true }));
  await he_initializeDatabase();
  const he_server = he_app.listen(0, '127.0.0.1');
  await he_once(he_server, 'listening');
  he_context.after(() => new Promise((he_done) => he_server.close(he_done)));
  const he_base = `http://127.0.0.1:${he_server.address().port}`;

  for (const he_file of ['/admin.html', '/js/he_admin.js', '/js/echarts.min.js']) {
    const he_response = await fetch(he_base + he_file, { signal: AbortSignal.timeout(5000) });
    he_assert.equal(he_response.status, 200, he_file);
    he_assert.ok((await he_response.text()).length > 0, he_file);
  }

  async function he_api(he_url, he_status = 200, he_token, he_method = 'GET', he_body) {
    const he_headers = { 'Content-Type': 'application/json' };
    if (he_token) he_headers.Authorization = 'Bearer ' + he_token;
    const he_response = await fetch(he_base + '/api' + he_url, { method: he_method,
      headers: he_headers, body: JSON.stringify(he_body), signal: AbortSignal.timeout(5000) });
    const he_result = await he_response.json();
    he_assert.equal(he_response.status, he_status, he_result.msg);
    he_assert.equal(he_result.code, he_status < 400 ? 0 : he_status);
    return he_result.data;
  }

  async function he_login(he_username, he_password) {
    const { captchaId: he_id, codeText: he_code } = await he_api('/user/captcha');
    return (await he_api('/user/login', 200, null, 'POST', { username: he_username, password: he_password,
      captchaId: he_id, captchaCode: he_code })).token;
  }

  await he_api('/admin/products', 401);
  const he_student = await he_login('he_student01', 'CampusStudent-908');
  await he_api('/admin/stat/overview', 403, he_student);
  const he_admin = await he_login('he_admin', 'CampusAdmin-908');
  const he_stats = () => he_api('/admin/stat/overview', 200, he_admin);
  const he_put = (he_url, he_body) => he_api(he_url, 200, he_admin, 'PUT', he_body);
  const he_initial = await he_stats();
  await he_put('/admin/products/2', { shop: '验收茶铺', price: 10.29, original_price: 15 });
  const he_product = await he_api('/products/2');
  he_assert.deepEqual([he_product.shop, he_product.price, he_product.original_price], ['验收茶铺', 10.29, 15]);
  await he_put('/admin/products/2', { status: 'inactive' });
  await he_api('/products/2', 404);
  he_assert.equal((await he_stats()).summary.activeProductCount, he_initial.summary.activeProductCount - 1);
  await he_put('/admin/products/2', { status: 'active' });
  he_assert.equal((await he_stats()).summary.activeProductCount, he_initial.summary.activeProductCount);
  const he_cart = await he_api('/cart', 201, he_student, 'POST', { product_id: 2, qty: 2 });
  const he_order = await he_api('/orders', 201, he_student, 'POST', { cartIds: [he_cart.id] });
  he_assert.equal(he_order.total_cents, 2058);
  const he_found = await he_api('/admin/orders?kw=' + encodeURIComponent(he_order.order_no), 200, he_admin);
  he_assert.equal(he_found.list[0].id, he_order.id);
  const he_beforePaid = await he_stats();
  he_assert.equal(he_beforePaid.summary.orderCount, he_initial.summary.orderCount + 1);
  he_assert.equal(he_beforePaid.summary.totalRevenueCents, he_initial.summary.totalRevenueCents);
  await he_put('/admin/orders/' + he_order.id, { status: 'paid', remark: '已核对付款' });
  const he_paid = await he_stats();
  he_assert.equal(he_paid.summary.totalRevenueCents, he_initial.summary.totalRevenueCents + 2058);
  const he_count = (he_overview, he_status) => he_overview.orderStatusStats.find((he_row) => he_row.status === he_status).count;
  he_assert.equal(he_count(he_paid, 'paid'), he_count(he_beforePaid, 'paid') + 1);
  he_assert.equal(he_count(he_paid, 'pending'), he_count(he_beforePaid, 'pending') - 1);
  const he_entry = (he_overview) => he_overview.dailyOrderTrend.find((he_day) => he_day.date === he_order.created_at.slice(0, 10));
  he_assert.equal(he_entry(he_paid).revenueCents, he_entry(he_beforePaid).revenueCents + 2058);
  await he_put('/admin/orders/' + he_order.id, { status: 'cancelled' });
  he_assert.equal((await he_stats()).summary.totalRevenueCents, he_initial.summary.totalRevenueCents);
});
