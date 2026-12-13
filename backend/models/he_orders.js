/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-13 | 大模型：GPT-6
 */
const { randomUUID: he_randomUUID } = require('node:crypto');
const { he_query, he_transaction } = require('../config/he_db');
const { he_check, he_integer, he_flag, he_text } = require('../utils/he_validation');
const { he_page, he_search } = require('./he_listing');

const he_cartColumns = 'c.*, p.title, p.shop, p.image, p.price, p.status';
const he_cartFrom = 'FROM he_cart c JOIN he_products p ON p.id = c.product_id WHERE c.user_id = ?';
const he_cartSelect = `SELECT ${he_cartColumns} ${he_cartFrom}`;
const he_statuses = ['pending', 'paid', 'completed', 'cancelled'];

function he_snapshot(he_row) {
  return { product_id: he_row.product_id, title: he_row.title, qty: he_row.qty, unit_cents: Math.round(he_row.price * 100) };
}

function he_totalCents(he_items) {
  const he_total = he_items.reduce((he_sum, he_item) => he_sum + he_item.unit_cents * he_item.qty, 0);
  he_check(Number.isSafeInteger(he_total), '金额超出可结算范围');
  return he_total;
}

function he_order(he_row) {
  const { items_json: he_json, ...he_orderData } = he_row;
  return { ...he_orderData, items: JSON.parse(he_json) };
}

function he_createOrder(he_tx, he_userId, he_products, he_remark, he_status = 'pending') {
  const he_items = he_products.map(he_snapshot);
  const he_total = he_totalCents(he_items);
  he_tx.he_execute(`INSERT INTO he_orders(order_no,user_id,items_json,total_cents,status,remark)
    VALUES (?,?,?,?,?,?)`, ['HE' + he_randomUUID(), he_userId, JSON.stringify(he_items), he_total, he_status, he_remark]);
  return he_order(he_tx.he_query('SELECT * FROM he_orders WHERE id = last_insert_rowid()')[0]);
}

async function he_cart(he_userId) {
  const he_rows = await he_query(`SELECT ${he_cartColumns}, p.original_price, p.address
    ${he_cartFrom} ORDER BY c.id DESC`, [he_userId]);
  const he_items = he_rows.filter((he_row) => he_row.selected && he_row.status === 'active').map(he_snapshot);
  return { list: he_rows, selected_total_cents: he_totalCents(he_items) };
}

function he_addCart(he_userId, he_body) {
  const he_productId = he_integer(he_body.product_id, 'product_id');
  const he_qty = he_integer(he_body.qty ?? 1, 'qty');
  return he_transaction((he_tx) => {
    const [he_product] = he_tx.he_query("SELECT price FROM he_products WHERE id = ? AND status = 'active'", [he_productId]);
    he_check(he_product, '商品不存在或已下架', 404);
    const [he_existing] = he_tx.he_query('SELECT qty FROM he_cart WHERE user_id = ? AND product_id = ?', [he_userId, he_productId]);
    const he_newQty = he_qty + (he_existing?.qty ?? 0);
    he_check(Number.isSafeInteger(he_newQty), '数量超出范围');
    he_totalCents([he_snapshot({ ...he_product, qty: he_newQty })]);
    he_tx.he_execute(`INSERT INTO he_cart(user_id,product_id,qty) VALUES(?,?,?)
      ON CONFLICT(user_id,product_id) DO UPDATE SET qty = excluded.qty`, [he_userId, he_productId, he_newQty]);
    return he_tx.he_query(he_cartSelect + ' AND c.product_id = ?', [he_userId, he_productId])[0];
  });
}

function he_updateCart(he_userId, he_id, he_body) {
  he_check(he_body.qty !== undefined || he_body.selected !== undefined, '请提供 qty 或 selected');
  return he_transaction((he_tx) => {
    const [he_row] = he_tx.he_query(he_cartSelect + ' AND c.id = ?', [he_userId, he_id]);
    he_check(he_row, '购物车记录不存在', 404);
    const he_qty = he_body.qty === undefined ? he_row.qty : he_integer(he_body.qty, 'qty');
    const he_selected = he_body.selected === undefined ? he_row.selected : he_flag(he_body.selected, 'selected');
    he_totalCents([he_snapshot({ ...he_row, qty: he_qty })]);
    he_tx.he_execute('UPDATE he_cart SET qty = ?, selected = ? WHERE user_id = ? AND id = ?',
      [he_qty, he_selected, he_userId, he_id]);
    return { ...he_row, qty: he_qty, selected: he_selected };
  });
}

function he_selectCart(he_userId, he_selected) {
  const he_value = he_flag(he_selected, 'selected');
  return he_transaction((he_tx) => ({
    updated: he_tx.he_execute('UPDATE he_cart SET selected = ? WHERE user_id = ?', [he_value, he_userId])
  }));
}

function he_deleteCart(he_userId, he_id) {
  return he_transaction((he_tx) => {
    he_check(he_tx.he_execute('DELETE FROM he_cart WHERE user_id = ? AND id = ?', [he_userId, he_id]),
      '购物车记录不存在', 404);
    return { id: he_id };
  });
}

function he_checkout(he_userId, he_body) {
  const he_direct = he_body.product_id !== undefined || he_body.qty !== undefined;
  he_check(!he_direct || he_body.cartIds === undefined, '直接购买不能同时提交购物车记录');
  let he_ids;
  if (he_body.cartIds !== undefined) {
    he_check(Array.isArray(he_body.cartIds) && he_body.cartIds.length, 'cartIds 必须是非空数组');
    he_ids = he_body.cartIds.map((he_id) => he_integer(he_id, 'cartIds'));
    he_check(new Set(he_ids).size === he_ids.length, 'cartIds 包含重复记录');
  }
  const he_remark = he_text(he_body.remark ?? '', 'remark', true);
  const he_expected = he_body.expected_total_cents === undefined
    ? null : he_integer(he_body.expected_total_cents, 'expected_total_cents', 0);
  return he_transaction((he_tx) => {
    let he_rows;
    if (he_direct) {
      const he_id = he_integer(he_body.product_id, 'product_id');
      const he_qty = he_integer(he_body.qty, 'qty');
      he_rows = he_tx.he_query(`SELECT id AS product_id, title, price, ? AS qty
        FROM he_products WHERE id = ? AND status = 'active'`, [he_qty, he_id]);
      he_check(he_rows.length, '商品不存在或已下架', 404);
    } else {
      const he_filter = he_ids ? 'c.id IN (SELECT value FROM json_each(?))' : 'c.selected = 1';
      const he_params = he_ids ? [he_userId, JSON.stringify(he_ids)] : [he_userId];
      he_rows = he_tx.he_query(he_cartSelect + ' AND ' + he_filter + ' ORDER BY c.id', he_params);
      he_check(he_rows.length && (!he_ids || he_rows.length === he_ids.length), '没有可结算的购物车项或记录不属于当前用户');
      he_check(he_rows.every((he_row) => he_row.status === 'active'), '购物车含已下架商品');
    }
    const he_result = he_createOrder(he_tx, he_userId, he_rows, he_remark);
    he_check(he_expected === null || he_result.total_cents === he_expected, '金额已变化，请刷新后重新确认', 409);
    if (he_direct) return he_result;
    const he_removed = he_tx.he_execute('DELETE FROM he_cart WHERE user_id = ? AND id IN (SELECT value FROM json_each(?))',
      [he_userId, JSON.stringify(he_rows.map((he_row) => he_row.id))]);
    he_check(he_removed === he_rows.length, '购物车状态已变化，请重试', 409);
    return he_result;
  });
}

async function he_orders(he_options, he_userId) {
  const he_params = [];
  const he_where = he_userId === undefined
    ? he_search(he_options.kw, ['o.order_no', 'o.remark', 'o.status', 'u.username', 'o.items_json'], he_params)
    : 'o.user_id = ?';
  if (he_userId !== undefined) he_params.push(he_userId);
  const he_result = await he_page(he_options, 'he_orders o JOIN he_users u ON u.id = o.user_id WHERE ' + he_where,
    he_params, 'o.created_at DESC, o.id DESC', 'o.*, u.username');
  he_result.list = he_result.list.map(he_order);
  return he_result;
}

module.exports = { he_statuses, he_cart, he_addCart, he_updateCart, he_selectCart, he_deleteCart,
  he_checkout, he_orders, he_order, he_createOrder };
