/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-11 | 大模型：gpt-6.2-sol
 */

const he_storageKeys = {
  token: 'he_mt_token',
  user: 'he_mt_user',
  place: 'he_mt_place',
  favorites: 'he_mt_favorites',
  history: 'he_mt_history',
  searchHistory: 'he_mt_search_history'
};

let he_toastTimer = 0;

function he_escapeHtml(he_value) {
  return String(he_value ?? '').replace(/[&<>"']/g, (he_ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[he_ch]));
}

function he_formatYuan(he_yuan) {
  const he_num = Number(he_yuan || 0);
  return Number.isInteger(he_num) ? String(he_num) : Number(he_num.toFixed(2)).toString();
}

function he_formatCents(he_cents) {
  return he_formatYuan(Number(he_cents || 0) / 100);
}

function he_imgSrc(he_filename) {
  if (!he_filename) return '/images/rice.png';
  if (he_filename.startsWith('/')) return he_filename;
  return `/images/${encodeURIComponent(he_filename)}`;
}

function he_getToken() {
  return localStorage.getItem(he_storageKeys.token) || '';
}

function he_getUser() {
  try {
    const he_raw = localStorage.getItem(he_storageKeys.user);
    return he_raw ? JSON.parse(he_raw) : null;
  } catch (he_err) {
    console.error('[he_storage_error]', he_err);
    return null;
  }
}

function he_setAuth(he_token, he_user) {
  localStorage.setItem(he_storageKeys.token, he_token || '');
  localStorage.setItem(he_storageKeys.user, JSON.stringify(he_user || null));
}

function he_clearAuth() {
  localStorage.removeItem(he_storageKeys.token);
  localStorage.removeItem(he_storageKeys.user);
}

function he_getStorageList(he_key) {
  try {
    const he_raw = localStorage.getItem(he_key);
    const he_parsed = he_raw ? JSON.parse(he_raw) : [];
    return Array.isArray(he_parsed) ? he_parsed : [];
  } catch (he_err) {
    console.error('[he_storage_error]', he_err);
    return [];
  }
}

function he_saveStorageList(he_key, he_list) {
  localStorage.setItem(he_key, JSON.stringify(he_list));
}

function he_getPlace() {
  return localStorage.getItem(he_storageKeys.place) || '大连东软信息学院(软件园校区)';
}

function he_setPlace(he_place) {
  localStorage.setItem(he_storageKeys.place, String(he_place || '').trim() || '大连东软信息学院(软件园校区)');
}

function he_ensureToastEl() {
  let he_el = document.querySelector('.he_toast');
  if (!he_el) {
    he_el = document.createElement('aside');
    he_el.className = 'he_toast';
    he_el.setAttribute('role', 'status');
    document.body.appendChild(he_el);
  }
  return he_el;
}

function he_toast(he_message) {
  const he_el = he_ensureToastEl();
  he_el.textContent = he_message;
  he_el.classList.add('he_toast_show');
  window.clearTimeout(he_toastTimer);
  he_toastTimer = window.setTimeout(() => {
    he_el.classList.remove('he_toast_show');
  }, 2200);
}

async function he_api(he_endpoint, he_options = {}) {
  const he_method = (he_options.method || 'GET').toUpperCase();
  const he_headers = { 'Content-Type': 'application/json', ...(he_options.headers || {}) };
  const he_token = he_getToken();
  if (he_token) {
    he_headers.Authorization = `Bearer ${he_token}`;
  }

  const he_fetchOpts = { method: he_method, headers: he_headers };
  if (he_options.body !== undefined) {
    he_fetchOpts.body = typeof he_options.body === 'string' ? he_options.body : JSON.stringify(he_options.body);
  }

  try {
    const he_response = await fetch(`/api${he_endpoint}`, he_fetchOpts);
    const he_payload = await he_response.json();
    console.log(`[he_api] ${he_method} /api${he_endpoint}:`, he_payload);

    if (he_response.status === 401 || he_payload.code === 401) {
      he_clearAuth();
      he_toast('请先登录后操作');
      if (he_options.redirectOn401 !== false) {
        const he_back = encodeURIComponent(window.location.pathname + window.location.search);
        window.setTimeout(() => {
          window.location.href = `/login.html?redirect=${he_back}`;
        }, 650);
      }
      throw Object.assign(new Error(he_payload.msg || '未登录或登录已过期'), { he_status: 401 });
    }

    if (!he_response.ok || he_payload.code !== 0) {
      throw Object.assign(new Error(he_payload.msg || `请求失败 (${he_response.status})`), {
        he_status: he_response.status
      });
    }

    return he_payload.data;
  } catch (he_error) {
    console.error(`[he_api_error] ${he_method} /api${he_endpoint}:`, he_error);
    throw he_error;
  }
}

function he_renderBottomNav(he_activeKey) {
  const he_nav = document.querySelector('.he_bottom_nav');
  if (!he_nav) return;

  const he_tabs = [
    { key: 'home', href: './home.html', label: '首页', glyph: '&#xe0f8;' },
    { key: 'list', href: './list.html', label: '分类', glyph: '&#xe07c;' },
    { key: 'ai', href: './ai.html', label: '小团', img: 'xiaotuan.png' },
    { key: 'cart', href: './cart.html', label: '购物车', glyph: '&#xe15f;' },
    { key: 'profile', href: './profile.html', label: '我的', glyph: '&#xe167;' }
  ];

  he_nav.innerHTML = he_tabs.map((he_tab) => {
    const he_isActive = he_tab.key === he_activeKey;
    const he_graphic = he_tab.img
      ? `<span class="he_bottom_ai_wrap"><img src="${he_imgSrc(he_tab.img)}" alt="${he_tab.label}"></span>`
      : `<span class="he_bottom_icon_wrap"><i class="he_glyph" aria-hidden="true">${he_tab.glyph}</i></span>`;
    return `<a class="he_bottom_link${he_isActive ? ' he_bottom_active' : ''}" href="${he_tab.href}"${he_isActive ? ' aria-current="page"' : ''}>${he_graphic}<span>${he_tab.label}</span></a>`;
  }).join('');
}

function he_initScrollHelpers() {
  const he_sticky = document.querySelector('.he_sticky_search');
  const he_backtop = document.querySelector('.he_backtop_btn');

  function he_onScroll() {
    const he_y = window.scrollY || document.documentElement.scrollTop || 0;
    if (he_sticky) {
      he_sticky.classList.toggle('he_sticky_active', he_y > 56);
    }
    if (he_backtop) {
      he_backtop.classList.toggle('he_backtop_show', he_y > 220);
    }
  }

  window.addEventListener('scroll', he_onScroll, { passive: true });
  he_onScroll();

  if (he_backtop) {
    he_backtop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

function he_ensureModal() {
  let he_backdrop = document.querySelector('.he_modal_backdrop');
  if (!he_backdrop) {
    he_backdrop = document.createElement('div');
    he_backdrop.className = 'he_modal_backdrop';
    he_backdrop.innerHTML = [
      '<div class="he_modal_box" role="dialog" aria-modal="true">',
      '  <div class="he_modal_head">',
      '    <h3 class="he_modal_title"></h3>',
      '    <button type="button" class="he_modal_close" aria-label="关闭弹窗">×</button>',
      '  </div>',
      '  <div class="he_modal_body"></div>',
      '</div>'
    ].join('');
    document.body.appendChild(he_backdrop);

    he_backdrop.addEventListener('click', (he_ev) => {
      if (he_ev.target === he_backdrop || he_ev.target.closest('.he_modal_close')) {
        he_closeModal();
      }
    });
  }
  return he_backdrop;
}

function he_openModal(he_title, he_bodyHtml) {
  const he_backdrop = he_ensureModal();
  const he_titleEl = he_backdrop.querySelector('.he_modal_title');
  const he_bodyEl = he_backdrop.querySelector('.he_modal_body');
  if (he_titleEl) he_titleEl.textContent = he_title;
  if (he_bodyEl) he_bodyEl.innerHTML = he_bodyHtml;
  he_backdrop.classList.add('he_modal_open');
}

function he_closeModal() {
  const he_backdrop = document.querySelector('.he_modal_backdrop');
  if (he_backdrop) {
    he_backdrop.classList.remove('he_modal_open');
  }
}

function he_renderUserBadge(he_selector) {
  const he_el = document.querySelector(he_selector);
  if (!he_el) return;
  const he_user = he_getUser();
  if (he_user && he_getToken()) {
    he_el.textContent = he_user.nickname || he_user.username || '已登录';
    he_el.setAttribute('href', './profile.html');
  } else {
    he_el.textContent = '登录';
    he_el.setAttribute('href', './login.html');
  }
}

function he_renderEmptyState(he_message, he_actionText = '查看全部商品', he_actionHref = './list.html') {
  return `<div class="he_empty_box"><p>${he_escapeHtml(he_message)}</p><a class="he_primary_btn" href="${he_escapeHtml(he_actionHref)}">${he_escapeHtml(he_actionText)}</a></div>`;
}
