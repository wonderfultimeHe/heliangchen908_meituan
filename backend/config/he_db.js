/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_fs = require('node:fs');
const he_path = require('node:path');
const { randomUUID: he_randomUUID } = require('node:crypto');
const he_initSqlJs = require('sql.js');
const { he_config } = require('./he_env');

const he_dbPath = he_path.resolve(__dirname, '..', he_config.dbPath);
const he_schemaPath = he_path.join(__dirname, '..', 'data', 'he_schema.sql');
let he_sqlModulePromise;
let he_database;

function he_getSqlModule() {
  he_sqlModulePromise ??= he_initSqlJs();
  return he_sqlModulePromise;
}

// 临时文件与目标库位于同一目录，完整写入后才替换上一次成功保存的数据库。
function he_saveDatabase(he_db) {
  const he_bytes = he_db.export();
  const he_tempPath = `${he_dbPath}.${he_randomUUID()}.tmp`;
  he_fs.mkdirSync(he_path.dirname(he_dbPath), { recursive: true });
  try {
    he_fs.writeFileSync(he_tempPath, he_bytes, { flag: 'wx', mode: 0o600, flush: true });
    he_fs.renameSync(he_tempPath, he_dbPath);
  } finally {
    he_fs.rmSync(he_tempPath, { force: true });
  }
}

function he_openDatabase(he_SQL) {
  if (he_database) return he_database;
  let he_bytes;
  try {
    he_bytes = he_fs.readFileSync(he_dbPath);
  } catch (he_error) {
    if (he_error.code !== 'ENOENT') throw he_error;
  }

  const he_db = new he_SQL.Database(he_bytes);
  try {
    he_db.run('PRAGMA foreign_keys = ON');
    const he_version = he_db.exec('PRAGMA user_version')[0].values[0][0];
    if (he_version === 0 || he_version === 1) {
      const he_script = he_version === 0 ? he_schemaPath : he_path.join(__dirname, '..', 'data', 'he_auth_seed_v2.sql');
      he_db.run(he_fs.readFileSync(he_script, 'utf8'));
      he_saveDatabase(he_db);
    } else if (he_version !== 2) {
      throw new Error(`不支持的数据库版本 ${he_version}`);
    }
    he_database = he_db;
    return he_database;
  } catch (he_error) {
    he_db.close();
    throw he_error;
  }
}

async function he_initializeDatabase() {
  he_openDatabase(await he_getSqlModule());
}

// 参数可使用位置占位符数组或命名参数对象，查询结果为按列名索引的对象数组。
async function he_query(he_sql, he_params = []) {
  const he_db = he_openDatabase(await he_getSqlModule());
  he_db.run('PRAGMA query_only = ON');
  let he_statement;
  try {
    he_statement = he_db.prepare(he_sql, he_params);
    const he_rows = [];
    while (he_statement.step()) he_rows.push(he_statement.getAsObject());
    return he_rows;
  } finally {
    he_statement?.free();
    he_db.run('PRAGMA query_only = OFF');
  }
}

// 每次调用执行一条写语句。同步修改和保存，避免同一服务内多个请求交错写盘。
async function he_execute(he_sql, he_params = []) {
  const he_db = he_openDatabase(await he_getSqlModule());
  try {
    he_db.run(he_sql, he_params);
    const he_changes = he_db.getRowsModified();
    he_saveDatabase(he_db);
    return he_changes;
  } catch (he_error) {
    // 丢弃未成功落盘的内存状态，下次操作从最后一次成功的快照重新打开。
    he_db.close();
    he_database = undefined;
    throw he_error;
  }
}

async function he_getDbStatus() {
  const [he_row] = await he_query('SELECT sqlite_version() AS he_version');
  return {
    engine: 'SQLite (sql.js)',
    sqliteVersion: he_row.he_version,
    dbPath: he_config.dbPath
  };
}

module.exports = { he_getSqlModule, he_initializeDatabase, he_query, he_execute, he_getDbStatus };
