/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
const { he_adminList, he_adminSave, he_adminDelete } = require('../models/he_admin');
const { he_overview } = require('../models/he_stats');
const { he_integer } = require('../utils/he_validation');
const { he_sendSuccess } = require('../utils/he_response');

function he_entityController(he_entity) {
  return {
    async he_list(he_req, he_res) {
      return he_sendSuccess(he_res, await he_adminList(he_entity, he_req.query));
    },
    async he_create(he_req, he_res) {
      return he_sendSuccess(he_res, await he_adminSave(he_entity, he_req.body), 'ok', 201);
    },
    async he_edit(he_req, he_res) {
      const he_id = he_integer(he_req.params.id, 'id');
      return he_sendSuccess(he_res, await he_adminSave(he_entity, he_req.body, he_id));
    },
    async he_remove(he_req, he_res) {
      const he_id = he_integer(he_req.params.id, 'id');
      return he_sendSuccess(he_res, await he_adminDelete(he_entity, he_id, he_req.he_user.id));
    }
  };
}

async function he_stats(he_req, he_res) {
  return he_sendSuccess(he_res, await he_overview());
}

module.exports = { he_entityController, he_stats };
