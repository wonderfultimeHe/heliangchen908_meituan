/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_transaction } = require('../config/he_db');
const { he_page, he_search } = require('./he_listing');
const { he_products, he_product } = require('./he_catalog');
const { he_statuses, he_orders, he_order, he_createOrder } = require('./he_orders');
const { he_hashPassword } = require('../utils/he_credentials');
const { he_publicUser } = require('./he_user');
const { he_check, he_text, he_integer, he_flag, he_choice } = require('../utils/he_validation');
const { he_prepareImage, he_uploadName, he_validateImageName } = require('../utils/he_productImage');

function he_money(he_value, he_name) {
  he_check(typeof he_value === 'number' && he_value >= 0 && Number.isSafeInteger(Math.round(he_value * 100))
    && Math.round(he_value * 100) / 100 === he_value, `${he_name} 须为非负金额，最多两位小数`);
  return he_value;
}

function he_pattern(he_value, he_regex, he_label) {
  he_check(typeof he_value === 'string' && he_regex.test(he_value), `${he_label} 格式错误`);
  return he_value;
}

const he_optionalText = (he_value, he_name) => he_text(he_value, he_name, true);
const he_nonnegative = (he_value, he_name) => he_integer(he_value, he_name, 0);
const he_rules = {
  categories: { name: he_text, icon: he_text, badge: he_optionalText,
    sort_order: (he_value) => he_integer(he_value, 'sort_order', Number.MIN_SAFE_INTEGER) },
  products: { title: he_text, shop: he_text, category_id: he_integer, image: he_validateImageName,
    price: he_money, original_price: he_money, sales: he_nonnegative, address: he_optionalText,
    description: he_optionalText, status: (he_value) => he_choice(he_value, ['active', 'inactive'], 'status'),
    rating: (he_value) => {
      he_check(Number.isFinite(he_value) && he_value >= 0 && he_value <= 5, '评分须在 0 到 5 之间');
      return he_value;
    },
    tags: (he_value) => {
      he_check(Array.isArray(he_value) && he_value.every((he_tag) => typeof he_tag === 'string'), 'tags 必须为字符串数组');
      return JSON.stringify(he_value);
    }
  },
  users: { username: (he_value) => he_pattern(he_value, /^[A-Za-z0-9_]{3,20}$/, '用户名'),
    nickname: he_text, role: (he_value) => he_choice(he_value, ['student', 'admin'], 'role'),
    coupon_claimed: he_flag,
    phone: (he_value) => he_value === null ? null : he_pattern(he_value, /^1[3-9]\d{9}$/, '手机号'),
    email: (he_value) => he_value === null ? null : he_pattern(he_value, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, '邮箱')
  },
  orders: { remark: he_optionalText, status: (he_value) => he_choice(he_value, he_statuses, 'status') }
};
const he_required = { products: ['title', 'shop', 'category_id', 'price'], categories: ['name'],
  users: ['username', 'nickname', 'password'], orders: ['user_id', 'items'] };

async function he_fields(he_entity, he_body, he_create) {
  he_check(he_body && typeof he_body === 'object' && !Array.isArray(he_body), '请提供 JSON 对象');
  if (he_create) {
    for (const he_key of he_required[he_entity]) he_check(Object.hasOwn(he_body, he_key), `缺少字段 ${he_key}`);
  }
  const he_values = {};
  for (const [he_key, he_rule] of Object.entries(he_rules[he_entity])) {
    if (Object.hasOwn(he_body, he_key)) he_values[he_key] = he_rule(he_body[he_key], he_key);
  }
  if (he_create && he_entity === 'products') {
    he_values.original_price ??= he_values.price;
    he_values.image ??= 'rice.png';
    he_values.address ??= '';
    he_values.description ??= '';
  }
  if (he_create && he_entity === 'categories') he_values.icon ??= 'rice.png';
  if (he_entity === 'users' && Object.hasOwn(he_body, 'password')) {
    he_check(typeof he_body.password === 'string' && Array.from(he_body.password).length >= 6, '密码至少需要 6 个字符');
    Object.assign(he_values, await he_hashPassword(he_body.password));
  }
  if (!he_create) he_check(Object.keys(he_values).length || (he_entity === 'products' && Object.hasOwn(he_body, 'imageData')), '请提供可编辑的字段');
  return he_values;
}

function he_present(he_entity, he_row) {
  if (he_entity === 'users') return he_publicUser(he_row);
  if (he_entity === 'products') return he_product(he_row);
  if (he_entity === 'orders') return he_order(he_row);
  return he_row;
}

async function he_adminList(he_entity, he_options) {
  if (he_entity === 'products') return he_products(he_options, true);
  if (he_entity === 'orders') return he_orders(he_options);
  const he_params = [];
  const he_users = he_entity === 'users';
  const he_columns = he_users ? ['username', 'nickname', 'phone', 'email', 'role'] : ['name', 'badge'];
  const he_where = he_search(he_options.kw, he_columns, he_params);
  const he_result = await he_page(he_options, `he_${he_entity} WHERE ${he_where}`, he_params,
    he_users ? 'id' : 'sort_order, id', he_users ? 'id, username, nickname, phone, email, role, coupon_claimed, created_at' : '*');
  he_result.list = he_result.list.map((he_row) => he_present(he_entity, he_row));
  return he_result;
}

function he_manualOrder(he_tx, he_body, he_values) {
  const he_userId = he_integer(he_body.user_id, 'user_id');
  he_check(he_tx.he_query('SELECT id FROM he_users WHERE id = ?', [he_userId]).length, '用户不存在');
  he_check(Array.isArray(he_body.items) && he_body.items.length, 'items 必须为非空数组');
  const he_rows = he_body.items.map((he_item) => {
    const he_id = he_integer(he_item?.product_id, 'product_id');
    const he_qty = he_integer(he_item.qty, 'qty');
    const [he_product] = he_tx.he_query("SELECT id AS product_id, title, price FROM he_products WHERE id = ? AND status = 'active'", [he_id]);
    he_check(he_product, '商品不存在或已下架');
    return { ...he_product, qty: he_qty };
  });
  return he_createOrder(he_tx, he_userId, he_rows, he_values.remark ?? '', he_values.status);
}

function he_previousImage(he_tx, he_entity, he_id) {
  if (he_entity !== 'products' || he_id === undefined) return;
  return he_tx.he_query('SELECT image FROM he_products WHERE id = ?', [he_id])[0]?.image;
}

function he_collectUnusedImage(he_tx, he_name) {
  if (he_uploadName.test(he_name) && !he_tx.he_query('SELECT 1 FROM he_products WHERE image = ? LIMIT 1', [he_name]).length) {
    he_tx.he_images.remove = he_name;
  }
}

// 实体名由路由固定，列名只来自上方规则；密码和图片在进入同步事务前处理。
async function he_adminSave(he_entity, he_body, he_id) {
  const he_create = he_id === undefined;
  const he_values = await he_fields(he_entity, he_body, he_create);
  const he_photo = he_entity === 'products' && Object.hasOwn(he_body, 'imageData') ? he_prepareImage(he_body.imageData) : null;
  if (he_photo) he_values.image = he_photo.name;
  const he_keys = Object.keys(he_values);
  return he_transaction((he_tx) => {
    const he_previous = he_previousImage(he_tx, he_entity, he_id);
    if (he_photo) he_tx.he_images.photo = he_photo;
    else if (he_uploadName.test(he_values.image)) he_check(he_values.image === he_previous, '请重新上传商品图片');
    if (he_create && he_entity === 'orders') return he_manualOrder(he_tx, he_body, he_values);
    const he_table = 'he_' + he_entity;
    if (he_create) {
      const he_slots = he_keys.map(() => '?').join(', ');
      he_tx.he_execute(`INSERT INTO ${he_table} (${he_keys.join(', ')}) VALUES (${he_slots})`, Object.values(he_values));
      he_id = he_tx.he_query('SELECT last_insert_rowid() AS id')[0].id;
    } else {
      const he_set = he_keys.map((he_key) => he_key + ' = ?').join(', ');
      he_check(he_tx.he_execute(`UPDATE ${he_table} SET ${he_set} WHERE id = ?`, [...Object.values(he_values), he_id]),
        '记录不存在', 404);
    }
    if (he_values.image && he_previous !== he_values.image) he_collectUnusedImage(he_tx, he_previous);
    return he_present(he_entity, he_tx.he_query(`SELECT * FROM ${he_table} WHERE id = ?`, [he_id])[0]);
  });
}

function he_adminDelete(he_entity, he_id, he_actorId) {
  return he_transaction((he_tx) => {
    he_check(he_entity !== 'users' || he_id !== he_actorId, '管理员不能删除自己');
    if (he_entity === 'categories') {
      he_check(!he_tx.he_query('SELECT 1 FROM he_products WHERE category_id = ? LIMIT 1', [he_id]).length,
        '该分类下仍有关联商品，请先调整商品分类');
    }
    const he_previous = he_previousImage(he_tx, he_entity, he_id);
    he_check(he_tx.he_execute(`DELETE FROM he_${he_entity} WHERE id = ?`, [he_id]), '记录不存在', 404);
    he_collectUnusedImage(he_tx, he_previous);
    return { id: he_id };
  });
}

module.exports = { he_adminList, he_adminSave, he_adminDelete };
