/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_query, he_transaction } = require('../config/he_db');
const { he_page, he_search } = require('./he_listing');
const { he_integer, he_text, he_check, he_choice } = require('../utils/he_validation');

const he_productFrom = 'he_products p JOIN he_categories c ON c.id = p.category_id';
const he_productColumns = 'p.*, c.name AS category_name';
const he_sorts = { default: 'p.id', sales: 'p.sales DESC, p.id', price_asc: 'p.price, p.id',
  price_desc: 'p.price DESC, p.id', rating: 'p.rating DESC, p.id' };

function he_product(he_row) {
  return { ...he_row, tags: JSON.parse(he_row.tags) };
}

function he_categories() {
  return he_query(`SELECT c.*, count(p.id) AS product_count FROM he_categories c
    LEFT JOIN he_products p ON p.category_id = c.id AND p.status = 'active'
    GROUP BY c.id ORDER BY c.sort_order, c.id`);
}

async function he_products(he_options, he_admin = false) {
  const he_params = [];
  const he_filters = [he_search(he_options.kw, ['p.title', 'p.shop', 'p.tags', 'p.description'], he_params)];
  if (!he_admin) he_filters.push("p.status = 'active'");
  if (he_options.category_id !== undefined && he_options.category_id !== '') {
    he_filters.push('p.category_id = ?');
    he_params.push(he_integer(he_options.category_id, 'category_id'));
  }
  const he_sort = he_choice(he_options.sort || 'default', Object.keys(he_sorts), 'sort');
  const he_result = await he_page(he_options, he_productFrom + ' WHERE ' + he_filters.join(' AND '),
    he_params, he_sorts[he_sort], he_productColumns);
  he_result.list = he_result.list.map(he_product);
  return he_result;
}

async function he_detail(he_id) {
  const [he_row] = await he_query(`SELECT ${he_productColumns} FROM ${he_productFrom}
    WHERE p.id = ? AND p.status = 'active'`, [he_id]);
  he_check(he_row, '商品不存在或已下架', 404);
  const [he_comments, he_related] = await Promise.all([
    he_query(`SELECT m.*, u.nickname FROM he_comments m JOIN he_users u ON u.id = m.user_id
      WHERE m.product_id = ? ORDER BY m.created_at DESC, m.id DESC`, [he_id]),
    he_query(`SELECT ${he_productColumns} FROM ${he_productFrom} WHERE p.id <> ? AND p.status = 'active'
      ORDER BY (p.category_id = ?) DESC, p.rating DESC, p.id LIMIT 4`, [he_id, he_row.category_id])
  ]);
  return { ...he_product(he_row), comments: he_comments, recommendations: he_related.map(he_product) };
}

function he_comment(he_id, he_user, he_body) {
  const he_rating = he_integer(he_body.rating, 'rating');
  he_check(he_rating <= 5, '评分须为 1 至 5 星');
  const he_content = he_text(he_body.content, 'content');
  return he_transaction((he_tx) => {
    he_check(he_tx.he_query("SELECT id FROM he_products WHERE id = ? AND status = 'active'", [he_id]).length,
      '商品不存在或已下架', 404);
    he_tx.he_execute('INSERT INTO he_comments(product_id,user_id,rating,content) VALUES(?,?,?,?)',
      [he_id, he_user.id, he_rating, he_content]);
    const [he_row] = he_tx.he_query('SELECT * FROM he_comments WHERE id = last_insert_rowid()');
    he_tx.he_execute('UPDATE he_products SET rating = (SELECT avg(rating) FROM he_comments WHERE product_id = ?) WHERE id = ?',
      [he_id, he_id]);
    return { ...he_row, nickname: he_user.nickname };
  });
}

module.exports = { he_categories, he_products, he_product, he_detail, he_comment };
