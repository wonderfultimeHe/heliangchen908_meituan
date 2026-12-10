/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_path = require('node:path');
const he_dotenv = require('dotenv');

he_dotenv.config({ path: he_path.join(__dirname, '..', '.env') });

const he_rootDir = he_path.resolve(__dirname, '..', '..');

const he_config = {
  port: Number(process.env.PORT) || 8908,
  dbType: process.env.DB_TYPE || 'sqlite',
  dbPath: process.env.DB_PATH || './data/he_meituan.sqlite',
  jwtSecret: process.env.JWT_SECRET,
  frontendDir: he_path.join(he_rootDir, 'frontend')
};

module.exports = { he_config };
