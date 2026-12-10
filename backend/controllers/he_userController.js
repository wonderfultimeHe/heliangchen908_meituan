/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_query, he_execute } = require('../config/he_db');
const { he_createCaptcha, he_consumeCaptcha } = require('../utils/he_captcha');
const { he_hashPassword, he_matchesPassword, he_issueToken } = require('../utils/he_credentials');
const { he_sendSuccess, he_sendError } = require('../utils/he_response');
const { he_publicUser, he_findProfile } = require('../models/he_user');

function he_getCaptcha(he_req, he_res) {
  return he_sendSuccess(he_res, he_createCaptcha());
}

function he_validateCredentials(he_req, he_res, he_next) {
  const { captchaId: he_id, captchaCode: he_code, username: he_name, password: he_password } = he_req.body ?? {};
  if (!he_consumeCaptcha(he_id, he_code)) {
    return he_sendError(he_res, '验证码错误或已过期', 400, 400);
  }
  if (typeof he_name !== 'string' || !/^[A-Za-z0-9_]{3,20}$/.test(he_name)) {
    return he_sendError(he_res, '用户名须为 3 至 20 位字母、数字或下划线', 400, 400);
  }
  if (typeof he_password !== 'string' || Array.from(he_password).length < 6) {
    return he_sendError(he_res, '密码至少需要 6 个字符', 400, 400);
  }
  return he_next();
}

async function he_register(he_req, he_res) {
  const { username: he_name, password: he_password, nickname: he_nickname,
    phone: he_phone, email: he_email } = he_req.body;
  if (typeof he_nickname !== 'string' || !he_nickname.trim()) {
    return he_sendError(he_res, '昵称不能为空', 400, 400);
  }
  if (he_phone !== undefined && (typeof he_phone !== 'string' || !/^1[3-9]\d{9}$/.test(he_phone))) {
    return he_sendError(he_res, '手机号格式错误', 400, 400);
  }
  if (he_email !== undefined && (typeof he_email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(he_email))) {
    return he_sendError(he_res, '邮箱格式错误', 400, 400);
  }

  const he_digest = await he_hashPassword(he_password);
  const he_count = await he_execute(
    `INSERT INTO he_users (username, password_hash, salt, nickname, phone, email)
     VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(username) DO NOTHING`,
    [he_name, he_digest.password_hash, he_digest.salt, he_nickname.trim(), he_phone ?? null, he_email ?? null]
  );
  if (!he_count) return he_sendError(he_res, '用户名已存在', 409, 409);
  const [he_user] = await he_query('SELECT id FROM he_users WHERE username = ?', [he_name]);
  return he_sendSuccess(he_res, await he_findProfile(he_user.id), '注册成功', 201);
}

async function he_login(he_req, he_res) {
  const { username: he_name, password: he_password } = he_req.body;
  const [he_user] = await he_query('SELECT * FROM he_users WHERE username = ?', [he_name]);
  if (!he_user || !await he_matchesPassword(he_password, he_user)) {
    return he_sendError(he_res, '用户名或密码错误', 401, 401);
  }
  return he_sendSuccess(he_res, { token: he_issueToken(he_user), user: he_publicUser(he_user) }, '登录成功');
}

function he_getProfile(he_req, he_res) {
  return he_sendSuccess(he_res, he_req.he_user);
}

async function he_claimCoupon(he_req, he_res) {
  const he_id = he_req.he_user.id;
  if (!he_req.he_user.coupon_claimed) {
    await he_execute('UPDATE he_users SET coupon_claimed = 1 WHERE id = ?', [he_id]);
  }
  return he_sendSuccess(he_res, await he_findProfile(he_id), '已领取优惠券');
}

module.exports = { he_getCaptcha, he_validateCredentials, he_register, he_login, he_getProfile, he_claimCoupon };
