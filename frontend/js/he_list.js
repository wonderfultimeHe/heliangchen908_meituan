/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

const he_listState = {
  category_id: '',
  kw: '',
  sort: 'default',
  page: 1,
  size: 6,
  total: 0,
  categories: [],
  debounceTimer: 0
};

function he_readUrlParams() {
  const he_params = new URLSearchParams(window.location.search);
  he_listState.category_id = he_params.get('category_id') || '';
  he_listState.kw = he_params.get('kw') || '';
  he_listState.sort = he_params.get('sort') || 'default';
  const he_pageNum = Number(he_params.get('page'));
  he_listState.page = Number.isInteger(he_pageNum) && he_pageNum >= 1 ? he_pageNum : 1;
}

function he_syncUrlParams() {
  const he_params = new URLSearchParams();
  if (he_listState.category_id) he_params.set('category_id', he_listState.category_id);
  if (he_listState.kw) he_params.set('kw', he_listState.kw);
  if (he_listState.sort && he_listState.sort !== 'default') he_params.set('sort', he_listState.sort);
  if (he_listState.page > 1) he_params.set('page', String(he_listState.page));
  const he_qs = he_params.toString();
  window.history.replaceState(null, '', he_qs ? `?${he_qs}` : './list.html');
}

function he_recordSearchKeyword(he_kw) {
  const he_term = String(he_kw || '').trim();
  if (!he_term) return;
  const he_next = [he_term, ...he_getStorageList(he_storageKeys.searchHistory).filter((he_x) => he_x !== he_term)].slice(0, 6);
  he_saveStorageList(he_storageKeys.searchHistory, he_next);
  he_renderSearchHistory();
}

function he_renderSearchHistory() {
  const he_bar = document.querySelector('.he_history_bar');
  if (!he_bar) return;
  const he_items = he_getStorageList(he_storageKeys.searchHistory);
  if (!he_items.length) {
    he_bar.innerHTML = '';
    return;
  }
  he_bar.innerHTML = `
    <span class="he_history_label">最近搜索：</span>
    ${he_items.map((he_term) => `<button type="button" class="he_history_chip" data-history-kw="${he_escapeHtml(he_term)}">${he_escapeHtml(he_term)}</button>`).join('')}
    <button type="button" class="he_history_clear">清空</button>
  `;
}

function he_renderCategoryTabs() {
  const he_bar = document.querySelector('.he_tab_bar');
  if (!he_bar) return;
  const he_tabs = [
    `<button type="button" class="he_tab_btn${!he_listState.category_id ? ' he_tab_active' : ''}" role="tab" data-cat="">全部</button>`,
    ...he_listState.categories.map((he_cat) => {
      const he_active = String(he_cat.id) === String(he_listState.category_id);
      return `<button type="button" class="he_tab_btn${he_active ? ' he_tab_active' : ''}" role="tab" data-cat="${he_cat.id}">${he_escapeHtml(he_cat.name)} (${Number(he_cat.product_count || 0)})</button>`;
    })
  ];
  he_bar.innerHTML = he_tabs.join('');
}

function he_renderSortChips() {
  document.querySelectorAll('.he_sort_chip').forEach((he_btn) => {
    he_btn.classList.toggle('he_sort_active', he_btn.dataset.sort === he_listState.sort);
  });
}

function he_renderProducts(he_list) {
  const he_stack = document.querySelector('.he_list_stack');
  if (!he_stack) return;

  if (!he_list.length) {
    he_stack.innerHTML = he_renderEmptyState('附近暂无符合条件的在售商品，试试切换分类或清空关键词', '查看全部商品', './list.html');
    return;
  }

  he_stack.innerHTML = he_list.map((he_p) => `
    <article class="he_list_card">
      <a href="./detail.html?id=${he_p.id}">
        <img class="he_list_thumb" src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
      </a>
      <div class="he_list_info">
        <div>
          <a class="he_list_title" href="./detail.html?id=${he_p.id}">${he_escapeHtml(he_p.title)}</a>
          <div class="he_list_meta">${he_escapeHtml(he_p.shop)} · ${he_escapeHtml(he_p.category_name || '')}</div>
          <div class="he_list_meta">★ ${Number(he_p.rating || 0).toFixed(1)} · 已售 ${he_p.sales} · ${he_escapeHtml(he_p.address || '')}</div>
        </div>
        <div class="he_list_footer">
          <div class="he_price_group">
            <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_p.price)}</strong>
            ${he_p.original_price > he_p.price ? `<del class="he_price_old">¥${he_formatYuan(he_p.original_price)}</del>` : ''}
          </div>
          <button type="button" class="he_primary_btn" data-add-id="${he_p.id}">加入购物车</button>
        </div>
      </div>
    </article>
  `).join('');
}

function he_renderPagination() {
  const he_pag = document.querySelector('.he_pagination');
  if (!he_pag) return;

  const he_totalPages = Math.max(1, Math.ceil(he_listState.total / he_listState.size));
  if (he_listState.total === 0) {
    he_pag.innerHTML = '';
    return;
  }

  const he_pageButtons = [];
  for (let he_i = 1; he_i <= he_totalPages; he_i += 1) {
    he_pageButtons.push(`<button type="button" class="he_page_btn${he_i === he_listState.page ? ' he_page_current' : ''}" data-page="${he_i}">${he_i}</button>`);
  }

  he_pag.innerHTML = `
    <button type="button" class="he_page_btn" data-page="${he_listState.page - 1}"${he_listState.page <= 1 ? ' disabled' : ''}>上一页</button>
    ${he_pageButtons.join('')}
    <button type="button" class="he_page_btn" data-page="${he_listState.page + 1}"${he_listState.page >= he_totalPages ? ' disabled' : ''}>下一页</button>
    <span class="he_page_summary">共 ${he_listState.total} 条</span>
  `;
}

async function he_fetchList() {
  he_syncUrlParams();
  const he_query = new URLSearchParams({
    page: String(he_listState.page),
    size: String(he_listState.size),
    sort: he_listState.sort
  });
  if (he_listState.category_id) he_query.set('category_id', he_listState.category_id);
  if (he_listState.kw) he_query.set('kw', he_listState.kw);

  const he_data = await he_api(`/products?${he_query.toString()}`);
  he_listState.total = he_data.total || 0;
  he_renderProducts(he_data.list || []);
  he_renderPagination();
}

async function he_initList() {
  he_renderBottomNav('list');
  he_initScrollHelpers();
  he_renderUserBadge('.he_user_badge');
  he_readUrlParams();

  const he_input = document.querySelector('.he_search_input');
  if (he_input) he_input.value = he_listState.kw;
  he_renderSortChips();
  he_renderSearchHistory();

  document.querySelector('.he_search_form')?.addEventListener('submit', (he_ev) => {
    he_ev.preventDefault();
    he_listState.kw = he_input ? he_input.value.trim() : '';
    he_listState.page = 1;
    he_recordSearchKeyword(he_listState.kw);
    he_fetchList().catch((he_err) => he_toast(he_err.message));
  });

  he_input?.addEventListener('input', () => {
    window.clearTimeout(he_listState.debounceTimer);
    he_listState.debounceTimer = window.setTimeout(() => {
      he_listState.kw = he_input.value.trim();
      he_listState.page = 1;
      he_fetchList().catch((he_err) => he_toast(he_err.message));
    }, 300);
  });

  document.querySelector('.he_history_bar')?.addEventListener('click', (he_ev) => {
    const he_chip = he_ev.target.closest('[data-history-kw]');
    if (he_chip) {
      he_listState.kw = he_chip.dataset.historyKw;
      he_listState.page = 1;
      if (he_input) he_input.value = he_listState.kw;
      he_fetchList().catch((he_err) => he_toast(he_err.message));
      return;
    }
    if (he_ev.target.closest('.he_history_clear')) {
      he_saveStorageList(he_storageKeys.searchHistory, []);
      he_renderSearchHistory();
    }
  });

  document.querySelector('.he_tab_bar')?.addEventListener('click', (he_ev) => {
    const he_tab = he_ev.target.closest('[data-cat]');
    if (!he_tab) return;
    he_listState.category_id = he_tab.dataset.cat;
    he_listState.page = 1;
    he_renderCategoryTabs();
    he_fetchList().catch((he_err) => he_toast(he_err.message));
  });

  document.querySelector('.he_sort_bar')?.addEventListener('click', (he_ev) => {
    const he_chip = he_ev.target.closest('[data-sort]');
    if (!he_chip) return;
    he_listState.sort = he_chip.dataset.sort;
    he_listState.page = 1;
    he_renderSortChips();
    he_fetchList().catch((he_err) => he_toast(he_err.message));
  });

  document.querySelector('.he_pagination')?.addEventListener('click', (he_ev) => {
    const he_btn = he_ev.target.closest('[data-page]');
    if (!he_btn || he_btn.disabled) return;
    he_listState.page = Number(he_btn.dataset.page);
    he_fetchList()
      .then(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      .catch((he_err) => he_toast(he_err.message));
  });

  document.querySelector('.he_list_stack')?.addEventListener('click', async (he_ev) => {
    const he_addBtn = he_ev.target.closest('[data-add-id]');
    if (!he_addBtn) return;
    he_addBtn.disabled = true;
    try {
      await he_api('/cart', { method: 'POST', body: { product_id: Number(he_addBtn.dataset.addId), qty: 1 } });
      he_toast('已加入购物车');
    } catch (he_err) {
      he_toast(he_err.message);
    } finally {
      he_addBtn.disabled = false;
    }
  });

  try {
    he_listState.categories = (await he_api('/categories')) || [];
    he_renderCategoryTabs();
    await he_fetchList();
  } catch (he_err) {
    const he_stack = document.querySelector('.he_list_stack');
    if (he_stack) {
      he_stack.innerHTML = he_renderEmptyState(`加载失败：${he_err.message}`, '重新加载', './list.html');
    }
  }
}

document.addEventListener('DOMContentLoaded', he_initList);
