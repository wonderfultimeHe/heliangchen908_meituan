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

he_test('校园业务 HTTP 验收', async (he_t) => {
  const he_dir = he_fs.mkdtempSync(he_path.join(he_os.tmpdir(), 'he_api_'));
  process.env.DB_PATH = he_path.join(he_dir, 'he_verify.sqlite');
  process.env.JWT_SECRET = he_crypto.randomBytes(32).toString('hex');
  he_t.after(() => he_fs.rmSync(he_dir, { recursive: true, force: true }));
  const he_app = require('./app');
  const { he_initializeDatabase, he_query, he_execute, he_getSqlModule } = require('./config/he_db');
  await he_initializeDatabase();
  const he_server = he_app.listen(0, '127.0.0.1');
  await he_once(he_server, 'listening');
  he_t.after(() => new Promise((he_done) => he_server.close(he_done)));
  const he_base = `http://127.0.0.1:${he_server.address().port}/api`;

  async function he_http(he_method, he_pathname, he_token, he_body, he_expected = 200) {
    const he_headers = { 'Content-Type': 'application/json' };
    if (he_token) he_headers.Authorization = 'Bearer ' + he_token;
    const he_res = await fetch(he_base + he_pathname, { method: he_method, headers: he_headers,
      body: JSON.stringify(he_body), signal: AbortSignal.timeout(5000) });
    const he_json = await he_res.json();
    he_assert.equal(he_res.status, he_expected, `${he_method} ${he_pathname}: ${he_json.msg}`);
    he_assert.equal(he_json.code, he_expected < 400 ? 0 : he_expected);
    if (he_expected >= 400) he_assert.equal(he_json.data, null);
    return he_json.data;
  }

  async function he_login(he_username, he_password) {
    const he_captcha = await he_http('GET', '/user/captcha');
    return (await he_http('POST', '/user/login', null, { username: he_username, password: he_password,
      captchaId: he_captcha.captchaId, captchaCode: he_captcha.codeText })).token;
  }

  const he_admin = await he_login('he_admin', 'CampusAdmin-908');
  const he_student = await he_login('he_student01', 'CampusStudent-908');
  const he_get = (he_url) => he_http('GET', he_url);
  const he_manage = (he_method, he_resource, he_body, he_expected) =>
    he_http(he_method, '/admin/' + he_resource, he_admin, he_body, he_expected);
  const he_list = async (he_resource, he_kw, he_id) => {
    const he_result = await he_manage('GET', he_resource + '?size=1&kw=' + encodeURIComponent(he_kw));
    he_assert.equal(he_result.total, 1);
    he_assert.equal(he_result.list[0].id, he_id);
    he_assert.deepEqual((await he_manage('GET', he_resource + '?page=2&size=1&kw=' + encodeURIComponent(he_kw))).list, []);
    const he_page = await he_manage('GET', he_resource + '?page=2&size=1');
    he_assert.equal(he_page.page, 2);
    he_assert.equal(he_page.size, 1);
    he_assert.equal(he_page.list.length, 1);
    return he_result.list[0];
  };

  await he_t.test('公开分类、分页、关键词、排序、详情和评价均值', async () => {
    const he_categories = await he_get('/categories');
    he_assert.deepEqual(he_categories, he_categories.toSorted((he_a, he_b) => he_a.sort_order - he_b.sort_order || he_a.id - he_b.id));
    const he_all = await he_get('/products?size=100');
    he_assert.equal(he_all.total, he_all.list.length);
    he_assert.equal((await he_get('/products?page=2&size=1')).list[0].id, he_all.list[1].id);
    for (const [he_sort, he_field, he_sign] of [['price_asc', 'price', 1], ['price_desc', 'price', -1],
      ['rating', 'rating', -1], ['sales', 'sales', -1]]) {
      const { list: he_rows } = await he_get('/products?size=100&sort=' + he_sort);
      he_assert.deepEqual(he_rows, he_rows.toSorted((he_a, he_b) => he_sign * (he_a[he_field] - he_b[he_field]) || he_a.id - he_b.id));
    }
    for (const he_kw of ['锅包肉', '园区家常饭堂', '酸甜', '东北大米饭']) {
      const he_qs = '?category_id=1&size=1&kw=' + encodeURIComponent(he_kw);
      const he_found = await he_get('/products/search' + he_qs);
      he_assert.equal(he_found.list[0].id, 1);
      he_assert.deepEqual(he_found, await he_get('/products' + he_qs));
    }
    await he_http('GET', '/products?page=0', null, undefined, 400);
    const he_detail = await he_get('/products/detail?id=3');
    he_assert.deepEqual(he_detail, await he_get('/products/3'));
    he_assert.ok(he_detail.address && he_detail.description && he_detail.category_name && Array.isArray(he_detail.tags));
    he_assert.ok(he_detail.recommendations.length === 4 && he_detail.recommendations.every((he_p) => he_p.id !== 3));
    await he_http('POST', '/products/3/comments', null, {}, 401);
    for (const he_body of [{ rating: 6, content: '测试' }, { rating: 2, content: ' ' }]) {
      await he_http('POST', '/products/3/comments', he_student, he_body, 400);
    }
    const he_new = await he_http('POST', '/products/3/comments', he_student, { rating: 2, content: '课后取餐评价' }, 201);
    const he_after = await he_get('/products/3');
    he_assert.ok(he_after.comments.some((he_c) => he_c.id === he_new.id && he_c.nickname === '早八拿铁'));
    he_assert.equal(he_after.rating, he_after.comments.reduce((he_sum, he_c) => he_sum + he_c.rating, 0) / he_after.comments.length);
  });

  await he_t.test('整个后台命名空间的 401 / 403', async () => {
    for (const he_entity of ['products', 'users', 'orders', 'categories', 'stat/overview']) {
      for (const [he_token, he_code] of [[null, 401], [he_student, 403]]) {
        await he_http('GET', '/admin/' + he_entity, he_token, undefined, he_code);
        await he_http('DELETE', '/admin/' + he_entity + '/1', he_token, undefined, he_code);
      }
    }
  });

  const he_category = await he_manage('POST', 'categories', { name: '验收分类', icon: 'rice.png' }, 201);
  const he_product = await he_manage('POST', 'products', { title: '验收商品', shop: '验收店',
    category_id: he_category.id, price: 0.29, original_price: 1, tags: ['校内'] }, 201);
  const he_user = await he_manage('POST', 'users', { username: 'he_verify_user', nickname: '验收学生', password: 'Verify908' }, 201);
  const he_oldToken = await he_login(he_user.username, 'Verify908');
  let he_buyer;
  let he_manual;
  let he_receipt;

  await he_t.test('四实体新增、编辑、关键词搜索、分页和关联约束', async () => {
    await he_manage('PUT', 'categories/' + he_category.id, { name: '验收分类二' });
    await he_list('categories', '验收分类二', he_category.id);
    await he_manage('DELETE', 'categories/' + he_category.id, undefined, 400);
    await he_manage('PUT', 'products/' + he_product.id, { status: 'inactive' });
    he_assert.equal((await he_get('/products?kw=' + encodeURIComponent('验收商品'))).total, 0);
    await he_http('GET', '/products/' + he_product.id, null, undefined, 404);
    await he_http('POST', '/cart', he_student, { product_id: he_product.id, qty: 1 }, 404);
    await he_list('products', '验收商品', he_product.id);
    await he_manage('PUT', 'products/' + he_product.id, { status: 'active', sales: 9 });
    const he_changed = await he_manage('PUT', 'users/' + he_user.id, { password: 'Updated908', nickname: '验收同学' });
    for (const he_public of [he_user, he_changed, await he_list('users', '验收同学', he_user.id)]) {
      he_assert.ok(!('password_hash' in he_public) && !('salt' in he_public));
    }
    await he_http('GET', '/user/profile', he_oldToken, undefined, 401);
    he_buyer = await he_login(he_user.username, 'Updated908');
    await he_manage('DELETE', 'users/1', undefined, 400);
    he_manual = await he_manage('POST', 'orders', { user_id: he_user.id,
      items: [{ product_id: he_product.id, qty: 2 }], status: 'pending' }, 201);
    he_assert.equal(he_manual.total_cents, 58);
    const he_paid = await he_manage('PUT', 'orders/' + he_manual.id, { status: 'paid', remark: '验收补单' });
    he_assert.equal(he_paid.status, 'paid');
    await he_list('orders', '验收补单', he_manual.id);
  });

  await he_t.test('购物车隔离、指定结算、失败回滚、并发下单与分币精度', async () => {
    const he_cart = (he_method, he_suffix, he_body, he_status) =>
      he_http(he_method, '/cart' + he_suffix, he_buyer, he_body, he_status);
    const he_place = (he_body, he_status) => he_http('POST', '/orders', he_buyer, he_body, he_status);
    for (const he_qty of [0, 0.5, -1]) await he_cart('POST', '', { product_id: he_product.id, qty: he_qty }, 400);
    const he_first = await he_cart('POST', '', { product_id: he_product.id, qty: 1 }, 201);
    const he_added = await he_cart('POST', '', { product_id: he_product.id, qty: 2 }, 201);
    he_assert.equal(he_first.id, he_added.id);
    he_assert.equal(he_added.qty, 3);
    const he_spare = await he_cart('POST', '', { product_id: 2 }, 201);
    const he_extra = await he_cart('POST', '', { product_id: 1 }, 201);
    await he_cart('DELETE', '/' + he_extra.id);
    await he_cart('PUT', '/select-all', { selected: false });
    he_assert.equal((await he_cart('GET', '')).selected_total_cents, 0);
    await he_cart('PUT', '/' + he_added.id, { qty: 4, selected: 1 });
    he_assert.equal((await he_cart('GET', '')).selected_total_cents, 116);
    const he_foreign = (await he_http('GET', '/cart', he_student)).list[0];
    await he_cart('PUT', '/' + he_foreign.id, { qty: 3 }, 404);
    await he_cart('DELETE', '/' + he_foreign.id, undefined, 404);
    await he_place({ cartIds: [he_added.id, he_foreign.id] }, 400);
    await he_manage('PUT', 'products/' + he_product.id, { status: 'inactive' });
    await he_place({}, 400);
    await he_manage('PUT', 'products/' + he_product.id, { status: 'active' });
    // 临时库内阻止清除购物车，此时订单 INSERT 已经执行，事务必须撤销。
    await he_execute('CREATE TRIGGER he_hold_cart BEFORE DELETE ON he_cart BEGIN SELECT RAISE(IGNORE); END');
    const he_before = he_fs.readFileSync(process.env.DB_PATH);
    await he_place({}, 409);
    he_assert.deepEqual(he_fs.readFileSync(process.env.DB_PATH), he_before);
    he_assert.equal((await he_http('GET', '/orders', he_buyer)).total, 1);
    await he_execute('DROP TRIGGER he_hold_cart');

    const he_results = await Promise.all([1, 2].map(async () => {
      const he_response = await fetch(he_base + '/orders', { method: 'POST',
        headers: { Authorization: 'Bearer ' + he_buyer, 'Content-Type': 'application/json' }, body: '{}' });
      return { status: he_response.status, json: await he_response.json() };
    }));
    he_assert.deepEqual(he_results.map((he_r) => he_r.status).sort(), [201, 400]);
    he_receipt = he_results.find((he_r) => he_r.status === 201).json.data;
    he_assert.equal(he_receipt.total_cents, 116);
    he_assert.equal(he_receipt.items[0].unit_cents, 29);
    he_assert.deepEqual((await he_cart('GET', '')).list.map((he_r) => he_r.id), [he_spare.id]);
    const he_selectedById = await he_place({ cartIds: [he_spare.id] }, 201);
    const he_page = await he_http('GET', '/orders?size=1', he_buyer);
    he_assert.equal(he_page.list[0].id, he_selectedById.id);
    he_assert.equal(he_page.total, 3);
    he_assert.ok((await he_http('GET', '/orders?size=100', he_student)).list.every((he_o) => he_o.user_id === 2));
    const he_SQL = await he_getSqlModule();
    const he_disk = new he_SQL.Database(he_fs.readFileSync(process.env.DB_PATH));
    try {
      he_assert.equal(he_disk.exec('SELECT total_cents FROM he_orders WHERE id=?', [he_receipt.id])[0].values[0][0], 116);
      he_assert.deepEqual(he_disk.exec('SELECT id FROM he_cart WHERE user_id=?', [he_user.id]), []);
    } finally { he_disk.close(); }
  });

  await he_t.test('直接购买保留同款购物车、金额变化回滚、下架商品不计入合计', async () => {
    const he_item = await he_http('POST', '/cart', he_buyer, { product_id: he_product.id, qty: 3 }, 201);
    const he_cart = await he_http('GET', '/cart', he_buyer);
    he_assert.equal(he_cart.selected_total_cents, 87);
    he_assert.equal(he_cart.list[0].original_price, he_product.original_price);
    he_assert.equal(he_cart.list[0].address, he_product.address);
    const he_direct = { product_id: he_product.id, qty: 2, expected_total_cents: 58 };
    const he_place = (he_payload, he_status) => he_http('POST', '/orders', he_buyer, he_payload, he_status);
    const he_before = (await he_http('GET', '/orders', he_buyer)).total;
    await he_place({ ...he_direct, cartIds: [he_item.id] }, 400);
    await he_place({ ...he_direct, qty: 0 }, 400);
    await he_place({ qty: 1 }, 400);
    await he_place({ ...he_direct, expected_total_cents: 1 }, 409);
    await he_place({ cartIds: [he_item.id], expected_total_cents: 58 }, 409);
    he_assert.deepEqual(await he_http('GET', '/cart', he_buyer), he_cart);
    await he_manage('PUT', 'products/' + he_product.id, { status: 'inactive' });
    he_assert.equal((await he_http('GET', '/cart', he_buyer)).selected_total_cents, 0);
    await he_place(he_direct, 404);
    await he_manage('PUT', 'products/' + he_product.id, { status: 'active' });
    const he_buy = await he_place({ ...he_direct, price: 0, status: 'paid' }, 201);
    he_assert.equal(he_buy.total_cents, 58);
    he_assert.equal(he_buy.status, 'pending');
    he_assert.equal(he_buy.items[0].qty, 2);
    he_assert.equal((await he_http('GET', '/orders', he_buyer)).total, he_before + 1);
    he_assert.deepEqual(await he_http('GET', '/cart', he_buyer), he_cart);
    await he_http('DELETE', '/cart/' + he_item.id, he_buyer);
  });

  await he_t.test('仪表盘每项与真实明细独立核对', async () => {
    const he_stats = await he_manage('GET', 'stat/overview');
    const [he_products, he_categories, he_users, he_orders, he_comments] = await Promise.all(
      ['products', 'categories', 'users', 'orders', 'comments'].map((he_table) => he_query('SELECT * FROM he_' + he_table))
    );
    const he_revenue = (he_rows) => he_rows.reduce((he_sum, he_o) =>
      he_sum + (['paid', 'completed'].includes(he_o.status) ? he_o.total_cents : 0), 0);
    he_assert.deepEqual(he_stats.summary, { productCount: he_products.length, categoryCount: he_categories.length,
      activeProductCount: he_products.filter((he_p) => he_p.status === 'active').length, orderCount: he_orders.length,
      totalRevenueCents: he_revenue(he_orders), commentCount: he_comments.length, userCount: he_users.length });
    he_assert.equal(he_stats.categoryStats.length, he_categories.length);
    for (const he_c of he_stats.categoryStats) {
      const he_rows = he_products.filter((he_p) => he_p.category_id === he_c.id);
      he_assert.equal(he_c.name, he_categories.find((he_row) => he_row.id === he_c.id).name);
      he_assert.equal(he_c.productCount, he_rows.length);
      he_assert.equal(he_c.totalSales, he_rows.reduce((he_sum, he_p) => he_sum + he_p.sales, 0));
    }
    const he_end = he_orders.map((he_o) => he_o.created_at.slice(0, 10)).sort().at(-1);
    he_assert.equal(he_stats.dailyOrderTrend.length, 7);
    for (const [he_i, he_day] of he_stats.dailyOrderTrend.entries()) {
      const he_date = new Date(Date.parse(he_end) + (he_i - 6) * 86400000).toISOString().slice(0, 10);
      const he_rows = he_orders.filter((he_o) => he_o.created_at.startsWith(he_date));
      he_assert.deepEqual(he_day, { date: he_date, orderCount: he_rows.length, revenueCents: he_revenue(he_rows) });
    }
    he_assert.deepEqual(he_stats.orderStatusStats, ['cancelled','completed','paid','pending'].map((he_status) =>
      ({ status: he_status, count: he_orders.filter((he_o) => he_o.status === he_status).length })));
    he_assert.deepEqual(he_stats.ratingStats, [1,2,3,4,5].map((he_stars) =>
      ({ stars: he_stars, count: he_comments.filter((he_c) => he_c.rating === he_stars).length })));
  });

  await he_t.test('四实体删除、订单快照和已删除账号隔离', async () => {
    await he_manage('DELETE', 'users/' + he_user.id, undefined, 400);
    await he_manage('DELETE', 'products/' + he_product.id);
    await he_manage('DELETE', 'categories/' + he_category.id);
    const he_page = await he_http('GET', '/orders', he_buyer);
    he_assert.equal(he_page.list.find((he_o) => he_o.id === he_manual.id).items[0].title, '验收商品');
    for (const he_order of he_page.list) await he_manage('DELETE', 'orders/' + he_order.id);
    await he_manage('DELETE', 'users/' + he_user.id);
    const he_again = await he_manage('POST', 'users', { username: he_user.username, nickname: '新身份', password: 'Another908' }, 201);
    await he_http('GET', '/orders', he_buyer, undefined, 401);
    await he_manage('DELETE', 'users/' + he_again.id);
    he_assert.deepEqual(await he_query('PRAGMA foreign_key_check'), []);
  });
});
