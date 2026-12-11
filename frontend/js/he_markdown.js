/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-11 | 大模型：Gemini
 */

(function () {
  function he_appendInline(he_parent, he_text, he_options) {
    const he_pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[(\d+)\])/g;
    let he_last = 0;
    let he_match;

    while ((he_match = he_pattern.exec(he_text)) !== null) {
      if (he_match.index > he_last) {
        he_parent.append(document.createTextNode(he_text.slice(he_last, he_match.index)));
      }
      const he_token = he_match[0];
      if (he_token.startsWith('`') && he_token.endsWith('`')) {
        const he_code = document.createElement('code');
        he_code.className = 'he_inline_code';
        he_code.textContent = he_token.slice(1, -1);
        he_parent.append(he_code);
      } else if (he_token.startsWith('**') && he_token.endsWith('**')) {
        const he_strong = document.createElement('strong');
        he_strong.textContent = he_token.slice(2, -2);
        he_parent.append(he_strong);
      } else if (he_match[2] && typeof he_options?.onCite === 'function') {
        const he_num = Number(he_match[2]);
        const he_btn = document.createElement('button');
        he_btn.type = 'button';
        he_btn.className = 'he_cite_badge_btn';
        he_btn.dataset.cite = String(he_num);
        he_btn.textContent = he_token;
        he_btn.addEventListener('click', () => he_options.onCite(he_num));
        he_parent.append(he_btn);
      } else {
        he_parent.append(document.createTextNode(he_token));
      }
      he_last = he_pattern.lastIndex;
    }

    if (he_last < he_text.length) {
      he_parent.append(document.createTextNode(he_text.slice(he_last)));
    }
  }

  function he_renderTextBlock(he_container, he_blockText, he_options) {
    const he_lines = he_blockText.split(/\r?\n/);
    let he_i = 0;

    while (he_i < he_lines.length) {
      const he_line = he_lines[he_i];
      if (!he_line.trim()) {
        he_i += 1;
        continue;
      }

      const he_heading = he_line.match(/^(#{1,3})\s+(.+)$/);
      if (he_heading) {
        const he_level = Math.min(4, he_heading[1].length + 2);
        const he_el = document.createElement('h' + he_level);
        he_el.className = 'he_md_heading';
        he_appendInline(he_el, he_heading[2].trim(), he_options);
        he_container.append(he_el);
        he_i += 1;
        continue;
      }

      if (/^\s*[-*]\s+/.test(he_line)) {
        const he_ul = document.createElement('ul');
        he_ul.className = 'he_md_list';
        while (he_i < he_lines.length && /^\s*[-*]\s+/.test(he_lines[he_i])) {
          const he_li = document.createElement('li');
          he_appendInline(he_li, he_lines[he_i].replace(/^\s*[-*]\s+/, ''), he_options);
          he_ul.append(he_li);
          he_i += 1;
        }
        he_container.append(he_ul);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(he_line)) {
        const he_ol = document.createElement('ol');
        he_ol.className = 'he_md_list';
        while (he_i < he_lines.length && /^\s*\d+\.\s+/.test(he_lines[he_i])) {
          const he_li = document.createElement('li');
          he_appendInline(he_li, he_lines[he_i].replace(/^\s*\d+\.\s+/, ''), he_options);
          he_ol.append(he_li);
          he_i += 1;
        }
        he_container.append(he_ol);
        continue;
      }

      if (/^\s*>\s?/.test(he_line)) {
        const he_quote = document.createElement('blockquote');
        he_quote.className = 'he_md_quote';
        const he_parts = [];
        while (he_i < he_lines.length && /^\s*>\s?/.test(he_lines[he_i])) {
          he_parts.push(he_lines[he_i].replace(/^\s*>\s?/, ''));
          he_i += 1;
        }
        he_appendInline(he_quote, he_parts.join(' '), he_options);
        he_container.append(he_quote);
        continue;
      }

      const he_paraLines = [];
      while (
        he_i < he_lines.length &&
        he_lines[he_i].trim() &&
        !/^(#{1,3})\s+/.test(he_lines[he_i]) &&
        !/^\s*[-*]\s+/.test(he_lines[he_i]) &&
        !/^\s*\d+\.\s+/.test(he_lines[he_i]) &&
        !/^\s*>\s?/.test(he_lines[he_i])
      ) {
        he_paraLines.push(he_lines[he_i]);
        he_i += 1;
      }

      const he_p = document.createElement('p');
      he_p.className = 'he_md_para';
      he_paraLines.forEach((he_pl, he_idx) => {
        if (he_idx > 0) he_p.append(document.createElement('br'));
        he_appendInline(he_p, he_pl, he_options);
      });
      he_container.append(he_p);
    }
  }

  window.he_renderMarkdown = function he_renderMarkdown(he_container, he_markdown, he_options = {}) {
    he_container.replaceChildren();
    const he_text = String(he_markdown || '').trim();
    if (!he_text) return;

    const he_fence = /```([A-Za-z0-9_-]*)\r?\n?([\s\S]*?)```/g;
    let he_last = 0;
    let he_match;

    while ((he_match = he_fence.exec(he_text)) !== null) {
      if (he_match.index > he_last) {
        he_renderTextBlock(he_container, he_text.slice(he_last, he_match.index), he_options);
      }
      const he_pre = document.createElement('pre');
      he_pre.className = 'he_code_block';
      const he_code = document.createElement('code');
      if (he_match[1]) he_code.dataset.lang = he_match[1];
      he_code.textContent = he_match[2].replace(/\n$/, '');
      he_pre.append(he_code);
      he_container.append(he_pre);
      he_last = he_fence.lastIndex;
    }

    if (he_last < he_text.length) {
      he_renderTextBlock(he_container, he_text.slice(he_last), he_options);
    }
  };
})();
