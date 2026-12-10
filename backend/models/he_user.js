/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_query } = require('../config/he_db');
const { he_matchesAccount } = require('../utils/he_credentials');

function he_publicUser(he_user) {
  return {
    id: he_user.id,
    username: he_user.username,
    nickname: he_user.nickname,
    phone: he_user.phone?.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') ?? null,
    email: he_user.email?.replace(/^([^@])[^@]*@/, '$1***@') ?? null,
    role: he_user.role,
    coupon_claimed: he_user.coupon_claimed,
    created_at: he_user.created_at
  };
}

async function he_findProfile(he_id, he_claims) {
  const [he_user] = await he_query(
    'SELECT id, username, nickname, phone, email, role, coupon_claimed, created_at, salt FROM he_users WHERE id = ?',
    [he_id]
  );
  if (!he_user || (he_claims && !he_matchesAccount(he_claims, he_user))) return undefined;
  return he_publicUser(he_user);
}

module.exports = { he_publicUser, he_findProfile };
