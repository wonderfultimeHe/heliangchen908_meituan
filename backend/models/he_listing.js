/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_query } = require('../config/he_db');
const { he_check, he_integer, he_text } = require('../utils/he_validation');

// SQL 片段由模型传入，用户输入一律通过占位参数绑定。
async function he_page(he_options, he_from, he_params, he_order, he_columns = '*') {
  const he_pageNumber = he_integer(he_options.page ?? 1, 'page');
  const he_size = he_integer(he_options.size ?? 10, 'size');
  const he_offset = (he_pageNumber - 1) * he_size;
  he_check(he_size <= 100 && Number.isSafeInteger(he_offset), 'size 最大为 100，分页超出范围');
  const [[he_count], he_rows] = await Promise.all([
    he_query(`SELECT count(*) AS total FROM ${he_from}`, he_params),
    he_query(`SELECT ${he_columns} FROM ${he_from} ORDER BY ${he_order} LIMIT ? OFFSET ?`,
      [...he_params, he_size, he_offset])
  ]);
  return { total: he_count.total, page: he_pageNumber, size: he_size, list: he_rows };
}

function he_search(he_kw, he_columns, he_params) {
  const he_keyword = he_text(he_kw ?? '', 'kw', true);
  if (!he_keyword) return '1=1';
  he_params.push(...he_columns.map(() => he_keyword));
  return '(' + he_columns.map((he_col) => `instr(lower(${he_col}), lower(?)) > 0`).join(' OR ') + ')';
}

module.exports = { he_page, he_search };
