/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_router = require('express').Router();
const he_store = require('../controllers/he_storeController');
const { he_requireAuth } = require('../middlewares/he_authMiddleware');

he_router.get('/categories', he_store.he_categories);
he_router.get('/products', he_store.he_products);
he_router.get('/products/search', he_store.he_products);
he_router.get('/products/detail', he_store.he_detail);
he_router.get('/products/:id', he_store.he_detail);
he_router.post('/products/:id/comments', he_requireAuth, he_store.he_comment);

he_router.use('/cart', he_requireAuth);
he_router.get('/cart', he_store.he_cart);
he_router.post('/cart', he_store.he_addCart);
he_router.put('/cart/select-all', he_store.he_selectCart);
he_router.put('/cart/:id', he_store.he_updateCart);
he_router.delete('/cart/:id', he_store.he_deleteCart);

he_router.use('/orders', he_requireAuth);
he_router.get('/orders', he_store.he_orders);
he_router.post('/orders', he_store.he_checkout);

module.exports = he_router;
