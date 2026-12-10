/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_router = require('express').Router();
const { he_requireAdmin } = require('../middlewares/he_authMiddleware');
const { he_entityController, he_stats } = require('../controllers/he_adminController');

he_router.use(he_requireAdmin);
for (const he_entity of ['products', 'categories', 'users', 'orders']) {
  const he_controller = he_entityController(he_entity);
  const he_path = '/' + he_entity;
  he_router.get(he_path, he_controller.he_list);
  he_router.post(he_path, he_controller.he_create);
  he_router.put(he_path + '/:id', he_controller.he_edit);
  he_router.delete(he_path + '/:id', he_controller.he_remove);
}
he_router.get('/stat/overview', he_stats);

module.exports = he_router;
