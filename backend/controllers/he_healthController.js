/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
const { he_config } = require('../config/he_env');
const { he_getDbStatus } = require('../config/he_db');
const { he_sendSuccess, he_sendError } = require('../utils/he_response');
const he_startedAt = new Date().toISOString();

async function he_getHealth(req, res) {
  try {
    const he_dbInfo = await he_getDbStatus();
    return he_sendSuccess(
      res,
      {
        status: 'running',
        project: '美团手机端校园生活服务网站',
        author: '何良辰',
        studentId: '24001010908',
        port: he_config.port,
        dbType: he_config.dbType,
        engine: he_dbInfo.engine,
        sqliteVersion: he_dbInfo.sqliteVersion,
        dbPath: he_dbInfo.dbPath,
        storage: he_dbInfo.storage,
        startedAt: he_startedAt,
        timestamp: new Date().toISOString()
      },
      'ok'
    );
  } catch (he_err) {
    return he_sendError(res, `数据库连接检查失败: ${he_err.message}`, 500, 500);
  }
}

module.exports = {
  he_getHealth
};
