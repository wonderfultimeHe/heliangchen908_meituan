/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-11 | 大模型：Gemini
 */
const { he_query, he_execute } = require('../config/he_db');
const { he_check, he_text, he_integer } = require('../utils/he_validation');
const { he_embedTexts } = require('./he_llm');

const he_stopwords = new Set([
  '可以', '请问', '什么', '怎么', '一下', '的是', '这个', '那个', '是否', '需要',
  '如果', '以及', '我们', '你们', '他们', '一个', '没有', '已经', '进行', '或者',
  '因为', '所以', '但是', '然后', '就是', '还是', '不是', '如何', '哪些', '哪里',
  '多少', '多久', '在哪', '时候', '吗', '呢', '啊', '吧', '了', '的', '是', '在',
  '和', '与', '请'
]);

function he_vector(he_str) {
  const he_counts = Object.create(null);
  const he_tokens = String(he_str || '').toLowerCase().match(/[\p{Script=Han}]+|[a-z0-9]+/gu) || [];
  for (const he_word of he_tokens) {
    if (/^[\p{Script=Han}]+$/u.test(he_word)) {
      if (he_word.length === 1) {
        if (!he_stopwords.has(he_word)) {
          he_counts[he_word] = (he_counts[he_word] || 0) + 1;
        }
        continue;
      }
      for (let he_i = 0; he_i < he_word.length - 1; he_i += 1) {
        const he_term = he_word.slice(he_i, he_i + 2);
        if (!he_stopwords.has(he_term)) {
          he_counts[he_term] = (he_counts[he_term] || 0) + 1;
        }
      }
    } else if (!he_stopwords.has(he_word)) {
      he_counts[he_word] = (he_counts[he_word] || 0) + 1;
    }
  }
  return he_counts;
}

async function he_prepareChunks(he_rawText, he_service, he_signal) {
  const he_parts = [];
  for (let he_start = 0; he_start < he_rawText.length; he_start += 420) {
    const he_excerpt = he_rawText.slice(he_start, he_start + 500);
    he_parts.push({ text: he_excerpt, vector: he_vector(he_excerpt) });
    if (he_start + 500 >= he_rawText.length) break;
  }

  let he_vectorMode = 'sparse';
  if (he_parts.length && he_service?.key && he_service?.embedUrl) {
    try {
      const he_embeddings = await he_embedTexts(
        he_parts.map((he_p) => he_p.text),
        he_service,
        he_signal
      );
      for (let he_i = 0; he_i < he_parts.length; he_i += 1) {
        he_parts[he_i].embedding = he_embeddings[he_i];
      }
      he_vectorMode = 'embedding';
    } catch (he_err) {
      console.warn('[he_rag] Embedding 降级为本地 TF-IDF:', he_err.message);
    }
  }
  return { chunks: he_parts, vectorMode: he_vectorMode };
}

function he_cosineDense(he_a, he_b) {
  let he_dot = 0;
  let he_normA = 0;
  let he_normB = 0;
  for (let he_i = 0; he_i < he_a.length; he_i += 1) {
    const he_va = he_a[he_i];
    const he_vb = he_b[he_i];
    he_dot += he_va * he_vb;
    he_normA += he_va * he_va;
    he_normB += he_vb * he_vb;
  }
  const he_denom = Math.sqrt(he_normA) * Math.sqrt(he_normB);
  return he_denom > 0 ? he_dot / he_denom : 0;
}

function he_buildIdf(he_allChunks) {
  const he_df = Object.create(null);
  const he_total = he_allChunks.length || 1;
  for (const he_chunk of he_allChunks) {
    const he_vec = he_chunk?.vector || {};
    for (const he_term of Object.keys(he_vec)) {
      if (!he_stopwords.has(he_term)) {
        he_df[he_term] = (he_df[he_term] || 0) + 1;
      }
    }
  }
  const he_idf = Object.create(null);
  for (const [he_term, he_count] of Object.entries(he_df)) {
    he_idf[he_term] = Math.log((he_total + 1) / (he_count + 1)) + 1;
  }
  return he_idf;
}

function he_cosineTfIdf(he_queryVec, he_chunkVec, he_idf) {
  let he_dot = 0;
  let he_qNormSq = 0;
  let he_cNormSq = 0;

  for (const [he_term, he_tf] of Object.entries(he_queryVec || {})) {
    if (he_stopwords.has(he_term)) continue;
    const he_w = he_tf * (he_idf[he_term] || 1);
    he_qNormSq += he_w * he_w;
    if (he_chunkVec && Object.hasOwn(he_chunkVec, he_term)) {
      const he_cw = he_chunkVec[he_term] * (he_idf[he_term] || 1);
      he_dot += he_w * he_cw;
    }
  }

  for (const [he_term, he_tf] of Object.entries(he_chunkVec || {})) {
    if (he_stopwords.has(he_term)) continue;
    const he_cw = he_tf * (he_idf[he_term] || 1);
    he_cNormSq += he_cw * he_cw;
  }

  const he_denom = Math.sqrt(he_qNormSq) * Math.sqrt(he_cNormSq);
  return he_denom > 0 ? he_dot / he_denom : 0;
}

function he_parseChunks(he_raw) {
  if (Array.isArray(he_raw)) return he_raw;
  if (typeof he_raw === 'string') {
    try {
      const he_parsed = JSON.parse(he_raw);
      return Array.isArray(he_parsed) ? he_parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function he_listDocuments() {
  const he_rows = await he_query(
    'SELECT id, name, chunks_json, size, status, vector_mode, created_at FROM he_ai_documents ORDER BY id DESC'
  );
  return he_rows.map((he_row) => ({
    id: he_row.id,
    name: he_row.name,
    parts: he_parseChunks(he_row.chunks_json).length,
    size: he_row.size,
    status: he_row.status,
    vector_mode: he_row.vector_mode,
    created_at: he_row.created_at
  }));
}

async function he_createDocument(he_nameRaw, he_contentRaw, he_service, he_signal) {
  const he_name = he_text(he_nameRaw, 'name');
  he_check(/^[^/\\\x00-\x1f]{1,120}\.(txt|md)$/i.test(he_name), '请上传 .txt 或 .md 文本知识文件');
  const he_content = he_text(he_contentRaw, 'content');
  he_check(he_content.length <= 50000, '知识文本长度不能超过 50000 字符');

  const he_prepared = await he_prepareChunks(he_content, he_service, he_signal);
  const he_size = Buffer.byteLength(he_content, 'utf8');

  await he_execute(
    'INSERT INTO he_ai_documents (name, chunks_json, size, status, vector_mode) VALUES (?, ?, ?, ?, ?)',
    [he_name, JSON.stringify(he_prepared.chunks), he_size, 'parsed', he_prepared.vectorMode]
  );
  const [he_created] = await he_query(
    'SELECT id, name, chunks_json, size, status, vector_mode, created_at FROM he_ai_documents ORDER BY id DESC LIMIT 1'
  );
  return {
    id: he_created.id,
    name: he_created.name,
    parts: he_parseChunks(he_created.chunks_json).length,
    size: he_created.size,
    status: he_created.status,
    vector_mode: he_created.vector_mode,
    created_at: he_created.created_at
  };
}

async function he_deleteDocument(he_idRaw) {
  const he_id = he_integer(he_idRaw, 'id');
  const he_changes = await he_execute('DELETE FROM he_ai_documents WHERE id = ?', [he_id]);
  he_check(he_changes > 0, '知识库文档不存在', 404);
  return { id: he_id };
}

async function he_rankDocuments(he_question, he_service, he_signal, he_topK = 3) {
  const he_docs = await he_query(
    'SELECT id, name, chunks_json, vector_mode FROM he_ai_documents ORDER BY id'
  );
  const he_parsedDocs = he_docs.map((he_d) => ({
    ...he_d,
    chunks: he_parseChunks(he_d.chunks_json)
  }));
  const he_allChunks = he_parsedDocs.flatMap((he_d) => he_d.chunks);
  const he_idf = he_buildIdf(he_allChunks);
  const he_querySparse = he_vector(he_question);

  const he_hasAnyDense = he_allChunks.some(
    (he_c) => Array.isArray(he_c?.embedding) && he_c.embedding.length > 0
  );
  let he_queryEmbed = null;
  if (he_hasAnyDense && he_service?.key && he_service?.embedUrl) {
    try {
      const he_res = await he_embedTexts([he_question], he_service, he_signal);
      he_queryEmbed = he_res[0] || null;
    } catch (he_err) {
      console.warn('[he_rag] 提问 Embedding 降级为 TF-IDF:', he_err.message);
    }
  }

  const he_candidates = [];
  for (const he_doc of he_parsedDocs) {
    he_doc.chunks.forEach((he_chunk, he_idx) => {
      const he_denseScore = he_queryEmbed && Array.isArray(he_chunk.embedding)
        ? he_cosineDense(he_queryEmbed, he_chunk.embedding)
        : 0;
      const he_sparseScore = he_cosineTfIdf(he_querySparse, he_chunk.vector, he_idf);
      const he_score = he_denseScore > 0 ? he_denseScore * 0.7 + he_sparseScore * 0.3 : he_sparseScore;
      he_candidates.push({
        docId: he_doc.id,
        docName: he_doc.name,
        chunkIndex: he_idx + 1,
        text: he_chunk.text,
        score: Number(he_score.toFixed(4))
      });
    });
  }

  he_candidates.sort((he_a, he_b) => he_b.score - he_a.score || he_a.docId - he_b.docId);
  return he_candidates.slice(0, he_topK);
}

module.exports = {
  he_vector,
  he_prepareChunks,
  he_listDocuments,
  he_createDocument,
  he_deleteDocument,
  he_rankDocuments
};
