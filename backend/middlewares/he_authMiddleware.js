/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_verifyToken } = require('../utils/he_credentials');
const { he_sendError } = require('../utils/he_response');
const { he_findProfile } = require('../models/he_user');

async function he_requireAuth(he_req, he_res, he_next) {
  const he_match = /^Bearer ([A-Za-z0-9._-]+)$/i.exec(he_req.get('Authorization') || '');
  const he_claims = he_match && he_verifyToken(he_match[1]);
  const he_user = he_claims && await he_findProfile(he_claims.sub, he_claims);
  if (!he_user || he_user.username !== he_claims.username) {
    return he_sendError(he_res, '未登录或登录已过期', 401, 401);
  }
  he_req.he_user = he_user;
  return he_next();
}

function he_requireAdmin(he_req, he_res, he_next) {
  return he_requireAuth(he_req, he_res, () => {
    if (he_req.he_user.role !== 'admin') {
      return he_sendError(he_res, '需要管理员权限', 403, 403);
    }
    return he_next();
  });
}

module.exports = { he_requireAuth, he_requireAdmin };
