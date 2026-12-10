/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */
const he_initSqlJs = require('sql.js');
const { he_config } = require('./he_env');

let he_sqlModulePromise = null;

function he_getSqlModule() {
  if (!he_sqlModulePromise) {
    he_sqlModulePromise = he_initSqlJs();
  }
  return he_sqlModulePromise;
}

async function he_getDbStatus() {
  const he_SQL = await he_getSqlModule();
  const he_db = new he_SQL.Database();
  try {
    const he_result = he_db.exec('SELECT sqlite_version() AS he_sqlite_version;');
    const he_sqliteVersion =
      he_result.length > 0 && he_result[0].values.length > 0
        ? String(he_result[0].values[0][0])
        : 'unknown';
    return {
      engine: 'SQLite (sql.js)',
      sqliteVersion: he_sqliteVersion,
      dbPath: he_config.dbPath
    };
  } finally {
    he_db.close();
  }
}

module.exports = {
  he_getSqlModule,
  he_getDbStatus
};
