/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_express = require('express');
const { he_getCaptcha, he_validateCredentials, he_register, he_login,
  he_getProfile, he_claimCoupon } = require('../controllers/he_userController');
const { he_requireAuth } = require('../middlewares/he_authMiddleware');

const he_router = he_express.Router();
he_router.use((he_req, he_res, he_next) => {
  he_res.set('Cache-Control', 'no-store');
  he_next();
});
he_router.get('/captcha', he_getCaptcha);
he_router.post('/register', he_validateCredentials, he_register);
he_router.post('/login', he_validateCredentials, he_login);
he_router.get('/profile', he_requireAuth, he_getProfile);
he_router.post('/coupon', he_requireAuth, he_claimCoupon);

module.exports = he_router;
