/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_crypto = require('node:crypto');
const { promisify: he_promisify } = require('node:util');
const { he_config } = require('../config/he_env');

const he_scrypt = he_promisify(he_crypto.scrypt);
const he_header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

async function he_hashPassword(he_password) {
  const he_salt = he_crypto.randomBytes(16).toString('hex');
  const he_hash = await he_scrypt(he_password, he_salt, 64);
  return { salt: he_salt, password_hash: he_hash.toString('hex') };
}

async function he_matchesPassword(he_password, he_user) {
  const he_actual = await he_scrypt(he_password, he_user.salt, 64);
  const he_expected = Buffer.from(he_user.password_hash, 'hex');
  return he_expected.length === he_actual.length && he_crypto.timingSafeEqual(he_expected, he_actual);
}

function he_signature(he_input) {
  return he_crypto.createHmac('sha256', he_config.jwtSecret).update(he_input).digest('base64url');
}

function he_issueToken(he_user) {
  const he_now = Math.floor(Date.now() / 1000);
  const he_claims = { sub: String(he_user.id), username: he_user.username, iat: he_now, exp: he_now + 86400 };
  if (he_user.salt) he_claims.account = he_signature('account:' + he_user.salt);
  const he_payload = Buffer.from(JSON.stringify(he_claims)).toString('base64url');
  const he_input = `${he_header}.${he_payload}`;
  return `${he_input}.${he_signature(he_input)}`;
}

function he_matchesAccount(he_claims, he_row) {
  if (he_claims.account !== undefined) return he_claims.account === he_signature('account:' + he_row.salt);
  // 兼容前一阶段的 Token，且拒绝签发时间早于或与重建账号同秒的旧身份。
  return he_claims.iat > Date.parse(he_row.created_at.replace(' ', 'T') + 'Z') / 1000;
}

function he_verifyToken(he_token) {
  const he_parts = he_token.split('.');
  const [he_head, he_payload, he_sig] = he_parts;
  if (he_parts.length !== 3 || he_head !== he_header || !/^[A-Za-z0-9_-]{43}$/.test(he_sig)) return null;
  const he_expected = he_signature(`${he_head}.${he_payload}`);
  if (!he_crypto.timingSafeEqual(Buffer.from(he_expected), Buffer.from(he_sig))) return null;
  try {
    const he_claims = JSON.parse(Buffer.from(he_payload, 'base64url').toString('utf8'));
    if (typeof he_claims?.sub !== 'string' || !/^[1-9]\d*$/.test(he_claims.sub)) return null;
    if (!Number.isSafeInteger(he_claims.exp) || he_claims.exp <= Date.now() / 1000) return null;
    return he_claims;
  } catch {
    return null;
  }
}

module.exports = { he_hashPassword, he_matchesPassword, he_issueToken, he_verifyToken, he_matchesAccount };
