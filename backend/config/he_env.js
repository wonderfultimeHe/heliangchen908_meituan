/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const he_rootDir = path.resolve(__dirname, '..', '..');

const he_config = {
  port: Number(process.env.PORT) || 8908,
  dbType: process.env.DB_TYPE || 'sqlite',
  dbPath: process.env.DB_PATH || './data/he_meituan.sqlite',
  jwtSecret: process.env.JWT_SECRET || 'he_24001010908_local_secret',
  frontendDir: path.join(he_rootDir, 'frontend')
};

module.exports = { he_config };
