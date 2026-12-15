/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-13 | 大模型：GPT-6
 */
const he_express = require('express');
const he_path = require('node:path');
const he_cors = require('cors');
const { he_config } = require('./config/he_env');
const { he_initializeDatabase } = require('./config/he_db');
const { he_cloud, he_readImage } = require('./config/he_cloud');
const he_healthRoutes = require('./routes/he_healthRoutes');
const he_userRoutes = require('./routes/he_userRoutes');
const he_storeRoutes = require('./routes/he_storeRoutes');
const he_adminRoutes = require('./routes/he_adminRoutes');
const he_aiRoutes = require('./routes/he_aiRoutes');
const { he_sendError } = require('./utils/he_response');

const he_app = he_express();

he_app.use(he_cors());
he_app.use(he_express.json({ limit: '1mb' }));
// 上传图片与内置图片共用 /images/ 路径，文件名按内容生成。
if (he_cloud) {
  he_app.get(/^\/images\/(he_upload_[a-f0-9]{64}\.jpg)$/, async (he_req, he_res) => {
    const he_bytes = await he_readImage(he_req.params[0]);
    if (!he_bytes) return he_sendError(he_res, '图片不存在', 404, 404);
    he_res.set('Cache-Control', 'public, max-age=86400, immutable')
      .set('X-Content-Type-Options', 'nosniff').type('image/jpeg').send(he_bytes);
  });
}
// 旧首页书签保留查询参数，统一进入商城。
he_app.get(['/home.html', '/html/home.html'], (he_req, he_res) => {
  const he_query = he_req.originalUrl.indexOf('?');
  he_res.redirect(302, '/index.html' + (he_query < 0 ? '' : he_req.originalUrl.slice(he_query)));
});
he_app.use(he_express.static(he_path.join(he_config.frontendDir, 'html')));
he_app.use(he_express.static(he_config.frontendDir));
he_app.use('/api', he_healthRoutes);
he_app.use('/api/user', he_userRoutes);
he_app.use('/api/admin', he_adminRoutes);
he_app.use('/api/ai', he_aiRoutes);
he_app.use('/api', he_storeRoutes);

he_app.use('/api', (he_req, he_res) => {
  return he_sendError(he_res, '接口不存在', 404, 404);
});

he_app.use((he_error, he_req, he_res, he_next) => {
  if (he_error.type === 'entity.too.large') return he_sendError(he_res, '请求过大，请压缩图片后重试', 413, 413);
  if (he_error.he_status) {
    return he_sendError(he_res, he_error.message, he_error.he_status, he_error.he_status);
  }
  if (he_error.message.includes('FOREIGN KEY constraint failed')) {
    return he_sendError(he_res, '关联记录不存在或该记录仍被其他业务引用', 400, 400);
  }
  if (he_error.message.startsWith('UNIQUE constraint failed')) {
    return he_sendError(he_res, '唯一字段与已有记录重复', 409, 409);
  }
  if (he_error.message.startsWith('CHECK constraint failed')) {
    return he_sendError(he_res, '字段值不满足业务约束，请检查价格或状态', 400, 400);
  }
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
