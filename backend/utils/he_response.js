/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

function he_sendSuccess(res, data = null, msg = 'ok', httpStatus = 200) {
  return res.status(httpStatus).json({
    code: 0,
    msg,
    data
  });
}

function he_sendError(res, msg = '请求失败', code = 1, httpStatus = 400, data = null) {
  return res.status(httpStatus).json({
    code,
    msg,
    data
  });
}

module.exports = {
  he_sendSuccess,
  he_sendError
};
