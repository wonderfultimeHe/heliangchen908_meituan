/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_query } = require('../config/he_db');

async function he_overview() {
  const [[he_summary], he_categories, he_days, he_statuses, he_ratings] = await Promise.all([
    he_query(`SELECT (SELECT count(*) FROM he_products) AS productCount,
      (SELECT count(*) FROM he_products WHERE status = 'active') AS activeProductCount,
      (SELECT count(*) FROM he_categories) AS categoryCount, (SELECT count(*) FROM he_users) AS userCount,
      (SELECT count(*) FROM he_orders) AS orderCount, (SELECT count(*) FROM he_comments) AS commentCount,
      (SELECT coalesce(sum(total_cents), 0) FROM he_orders WHERE status IN ('paid','completed')) AS totalRevenueCents`),
    he_query(`SELECT c.id, c.name, count(p.id) AS productCount, coalesce(sum(p.sales), 0) AS totalSales
      FROM he_categories c LEFT JOIN he_products p ON p.category_id = c.id
      GROUP BY c.id ORDER BY c.sort_order, c.id`),
    he_query(`WITH RECURSIVE he_days(day, remaining) AS (
        SELECT date(coalesce(max(created_at), CURRENT_TIMESTAMP), '-6 days'), 6 FROM he_orders
        UNION ALL SELECT date(day, '+1 day'), remaining - 1 FROM he_days WHERE remaining > 0
      ) SELECT d.day AS date, count(o.id) AS orderCount,
        sum(CASE WHEN o.status IN ('paid','completed') THEN o.total_cents ELSE 0 END) AS revenueCents
      FROM he_days d LEFT JOIN he_orders o ON date(o.created_at) = d.day GROUP BY d.day ORDER BY d.day`),
    he_query(`WITH he_statuses(status) AS (VALUES ('pending'),('paid'),('completed'),('cancelled'))
      SELECT s.status, count(o.id) AS count FROM he_statuses s LEFT JOIN he_orders o ON o.status = s.status
      GROUP BY s.status ORDER BY s.status`),
    he_query(`WITH he_stars(stars) AS (VALUES (1),(2),(3),(4),(5))
      SELECT s.stars, count(c.id) AS count FROM he_stars s LEFT JOIN he_comments c ON c.rating = s.stars
      GROUP BY s.stars ORDER BY s.stars`)
  ]);
  return { summary: he_summary, categoryStats: he_categories, dailyOrderTrend: he_days,
    orderStatusStats: he_statuses, ratingStats: he_ratings };
}

module.exports = { he_overview };
