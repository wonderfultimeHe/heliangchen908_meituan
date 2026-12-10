/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */
const express = require('express');
const cors = require('cors');
const { he_config } = require('./config/he_env');
const he_healthRoutes = require('./routes/he_healthRoutes');
const { he_sendError } = require('./utils/he_response');

const he_app = express();

he_app.use(cors());
he_app.use(express.json());
he_app.use(express.static(he_config.frontendDir));

he_app.use('/api', he_healthRoutes);

he_app.use('/api', (req, res) => {
  return he_sendError(res, '接口不存在', 404, 404);
});

he_app.use((err, req, res, next) => {
  console.error('[he_server_error]', err);
  return he_sendError(res, '服务器内部错误', 500, 500);
});

const he_server = he_app.listen(he_config.port, '0.0.0.0', () => {
  console.log(`Server running at http://localhost:${he_config.port}`);
});

he_server.on('error', (he_err) => {
  if (he_err.code === 'EADDRINUSE') {
    console.error(`[he_server_error] 端口 ${he_config.port} 已被占用，请先关闭占用该端口的程序（例如旧版 Python 服务）后重试。`);
  } else {
    console.error('[he_server_error]', he_err);
  }
  process.exit(1);
});
