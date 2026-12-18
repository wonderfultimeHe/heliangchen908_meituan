const hlc908_listState = {
  category_id: '',
  kw: '',
  sort: 'default',
  page: 1,
  size: 6,
  total: 0,
  items: [],
  grid: localStorage.getItem(hlc908_storageKeys.listLayout) === 'grid',
  categories: [],
  debounceTimer: 0,
  requestId: 0
};

function hlc908_readUrlParams() {
  const hlc908_params = new URLSearchParams(window.location.search);
  hlc908_listState.category_id = hlc908_params.get('category_id') || '';
  hlc908_listState.kw = hlc908_params.get('kw') || '';
  hlc908_listState.sort = hlc908_params.get('sort') || 'default';
  const hlc908_pageNum = Number(hlc908_params.get('page'));
  hlc908_listState.page = Number.isInteger(hlc908_pageNum) && hlc908_pageNum >= 1 ? hlc908_pageNum : 1;
}

function hlc908_syncUrlParams() {
  const hlc908_params = new URLSearchParams();
  if (hlc908_listState.category_id) hlc908_params.set('category_id', hlc908_listState.category_id);
  if (hlc908_listState.kw) hlc908_params.set('kw', hlc908_listState.kw);
  if (hlc908_listState.sort && hlc908_listState.sort !== 'default') hlc908_params.set('sort', hlc908_listState.sort);
  if (hlc908_listState.page > 1) hlc908_params.set('page', String(hlc908_listState.page));
  const hlc908_qs = hlc908_params.toString();
  window.history.replaceState(null, '', hlc908_qs ? `?${hlc908_qs}` : './list.html');
}

function hlc908_recordSearchKeyword(hlc908_kw) {
  const hlc908_term = String(hlc908_kw || '').trim();
  if (!hlc908_term) return;
  const hlc908_next = [hlc908_term, ...hlc908_getStorageList(hlc908_storageKeys.searchHistory).filter((hlc908_x) => hlc908_x !== hlc908_term)].slice(0, 6);
  hlc908_saveStorageList(hlc908_storageKeys.searchHistory, hlc908_next);
  hlc908_renderSearchHistory();
}

function hlc908_renderSearchHistory() {
  const hlc908_bar = document.querySelector('.hlc908_history_bar');
  if (!hlc908_bar) return;
  const hlc908_items = hlc908_getStorageList(hlc908_storageKeys.searchHistory);
  if (!hlc908_items.length) {
    hlc908_bar.innerHTML = '';
    return;
  }
  hlc908_bar.innerHTML = `
    <span class="hlc908_history_label">最近搜索：</span>
    ${hlc908_items.map((hlc908_term) => `<button type="button" class="hlc908_history_chip" data-history-kw="${hlc908_escapeHtml(hlc908_term)}">${hlc908_escapeHtml(hlc908_term)}</button>`).join('')}
    <button type="button" class="hlc908_history_clear">清空</button>
  `;
}

function hlc908_renderCategoryTabs() {
  const hlc908_bar = document.querySelector('.hlc908_tab_bar');
  if (!hlc908_bar) return;
  const hlc908_tabs = [
    `<button type="button" class="hlc908_tab_btn${!hlc908_listState.category_id ? ' hlc908_tab_active' : ''}" role="tab" data-cat="">全部</button>`,
    ...hlc908_listState.categories.map((hlc908_cat) => {
      const hlc908_active = String(hlc908_cat.id) === String(hlc908_listState.category_id);
      return `<button type="button" class="hlc908_tab_btn${hlc908_active ? ' hlc908_tab_active' : ''}" role="tab" data-cat="${hlc908_cat.id}">${hlc908_escapeHtml(hlc908_cat.name)} (${Number(hlc908_cat.product_count || 0)})</button>`;
    })
  ];
  hlc908_bar.innerHTML = hlc908_tabs.join('');
  hlc908_bar.querySelectorAll('[data-cat]').forEach((hlc908_btn) => {
    hlc908_btn.setAttribute('aria-selected', String(hlc908_btn.classList.contains('hlc908_tab_active')));
  });
  const hlc908_activeTab = hlc908_bar.querySelector('.hlc908_tab_active');
  if (hlc908_activeTab) {
    hlc908_bar.scrollLeft = hlc908_activeTab.offsetLeft - hlc908_bar.offsetLeft - (hlc908_bar.clientWidth - hlc908_activeTab.offsetWidth) / 2;
  }
}

function hlc908_renderSortChips() {
  document.querySelectorAll('.hlc908_sort_chip').forEach((hlc908_btn) => {
    hlc908_btn.classList.toggle('hlc908_sort_active', hlc908_btn.dataset.sort === hlc908_listState.sort);
  });
}

function hlc908_renderProducts() {
  const { items: hlc908_list, grid: hlc908_grid } = hlc908_listState;
  const hlc908_stack = document.querySelector('.hlc908_list_results');
  const hlc908_toggle = document.querySelector('.hlc908_view_toggle');
  hlc908_toggle.disabled = !hlc908_list.length;
  hlc908_toggle.setAttribute('aria-pressed', String(hlc908_grid));
  hlc908_toggle.title = hlc908_grid ? '切换到列表' : '切换到双列';
  hlc908_toggle.querySelector('img').src = hlc908_grid ? './images/hlc908_menu.svg' : './images/hlc908_grid.svg';
  hlc908_stack.classList.toggle('hlc908_feed_grid', hlc908_grid && hlc908_list.length > 0);
  hlc908_stack.classList.toggle('hlc908_list_stack', !hlc908_grid || !hlc908_list.length);

  if (!hlc908_list.length) {
    hlc908_stack.innerHTML = hlc908_renderEmptyState('附近暂无符合条件的在售商品，试试切换分类或清空关键词', '查看全部商品', './list.html');
    return;
  }

  hlc908_stack.innerHTML = hlc908_grid ? hlc908_productGridHtml(hlc908_list) : hlc908_productListHtml(hlc908_list);
}

function hlc908_renderPagination() {
  const hlc908_pag = document.querySelector('.hlc908_pagination');
  if (!hlc908_pag) return;

  const hlc908_totalPages = Math.max(1, Math.ceil(hlc908_listState.total / hlc908_listState.size));
  if (hlc908_listState.total === 0) {
    hlc908_pag.innerHTML = '';
    return;
  }

  const hlc908_pageButtons = [];
  for (let hlc908_i = 1; hlc908_i <= hlc908_totalPages; hlc908_i += 1) {
    hlc908_pageButtons.push(`<button type="button" class="hlc908_page_btn${hlc908_i === hlc908_listState.page ? ' hlc908_page_current' : ''}" data-page="${hlc908_i}">${hlc908_i}</button>`);
  }

  hlc908_pag.innerHTML = `
    <button type="button" class="hlc908_page_btn" data-page="${hlc908_listState.page - 1}"${hlc908_listState.page <= 1 ? ' disabled' : ''}>上一页</button>
    ${hlc908_pageButtons.join('')}
    <button type="button" class="hlc908_page_btn" data-page="${hlc908_listState.page + 1}"${hlc908_listState.page >= hlc908_totalPages ? ' disabled' : ''}>下一页</button>
    <span class="hlc908_page_summary">共 ${hlc908_listState.total} 条</span>
  `;
}

async function hlc908_fetchList() {
  hlc908_syncUrlParams();
  const hlc908_query = new URLSearchParams({
    page: String(hlc908_listState.page),
    size: String(hlc908_listState.size),
    sort: hlc908_listState.sort
  });
  if (hlc908_listState.category_id) hlc908_query.set('category_id', hlc908_listState.category_id);
  if (hlc908_listState.kw) hlc908_query.set('kw', hlc908_listState.kw);

  const hlc908_requestId = ++hlc908_listState.requestId;
  const hlc908_path = hlc908_listState.kw ? '/products/search' : '/products';
  const hlc908_data = await hlc908_api(`${hlc908_path}?${hlc908_query.toString()}`);
  if (hlc908_requestId !== hlc908_listState.requestId) return;
  hlc908_listState.total = hlc908_data.total || 0;
  hlc908_listState.items = hlc908_data.list || [];
  hlc908_renderProducts();
  hlc908_renderPagination();
}

async function hlc908_initList() {
  hlc908_renderBottomNav('home');
  hlc908_initScrollHelpers();
  hlc908_readUrlParams();
  hlc908_bindQuickAdd(document.querySelector('.hlc908_list_results'));
  document.querySelector('.hlc908_view_toggle').addEventListener('click', () => {
    hlc908_listState.grid = !hlc908_listState.grid;
    localStorage.setItem(hlc908_storageKeys.listLayout, hlc908_listState.grid ? 'grid' : 'list');
    hlc908_renderProducts();
  });

  const hlc908_input = document.querySelector('.hlc908_search_input');
  if (hlc908_input) hlc908_input.value = hlc908_listState.kw;
  hlc908_renderSortChips();
  if (hlc908_listState.kw) hlc908_recordSearchKeyword(hlc908_listState.kw);
  else hlc908_renderSearchHistory();

  document.querySelector('.hlc908_search_form')?.addEventListener('submit', (hlc908_ev) => {
    hlc908_ev.preventDefault();
    window.clearTimeout(hlc908_listState.debounceTimer);
    hlc908_input.blur();
    hlc908_listState.kw = hlc908_input ? hlc908_input.value.trim() : '';
    hlc908_listState.page = 1;
    hlc908_recordSearchKeyword(hlc908_listState.kw);
    hlc908_fetchList().catch((hlc908_err) => hlc908_toast(hlc908_err.message));
  });

  hlc908_input?.addEventListener('input', () => {
    window.clearTimeout(hlc908_listState.debounceTimer);
    hlc908_listState.debounceTimer = window.setTimeout(() => {
      hlc908_listState.kw = hlc908_input.value.trim();
      hlc908_listState.page = 1;
      hlc908_fetchList().catch((hlc908_err) => hlc908_toast(hlc908_err.message));
    }, 300);
  });

  document.querySelector('.hlc908_history_bar')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_chip = hlc908_ev.target.closest('[data-history-kw]');
    if (hlc908_chip) {
      hlc908_listState.kw = hlc908_chip.dataset.historyKw;
      hlc908_listState.page = 1;
      if (hlc908_input) hlc908_input.value = hlc908_listState.kw;
      hlc908_fetchList().catch((hlc908_err) => hlc908_toast(hlc908_err.message));
      return;
    }
    if (hlc908_ev.target.closest('.hlc908_history_clear')) {
      hlc908_saveStorageList(hlc908_storageKeys.searchHistory, []);
      hlc908_renderSearchHistory();
    }
  });

  document.querySelector('.hlc908_tab_bar')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_tab = hlc908_ev.target.closest('[data-cat]');
    if (!hlc908_tab) return;
    hlc908_listState.category_id = hlc908_tab.dataset.cat;
    hlc908_listState.page = 1;
    hlc908_renderCategoryTabs();
    hlc908_fetchList().catch((hlc908_err) => hlc908_toast(hlc908_err.message));
  });

  document.querySelector('.hlc908_sort_bar')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_chip = hlc908_ev.target.closest('[data-sort]');
    if (!hlc908_chip) return;
    hlc908_listState.sort = hlc908_chip.dataset.sort;
    hlc908_listState.page = 1;
    hlc908_renderSortChips();
    hlc908_fetchList().catch((hlc908_err) => hlc908_toast(hlc908_err.message));
  });

  document.querySelector('.hlc908_pagination')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_btn = hlc908_ev.target.closest('[data-page]');
    if (!hlc908_btn || hlc908_btn.disabled) return;
    hlc908_listState.page = Number(hlc908_btn.dataset.page);
    hlc908_fetchList()
      .then(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
      .catch((hlc908_err) => hlc908_toast(hlc908_err.message));
  });

  try {
    hlc908_listState.categories = (await hlc908_api('/categories')) || [];
    hlc908_renderCategoryTabs();
    await hlc908_fetchList();
  } catch (hlc908_err) {
    const hlc908_stack = document.querySelector('.hlc908_list_results');
    if (hlc908_stack) {
      hlc908_stack.innerHTML = hlc908_renderEmptyState(`加载失败：${hlc908_err.message}`, '重新加载', './list.html');
    }
  }
}

document.addEventListener('DOMContentLoaded', hlc908_initList);
