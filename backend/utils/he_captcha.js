/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_crypto = require('node:crypto');

const he_alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const he_lifetimeSeconds = 300;
const he_challenges = new Map();

function he_createCaptcha() {
  const he_id = he_crypto.randomUUID();
  const he_code = Array.from({ length: 4 }, () => he_alphabet[he_crypto.randomInt(he_alphabet.length)]).join('');
  he_challenges.set(he_id, { code: he_code, expiresAt: Date.now() + he_lifetimeSeconds * 1000 });
  return { captchaId: he_id, codeText: he_code, expiresIn: he_lifetimeSeconds };
}

function he_consumeCaptcha(he_id, he_code) {
  const he_entry = he_challenges.get(he_id);
  he_challenges.delete(he_id);
  return Boolean(he_entry && he_entry.expiresAt > Date.now() &&
    typeof he_code === 'string' && he_code.toUpperCase() === he_entry.code);
}

setInterval(() => {
  const he_now = Date.now();
  for (const [he_id, he_entry] of he_challenges) {
    if (he_entry.expiresAt <= he_now) he_challenges.delete(he_id);
  }
}, 60000).unref();

module.exports = { he_createCaptcha, he_consumeCaptcha };
