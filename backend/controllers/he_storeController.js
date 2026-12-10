/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_catalog = require('../models/he_catalog');
const he_orders = require('../models/he_orders');
const { he_integer } = require('../utils/he_validation');
const { he_sendSuccess } = require('../utils/he_response');

function he_action(he_work, he_status = 200) {
  return async (he_req, he_res) => he_sendSuccess(he_res, await he_work(he_req), 'ok', he_status);
}

function he_id(he_req) {
  return he_integer(he_req.params.id ?? he_req.query.id, 'id');
}

module.exports = {
  he_categories: he_action(() => he_catalog.he_categories()),
  he_products: he_action((he_req) => he_catalog.he_products(he_req.query)),
  he_detail: he_action((he_req) => he_catalog.he_detail(he_id(he_req))),
  he_comment: he_action((he_req) => he_catalog.he_comment(he_id(he_req), he_req.he_user, he_req.body ?? {}), 201),
  he_cart: he_action((he_req) => he_orders.he_cart(he_req.he_user.id)),
  he_addCart: he_action((he_req) => he_orders.he_addCart(he_req.he_user.id, he_req.body ?? {}), 201),
  he_updateCart: he_action((he_req) => he_orders.he_updateCart(he_req.he_user.id, he_id(he_req), he_req.body ?? {})),
  he_selectCart: he_action((he_req) => he_orders.he_selectCart(he_req.he_user.id, he_req.body?.selected)),
  he_deleteCart: he_action((he_req) => he_orders.he_deleteCart(he_req.he_user.id, he_id(he_req))),
  he_orders: he_action((he_req) => he_orders.he_orders(he_req.query, he_req.he_user.id)),
  he_checkout: he_action((he_req) => he_orders.he_checkout(he_req.he_user.id, he_req.body ?? {}), 201)
};
