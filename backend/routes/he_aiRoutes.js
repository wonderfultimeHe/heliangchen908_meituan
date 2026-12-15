/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-15 | 大模型：GPT-6
 */
const he_express = require('express');
const { he_requireAuth } = require('../middlewares/he_authMiddleware');
const { he_economy } = require('../config/he_cloud');
const {
  he_getAiConfig,
  he_getSessions,
  he_postSession,
  he_putSession,
  he_removeSession,
  he_getSessionMessages,
  he_postChat,
  he_getDocuments,
  he_postDocument,
  he_removeDocument,
  he_postRag,
  he_postReview,
  he_getRuns
} = require('../controllers/he_aiController');

const he_aiRouter = he_express.Router();

he_aiRouter.get('/config', he_getAiConfig);
he_aiRouter.get('/sessions', he_getSessions);
he_aiRouter.post('/sessions', he_postSession);
he_aiRouter.put('/sessions/:id', he_putSession);
he_aiRouter.delete('/sessions/:id', he_removeSession);
he_aiRouter.get('/sessions/:id/messages', he_getSessionMessages);
he_aiRouter.post('/chat', (he_req, he_res, he_next) => {
  if (he_economy && he_req.body?.cloud === true) return he_requireAuth(he_req, he_res, he_next);
  return he_next();
}, he_postChat);

he_aiRouter.get('/documents', he_getDocuments);
he_aiRouter.post('/documents', he_postDocument);
he_aiRouter.delete('/documents/:id', he_removeDocument);
he_aiRouter.post('/rag', he_postRag);

he_aiRouter.post('/review', he_postReview);
he_aiRouter.get('/runs', he_getRuns);

module.exports = he_aiRouter;
