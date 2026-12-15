/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
const he_crypto = require('node:crypto');
const he_zlib = require('node:zlib');
require('./he_env');

const he_url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
const he_token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
const he_secret = process.env.HE_SNAPSHOT_SECRET?.trim();
const he_isolated = process.env.HE_STORAGE_TEST_LOCAL === '1';
const he_cloud = !he_isolated && Boolean(he_url || he_token || he_secret);
const he_economy = !he_isolated && (he_cloud || process.env.RENDER === 'true');
const he_key = 'he:campus:sqlite:v1';
const he_limit = Number(process.env.HE_AI_DAILY_LIMIT || 5);
let he_revision = '';

if (he_cloud && (!/^https:\/\/[a-z0-9-]+\.upstash\.io$/i.test(he_url) || !he_token || !(he_secret?.length >= 32))) {
  throw new Error('请检查 Upstash HTTPS 地址、REST 读写令牌及至少 32 位的 HE_SNAPSHOT_SECRET');
}
if (he_economy && (!Number.isInteger(he_limit) || he_limit < 0 || he_limit > 50)) {
  throw new Error('HE_AI_DAILY_LIMIT 应为 0 至 50 的整数');
}

function he_unavailable() {
  return Object.assign(new Error('云存储未确认操作结果，请刷新核实后再试'), { he_status: 503 });
}

async function he_command(he_args) {
  try {
    const he_response = await fetch(he_url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + he_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(he_args)
    });
    if (!he_response.ok) throw he_unavailable();
    const he_body = await he_response.json();
    if (he_body.error || !Object.hasOwn(he_body, 'result')) throw he_unavailable();
    return he_body.result;
  } catch {
    // 不把令牌、数据库内容或远端报错原文发给前端或日志。
    throw he_unavailable();
  }
}

const he_cipherKey = he_cloud ? he_crypto.createHash('sha256').update(he_secret).digest() : null;

async function he_restore() {
  const he_value = await he_command(['GET', he_key]);
  if (he_value === null && !he_revision) return undefined;
  try {
    const he_buffer = Buffer.from(he_value, 'base64');
    const he_decipher = he_crypto.createDecipheriv('aes-256-gcm', he_cipherKey, he_buffer.subarray(0, 12));
    he_decipher.setAuthTag(he_buffer.subarray(12, 28));
    const he_compressed = Buffer.concat([he_decipher.update(he_buffer.subarray(28)), he_decipher.final()]);
    const he_bytes = he_zlib.gunzipSync(he_compressed, { maxOutputLength: 32 * 1024 * 1024 });
    if (he_bytes.toString('ascii', 0, 16) !== 'SQLite format 3\0') throw he_unavailable();
    he_revision = he_value.slice(0, 16);
    return he_bytes;
  } catch {
    throw Object.assign(new Error('无法验证云端数据库，请检查加密密钥与快照，已阻止覆盖'), { he_status: 503 });
  }
}

// 96 位随机 IV 的 Base64 前 16 位作为版本号。Lua 在一次操作里核对版本并写入。
const he_swap = `
  local current = redis.call('GET', KEYS[1])
  if current then
    if string.sub(current, 1, 16) ~= ARGV[1] then return 0 end
  elseif ARGV[1] ~= '' then return 0 end
  if ARGV[3] ~= '' then redis.call('SET', KEYS[2], ARGV[3]) end
  redis.call('SET', KEYS[1], ARGV[2])
  if ARGV[4] == '1' then redis.call('DEL', KEYS[#KEYS]) end
  return 1`;

const he_imageKey = (he_name) => 'he:campus:images:' + he_name;

async function he_readImage(he_name) {
  const he_data = await he_command(['GET', he_imageKey(he_name)]);
  return he_data === null ? null : Buffer.from(he_data, 'base64');
}

async function he_publish(he_bytes, { photo: he_photo, remove: he_remove } = {}) {
  if (he_bytes.length > 32 * 1024 * 1024) throw he_unavailable();
  const he_iv = he_crypto.randomBytes(12);
  const he_cipher = he_crypto.createCipheriv('aes-256-gcm', he_cipherKey, he_iv);
  const he_payload = Buffer.concat([he_cipher.update(he_zlib.gzipSync(he_bytes)), he_cipher.final()]);
  const he_value = Buffer.concat([he_iv, he_cipher.getAuthTag(), he_payload]).toString('base64');
  if (he_value.length > 9000000) throw he_unavailable();
  // 先检查快照版本，再写新图和数据库，最后回收已无商品使用的旧图。
  const he_keys = [he_key];
  if (he_photo) he_keys.push(he_imageKey(he_photo.name));
  if (he_remove) he_keys.push(he_imageKey(he_remove));
  const he_saved = await he_command(['EVAL', he_swap, String(he_keys.length), ...he_keys,
    he_revision, he_value, he_photo?.bytes.toString('base64') || '', he_remove ? '1' : '0']);
  if (he_saved === 0) throw Object.assign(new Error('数据已更新，请刷新后重试'), { he_status: 409 });
  if (he_saved !== 1) throw he_unavailable();
  he_revision = he_value.slice(0, 16);
}

// 按北京时间分日。发送前预扣，避免并发、取消或重启造成重复消费。
async function he_reserveChat() {
  if (!he_cloud || !he_limit) return false;
  const he_day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const he_script = `
    local used = tonumber(redis.call('GET', KEYS[1]) or '0')
    if used >= tonumber(ARGV[1]) then return 0 end
    redis.call('INCR', KEYS[1])
    redis.call('EXPIRE', KEYS[1], 172800)
    return 1`;
  return (await he_command(['EVAL', he_script, '1', 'he:campus:chat:' + he_day, String(he_limit)])) === 1;
}

module.exports = { he_cloud, he_economy, he_restore, he_publish, he_readImage, he_reserveChat, he_limit };
