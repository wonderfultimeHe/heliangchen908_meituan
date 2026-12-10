/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */
const express = require('express');
const { he_getHealth } = require('../controllers/he_healthController');

const he_healthRouter = express.Router();

he_healthRouter.get('/health', he_getHealth);

module.exports = he_healthRouter;
