/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const he_express = require('express');
const he_cors = require('cors');
const { he_config } = require('./config/he_env');
const { he_initializeDatabase } = require('./config/he_db');
const he_healthRoutes = require('./routes/he_healthRoutes');
const he_userRoutes = require('./routes/he_userRoutes');
const { he_sendError } = require('./utils/he_response');

const he_app = he_express();

he_app.use(he_cors());
he_app.use(he_express.json());
he_app.use(he_express.static(he_config.frontendDir));
he_app.use('/api', he_healthRoutes);
he_app.use('/api/user', he_userRoutes);

he_app.use('/api', (he_req, he_res) => {
  return he_sendError(he_res, '接口不存在', 404, 404);
});

he_app.use((he_error, he_req, he_res, he_next) => {
  if (he_error.type === 'entity.parse.failed') {
    return he_sendError(he_res, '请求体必须为有效 JSON', 400, 400);
  }
  console.error('[he_server_error]', he_error);
  return he_sendError(he_res, '服务器内部错误', 500, 500);
});

async function he_startServer() {
  if (!he_config.jwtSecret?.trim() || he_config.jwtSecret === 'replace_with_your_secret_key') {
    throw new Error('请在 backend/.env 中配置独立的 JWT_SECRET');
  }
  await he_initializeDatabase();
  const he_server = he_app.listen(he_config.port, '0.0.0.0');
  he_server.once('listening', () => {
    console.log(`Server running at http://localhost:${he_config.port}`);
  });
  he_server.on('error', he_handleStartupError);
}

function he_handleStartupError(he_error) {
  if (he_error.code === 'EADDRINUSE') {
    console.error(`[he_server_error] 端口 ${he_config.port} 已被占用，请先关闭占用该端口的程序（例如旧版 Python 服务）后重试。`);
  } else {
    console.error('[he_server_error]', he_error);
  }
  process.exitCode = 1;
}

if (require.main === module) he_startServer().catch(he_handleStartupError);
module.exports = he_app;
