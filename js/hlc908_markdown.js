(function () {
  function hlc908_appendInline(hlc908_parent, hlc908_text, hlc908_options) {
    const hlc908_pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[(\d+)\])/g;
    let hlc908_last = 0;
    let hlc908_match;

    while ((hlc908_match = hlc908_pattern.exec(hlc908_text)) !== null) {
      if (hlc908_match.index > hlc908_last) {
        hlc908_parent.append(document.createTextNode(hlc908_text.slice(hlc908_last, hlc908_match.index)));
      }
      const hlc908_token = hlc908_match[0];
      if (hlc908_token.startsWith('`') && hlc908_token.endsWith('`')) {
        const hlc908_code = document.createElement('code');
        hlc908_code.className = 'hlc908_inline_code';
        hlc908_code.textContent = hlc908_token.slice(1, -1);
        hlc908_parent.append(hlc908_code);
      } else if (hlc908_token.startsWith('**') && hlc908_token.endsWith('**')) {
        const hlc908_strong = document.createElement('strong');
        hlc908_strong.textContent = hlc908_token.slice(2, -2);
        hlc908_parent.append(hlc908_strong);
      } else if (hlc908_match[2] && typeof hlc908_options?.onCite === 'function') {
        const hlc908_num = Number(hlc908_match[2]);
        const hlc908_btn = document.createElement('button');
        hlc908_btn.type = 'button';
        hlc908_btn.className = 'hlc908_cite_badge_btn';
        hlc908_btn.dataset.cite = String(hlc908_num);
        hlc908_btn.textContent = hlc908_token;
        hlc908_btn.addEventListener('click', () => hlc908_options.onCite(hlc908_num));
        hlc908_parent.append(hlc908_btn);
      } else {
        hlc908_parent.append(document.createTextNode(hlc908_token));
      }
      hlc908_last = hlc908_pattern.lastIndex;
    }

    if (hlc908_last < hlc908_text.length) {
      hlc908_parent.append(document.createTextNode(hlc908_text.slice(hlc908_last)));
    }
  }

  function hlc908_renderTextBlock(hlc908_container, hlc908_blockText, hlc908_options) {
    const hlc908_lines = hlc908_blockText.split(/\r?\n/);
    let hlc908_i = 0;

    while (hlc908_i < hlc908_lines.length) {
      const hlc908_line = hlc908_lines[hlc908_i];
      if (!hlc908_line.trim()) {
        hlc908_i += 1;
        continue;
      }

      const hlc908_heading = hlc908_line.match(/^(#{1,3})\s+(.+)$/);
      if (hlc908_heading) {
        const hlc908_level = Math.min(4, hlc908_heading[1].length + 2);
        const hlc908_el = document.createElement('h' + hlc908_level);
        hlc908_el.className = 'hlc908_md_heading';
        hlc908_appendInline(hlc908_el, hlc908_heading[2].trim(), hlc908_options);
        hlc908_container.append(hlc908_el);
        hlc908_i += 1;
        continue;
      }

      if (/^\s*[-*]\s+/.test(hlc908_line)) {
        const hlc908_ul = document.createElement('ul');
        hlc908_ul.className = 'hlc908_md_list';
        while (hlc908_i < hlc908_lines.length && /^\s*[-*]\s+/.test(hlc908_lines[hlc908_i])) {
          const hlc908_li = document.createElement('li');
          hlc908_appendInline(hlc908_li, hlc908_lines[hlc908_i].replace(/^\s*[-*]\s+/, ''), hlc908_options);
          hlc908_ul.append(hlc908_li);
          hlc908_i += 1;
        }
        hlc908_container.append(hlc908_ul);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(hlc908_line)) {
        const hlc908_ol = document.createElement('ol');
        hlc908_ol.className = 'hlc908_md_list';
        while (hlc908_i < hlc908_lines.length && /^\s*\d+\.\s+/.test(hlc908_lines[hlc908_i])) {
          const hlc908_li = document.createElement('li');
          hlc908_appendInline(hlc908_li, hlc908_lines[hlc908_i].replace(/^\s*\d+\.\s+/, ''), hlc908_options);
          hlc908_ol.append(hlc908_li);
          hlc908_i += 1;
        }
        hlc908_container.append(hlc908_ol);
        continue;
      }

      if (/^\s*>\s?/.test(hlc908_line)) {
        const hlc908_quote = document.createElement('blockquote');
        hlc908_quote.className = 'hlc908_md_quote';
        const hlc908_parts = [];
        while (hlc908_i < hlc908_lines.length && /^\s*>\s?/.test(hlc908_lines[hlc908_i])) {
          hlc908_parts.push(hlc908_lines[hlc908_i].replace(/^\s*>\s?/, ''));
          hlc908_i += 1;
        }
        hlc908_appendInline(hlc908_quote, hlc908_parts.join(' '), hlc908_options);
        hlc908_container.append(hlc908_quote);
        continue;
      }

      const hlc908_paraLines = [];
      while (
        hlc908_i < hlc908_lines.length &&
        hlc908_lines[hlc908_i].trim() &&
        !/^(#{1,3})\s+/.test(hlc908_lines[hlc908_i]) &&
        !/^\s*[-*]\s+/.test(hlc908_lines[hlc908_i]) &&
        !/^\s*\d+\.\s+/.test(hlc908_lines[hlc908_i]) &&
        !/^\s*>\s?/.test(hlc908_lines[hlc908_i])
      ) {
        hlc908_paraLines.push(hlc908_lines[hlc908_i]);
        hlc908_i += 1;
      }

      const hlc908_p = document.createElement('p');
      hlc908_p.className = 'hlc908_md_para';
      hlc908_paraLines.forEach((hlc908_pl, hlc908_idx) => {
        if (hlc908_idx > 0) hlc908_p.append(document.createElement('br'));
        hlc908_appendInline(hlc908_p, hlc908_pl, hlc908_options);
      });
      hlc908_container.append(hlc908_p);
    }
  }

  window.hlc908_renderMarkdown = function hlc908_renderMarkdown(hlc908_container, hlc908_markdown, hlc908_options = {}) {
    hlc908_container.replaceChildren();
    const hlc908_text = String(hlc908_markdown || '').trim();
    if (!hlc908_text) return;

    const hlc908_fence = /```([A-Za-z0-9_-]*)\r?\n?([\s\S]*?)```/g;
    let hlc908_last = 0;
    let hlc908_match;

    while ((hlc908_match = hlc908_fence.exec(hlc908_text)) !== null) {
      if (hlc908_match.index > hlc908_last) {
        hlc908_renderTextBlock(hlc908_container, hlc908_text.slice(hlc908_last, hlc908_match.index), hlc908_options);
      }
      const hlc908_pre = document.createElement('pre');
      hlc908_pre.className = 'hlc908_code_block';
      const hlc908_code = document.createElement('code');
      if (hlc908_match[1]) hlc908_code.dataset.lang = hlc908_match[1];
      hlc908_code.textContent = hlc908_match[2].replace(/\n$/, '');
      hlc908_pre.append(hlc908_code);
      hlc908_container.append(hlc908_pre);
      hlc908_last = hlc908_fence.lastIndex;
    }

    if (hlc908_last < hlc908_text.length) {
      hlc908_renderTextBlock(hlc908_container, hlc908_text.slice(hlc908_last), hlc908_options);
    }
  };
})();
