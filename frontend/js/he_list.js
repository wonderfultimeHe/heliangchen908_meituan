/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-13 | 大模型：GPT-6
 */

const he_listState = {
  category_id: '',
  kw: '',
  sort: 'default',
  page: 1,
  size: 6,
  total: 0,
  items: [],
  grid: localStorage.getItem(he_storageKeys.listLayout) === 'grid',
  categories: [],
  debounceTimer: 0,
  requestId: 0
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
  he_bar.querySelectorAll('[data-cat]').forEach((he_btn) => {
    he_btn.setAttribute('aria-selected', String(he_btn.classList.contains('he_tab_active')));
  });
  const he_activeTab = he_bar.querySelector('.he_tab_active');
  if (he_activeTab) {
    he_bar.scrollLeft = he_activeTab.offsetLeft - he_bar.offsetLeft - (he_bar.clientWidth - he_activeTab.offsetWidth) / 2;
  }
}

function he_renderSortChips() {
  document.querySelectorAll('.he_sort_chip').forEach((he_btn) => {
    he_btn.classList.toggle('he_sort_active', he_btn.dataset.sort === he_listState.sort);
  });
}

function he_renderProducts() {
  const { items: he_list, grid: he_grid } = he_listState;
  const he_stack = document.querySelector('.he_list_results');
  const he_toggle = document.querySelector('.he_view_toggle');
  he_toggle.disabled = !he_list.length;
  he_toggle.setAttribute('aria-pressed', String(he_grid));
  he_toggle.title = he_grid ? '切换到列表' : '切换到双列';
  he_toggle.querySelector('img').src = he_grid ? '/images/he_menu.svg' : '/images/he_grid.svg';
  he_stack.classList.toggle('he_feed_grid', he_grid && he_list.length > 0);
  he_stack.classList.toggle('he_list_stack', !he_grid || !he_list.length);

  if (!he_list.length) {
    he_stack.innerHTML = he_renderEmptyState('附近暂无符合条件的在售商品，试试切换分类或清空关键词', '查看全部商品', './list.html');
    return;
  }

  he_stack.innerHTML = he_grid ? he_productGridHtml(he_list) : he_productListHtml(he_list);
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

  const he_requestId = ++he_listState.requestId;
  const he_path = he_listState.kw ? '/products/search' : '/products';
  const he_data = await he_api(`${he_path}?${he_query.toString()}`);
  if (he_requestId !== he_listState.requestId) return;
  he_listState.total = he_data.total || 0;
  he_listState.items = he_data.list || [];
  he_renderProducts();
  he_renderPagination();
}

async function he_initList() {
  he_renderBottomNav('home');
  he_initScrollHelpers();
  he_readUrlParams();
  he_bindQuickAdd(document.querySelector('.he_list_results'));
  document.querySelector('.he_view_toggle').addEventListener('click', () => {
    he_listState.grid = !he_listState.grid;
    localStorage.setItem(he_storageKeys.listLayout, he_listState.grid ? 'grid' : 'list');
    he_renderProducts();
  });

  const he_input = document.querySelector('.he_search_input');
  if (he_input) he_input.value = he_listState.kw;
  he_renderSortChips();
  if (he_listState.kw) he_recordSearchKeyword(he_listState.kw);
  else he_renderSearchHistory();

  document.querySelector('.he_search_form')?.addEventListener('submit', (he_ev) => {
    he_ev.preventDefault();
    window.clearTimeout(he_listState.debounceTimer);
    he_input.blur();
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

  try {
    he_listState.categories = (await he_api('/categories')) || [];
    he_renderCategoryTabs();
    await he_fetchList();
  } catch (he_err) {
    const he_stack = document.querySelector('.he_list_results');
    if (he_stack) {
      he_stack.innerHTML = he_renderEmptyState(`加载失败：${he_err.message}`, '重新加载', './list.html');
    }
  }
}

document.addEventListener('DOMContentLoaded', he_initList);
