/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
process.env.HE_STORAGE_TEST_LOCAL = '1';
const he_assert = require('node:assert/strict');
const he_fs = require('node:fs');
const he_os = require('node:os');
const he_path = require('node:path');
const { spawn: he_spawn } = require('node:child_process');
const { setTimeout: he_delay } = require('node:timers/promises');

const he_tables = ['he_categories', 'he_products', 'he_users', 'he_cart', 'he_orders', 'he_comments'];

// 从真实入口启动进程；确认该子进程已监听后，才访问健康接口。
async function he_checkStartup(he_dbPath, he_port) {
  const he_child = he_spawn(process.execPath, [he_path.join(__dirname, 'app.js')], {
    env: { ...process.env, DB_PATH: he_dbPath, PORT: String(he_port), DOTENV_CONFIG_QUIET: 'true' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });
  let he_stdout = '';
  let he_stderr = '';
  he_child.stdout.on('data', (he_chunk) => { he_stdout += he_chunk; });
  he_child.stderr.on('data', (he_chunk) => { he_stderr += he_chunk; });
  const he_closed = new Promise((he_resolve, he_reject) => {
    he_child.once('close', he_resolve);
    he_child.once('error', he_reject);
  });
  try {
    const he_deadline = Date.now() + 10000;
    while (!he_stdout.includes('Server running at')) {
      he_assert.equal(he_child.exitCode, null, he_stderr);
      he_assert.ok(Date.now() < he_deadline, '服务启动超时');
      await Promise.race([he_closed, he_delay(50)]);
    }
    const he_response = await fetch(`http://127.0.0.1:${he_port}/api/health`, {
      signal: AbortSignal.timeout(5000)
    });
    he_assert.equal(he_response.status, 200);
    const he_body = await he_response.json();
    he_assert.equal(he_body.code, 0);
    he_assert.equal(he_body.data.status, 'running');
    he_assert.equal(he_body.data.dbPath, he_dbPath);
    he_assert.equal(he_stderr, '');
  } finally {
    he_child.kill();
    await he_closed;
  }
}

async function he_verify() {
  const he_directory = he_fs.mkdtempSync(he_path.join(he_os.tmpdir(), 'he_campus_'));
  const he_dbPath = he_path.join(he_directory, 'data', 'he_meituan.sqlite');
  process.env.DB_PATH = he_dbPath;
  const { he_query, he_execute, he_getSqlModule } = require('./config/he_db');
  const { he_config } = require('./config/he_env');
  try {
    await he_checkStartup(he_dbPath, he_config.port);
    const he_SQL = await he_getSqlModule();
    const he_rebuilt = new he_SQL.Database();
    try {
      const he_schema = he_fs.readFileSync(he_path.join(__dirname, 'data', 'he_schema.sql'), 'utf8');
      he_rebuilt.run(he_schema);
      for (const he_table of he_tables) {
        const he_select = `SELECT * FROM ${he_table} ORDER BY id`;
        const he_rows = await he_query(he_select);
        he_assert.ok(he_rows.length >= 8, he_table);
        const { columns: he_columns, values: he_values } = he_rebuilt.exec(he_select)[0];
        he_assert.deepEqual(he_rows.map((he_row) => he_columns.map((he_key) => he_row[he_key])), he_values);
        console.log(`${he_table}: ${he_rows.length}`);
      }
    } finally {
      he_rebuilt.close();
    }
    he_assert.deepEqual(await he_query('PRAGMA foreign_key_check'), []);
    const he_users = await he_query('SELECT * FROM he_users');
    he_assert.ok(he_users.some((he_user) => he_user.role === 'admin'));
    he_assert.ok(he_users.filter((he_user) => he_user.role === 'student').length >= 2);
    for (const he_user of he_users) {
      he_assert.match(he_user.password_hash, /^[0-9a-f]{128}$/);
      he_assert.match(he_user.salt, /^[0-9a-f]{32}$/);
    }
    he_assert.equal(new Set(he_users.map((he_user) => he_user.salt)).size, he_users.length);
    for (const { image: he_image } of await he_query('SELECT image FROM he_products')) {
      he_assert.ok(he_fs.statSync(he_path.join(he_config.frontendDir, 'images', he_image)).isFile());
    }
    for (const he_order of await he_query('SELECT items_json, total_cents FROM he_orders')) {
      const he_total = JSON.parse(he_order.items_json).reduce(
        (he_sum, he_item) => he_sum + he_item.unit_cents * he_item.qty, 0
      );
      he_assert.equal(he_total, he_order.total_cents);
    }

    const he_deleted = await he_execute('DELETE FROM he_cart WHERE id = ?', [1]);
    he_assert.equal(he_deleted, 1);
    await he_assert.rejects(
      he_execute('UPDATE he_cart SET user_id = ? WHERE id = ?', [-1, 2]), /FOREIGN KEY/
    );
    await he_checkStartup(he_dbPath, he_config.port);
    const he_reopened = new he_SQL.Database(he_fs.readFileSync(he_dbPath));
    try {
      he_assert.deepEqual(he_reopened.exec('SELECT id FROM he_cart WHERE id = 1'), []);
      he_assert.equal(he_reopened.exec('SELECT user_id FROM he_cart WHERE id = 2')[0].values[0][0], 3);
      he_assert.deepEqual(he_reopened.exec('PRAGMA foreign_key_check'), []);
    } finally {
      he_reopened.close();
    }
    console.log(`独立 SQL 重建、外键、自动落盘及服务重启通过，端口 ${he_config.port}，GET /api/health 200。`);
  } finally {
    he_fs.rmSync(he_directory, { recursive: true, force: true });
  }
}

he_verify().catch((he_error) => {
  console.error(he_error);
  process.exitCode = 1;
});
