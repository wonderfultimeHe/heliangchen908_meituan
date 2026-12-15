/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
const he_fs = require('node:fs');
const he_path = require('node:path');
const { randomUUID: he_randomUUID } = require('node:crypto');
const he_initSqlJs = require('sql.js');
const { he_config } = require('./he_env');
const { he_saveLocalImage, he_removeLocalImage } = require('../utils/he_productImage');

const he_dbPath = he_path.resolve(__dirname, '..', he_config.dbPath);
const he_schemaPath = he_path.join(__dirname, '..', 'data', 'he_schema.sql');
let he_sqlModulePromise;
let he_database;
const { he_cloud, he_restore, he_publish } = require('./he_cloud');

// 云端确认前不允许后续查询读到尚未保存的事务结果。
let he_tail = Promise.resolve();
function he_serial(he_operation) {
  const he_pending = he_tail.then(he_operation);
  he_tail = he_pending.then(() => {}, () => {});
  return he_pending;
}

function he_getSqlModule() {
  he_sqlModulePromise ??= he_initSqlJs();
  return he_sqlModulePromise;
}

// 临时文件与目标库位于同一目录，完整写入后才替换上一次成功保存的数据库。
async function he_saveDatabase(he_db, he_images = {}) {
  const he_bytes = he_db.export();
  he_db.run('PRAGMA foreign_keys = ON');
  if (he_cloud) return he_publish(he_bytes, he_images);
  const he_tempPath = `${he_dbPath}.${he_randomUUID()}.tmp`;
  he_fs.mkdirSync(he_path.dirname(he_dbPath), { recursive: true });
  try {
    he_fs.writeFileSync(he_tempPath, he_bytes, { flag: 'wx', mode: 0o600, flush: true });
    if (he_images.photo) he_saveLocalImage(he_images.photo);
    he_fs.renameSync(he_tempPath, he_dbPath);
    if (he_images.remove) he_removeLocalImage(he_images.remove);
  } finally {
    he_fs.rmSync(he_tempPath, { force: true });
  }
}

async function he_openDatabase(he_SQL) {
  if (he_database) return he_database;
  let he_bytes;
  if (he_cloud) {
    he_bytes = await he_restore();
  } else {
    try {
      he_bytes = he_fs.readFileSync(he_dbPath);
    } catch (he_error) {
      if (he_error.code !== 'ENOENT') throw he_error;
    }
  }

  const he_db = new he_SQL.Database(he_bytes);
  try {
    he_db.run('PRAGMA foreign_keys = ON');
    const he_version = he_db.exec('PRAGMA user_version')[0].values[0][0];
    if (he_version === 0) {
      he_db.run(he_fs.readFileSync(he_schemaPath, 'utf8'));
      await he_saveDatabase(he_db);
    } else if (he_version === 1 || he_version === 2) {
      if (he_version === 1) {
        he_db.run(he_fs.readFileSync(he_path.join(__dirname, '..', 'data', 'he_auth_seed_v2.sql'), 'utf8'));
      }
      he_db.run(he_fs.readFileSync(he_path.join(__dirname, '..', 'data', 'he_ai_seed_v3.sql'), 'utf8'));
      await he_saveDatabase(he_db);
    } else if (he_version !== 3) {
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
  await he_serial(async () => he_openDatabase(await he_getSqlModule()));
}

// 参数可使用位置占位符数组或命名参数对象，查询结果为按列名索引的对象数组。
function he_readRows(he_db, he_sql, he_params = []) {
  let he_statement;
  try {
    he_statement = he_db.prepare(he_sql, he_params);
    const he_rows = [];
    while (he_statement.step()) he_rows.push(he_statement.getAsObject());
    return he_rows;
  } finally {
    he_statement?.free();
  }
}

function he_query(he_sql, he_params = []) {
  return he_serial(() => he_readDatabase(he_sql, he_params));
}

async function he_readDatabase(he_sql, he_params) {
  const he_db = await he_openDatabase(await he_getSqlModule());
  he_db.run('PRAGMA query_only = ON');
  try {
    return he_readRows(he_db, he_sql, he_params);
  } finally {
    he_db.run('PRAGMA query_only = OFF');
  }
}

// 回调只使用当前作用域的同步查询/执行函数，不在事务中等待其他请求或 IO。
function he_transaction(he_work) {
  return he_serial(() => he_runTransaction(he_work));
}

async function he_runTransaction(he_work) {
  const he_db = await he_openDatabase(await he_getSqlModule());
  const he_images = {};
  let he_active = true;
  function he_guard() {
    if (!he_active) throw new Error('事务已结束');
  }
  try {
    he_db.run('BEGIN IMMEDIATE');
    const he_result = he_work({
      he_images,
      he_query(he_sql, he_params) {
        he_guard();
        return he_readRows(he_db, he_sql, he_params);
      },
      he_execute(he_sql, he_params = []) {
        he_guard();
        he_db.run(he_sql, he_params);
        return he_db.getRowsModified();
      }
    });
    if (he_result && typeof he_result.then === 'function') {
      Promise.resolve(he_result).catch(() => {});
      throw new TypeError('事务回调必须同步执行');
    }
    he_db.run('COMMIT');
    await he_saveDatabase(he_db, he_images);
    return he_result;
  } catch (he_error) {
    // 丢弃未成功落盘的内存状态，下次操作从最后一次成功的快照重新打开。
    he_db.close();
    he_database = undefined;
    throw he_error;
  } finally {
    he_active = false;
  }
}

function he_execute(he_sql, he_params = []) {
  return he_transaction((he_tx) => he_tx.he_execute(he_sql, he_params));
}

async function he_getDbStatus() {
  const [he_row] = await he_query('SELECT sqlite_version() AS he_version');
  return {
    engine: 'SQLite (sql.js)',
    sqliteVersion: he_row.he_version,
    dbPath: he_cloud ? null : he_config.dbPath,
    storage: he_cloud ? 'upstash-encrypted' : 'local-file'
  };
}

module.exports = { he_getSqlModule, he_initializeDatabase, he_query, he_execute, he_transaction, he_getDbStatus };
