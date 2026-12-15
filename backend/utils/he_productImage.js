/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
const he_crypto = require('node:crypto');
const he_fs = require('node:fs');
const he_path = require('node:path');
const he_jpeg = require('jpeg-js');
const { he_config } = require('../config/he_env');
const { he_check } = require('./he_validation');

const he_uploadName = /^he_upload_[a-f0-9]{64}\.jpg$/;
const he_imageDir = he_path.join(he_config.frontendDir, 'images');

function he_validateImageName(he_name) {
  he_check(typeof he_name === 'string' && /^[\w.-]+\.(?:png|jpe?g|webp|svg)$/i.test(he_name)
    && (he_uploadName.test(he_name) || he_fs.existsSync(he_path.join(he_imageDir, he_name))), '请选择有效的商品图片');
  return he_name;
}

// 仅接受浏览器压缩的 JPEG。重新编码时只传像素，移除 EXIF、注释与附加内容。
function he_prepareImage(he_input) {
  const he_prefix = 'data:image/jpeg;base64,';
  he_check(typeof he_input === 'string' && he_input.startsWith(he_prefix), '请选择有效的商品照片');
  he_check(he_input.length - he_prefix.length <= 240 * 1024 / 3 * 4, '压缩后的图片不能超过 240 KB', 413);
  const he_encoded = he_input.slice(he_prefix.length);
  const he_bytes = Buffer.from(he_encoded, 'base64');
  he_check(he_bytes.length >= 4 && he_bytes.toString('base64') === he_encoded
    && he_bytes.readUInt16BE(0) === 0xffd8 && he_bytes.readUInt16BE(he_bytes.length - 2) === 0xffd9, 'JPEG 图片格式错误');
  let he_pixels;
  try {
    he_pixels = he_jpeg.decode(he_bytes, { maxResolutionInMP: 1, maxMemoryUsageInMB: 32, tolerantDecoding: false });
  } catch {
    he_check(false, '图片损坏或尺寸过大，请重新选择');
  }
  const { width: he_width, height: he_height, data: he_data } = he_pixels;
  he_check(he_width && he_height && Math.max(he_width, he_height) <= 960, '图片长边不能超过 960 像素');
  const he_clean = he_jpeg.encode({ width: he_width, height: he_height, data: he_data }, 85).data;
  const he_hash = he_crypto.createHash('sha256').update(he_clean).digest('hex');
  return { name: 'he_upload_' + he_hash + '.jpg', bytes: he_clean };
}

function he_saveLocalImage(he_photo) {
  const he_file = he_path.join(he_imageDir, he_photo.name);
  if (he_fs.existsSync(he_file)) return;
  const he_temp = he_file + '.tmp';
  try {
    he_fs.writeFileSync(he_temp, he_photo.bytes);
    he_fs.renameSync(he_temp, he_file);
  } finally {
    he_fs.rmSync(he_temp, { force: true });
  }
}

function he_removeLocalImage(he_name) {
  if (!he_uploadName.test(he_name)) return;
  try {
    he_fs.rmSync(he_path.join(he_imageDir, he_name), { force: true });
  } catch {
    console.warn('已保存商品，旧图清理失败', he_name);
  }
}

module.exports = { he_uploadName, he_validateImageName, he_prepareImage, he_saveLocalImage, he_removeLocalImage };
