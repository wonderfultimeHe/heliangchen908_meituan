/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-14 | 大模型：GPT-6
 */

const he_storageKeys = {
  token: 'he_mt_token',
  user: 'he_mt_user',
  place: 'he_mt_place',
  favorites: 'he_mt_favorites',
  history: 'he_mt_history',
  listLayout: 'he_mt_list_layout',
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
  const he_file = String(he_filename || '').replace(/^\/images\//, '');
  return /^[a-zA-Z0-9_.-]+\.(?:png|jpe?g|svg|webp)$/i.test(he_file)
    ? `/images/${he_file}` : '/images/rice.png';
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

function he_toggleStoredId(he_key, he_id) {
  const he_ids = he_getStorageList(he_key).map(Number);
  const he_exists = he_ids.includes(he_id);
  he_saveStorageList(he_key, he_exists ? he_ids.filter((he_x) => he_x !== he_id) : [he_id, ...he_ids]);
  return !he_exists;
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
  const he_container = document.querySelector('.he_modal_backdrop[open]') || document.body;
  if (he_el.parentElement !== he_container) he_container.appendChild(he_el);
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
    { key: 'home', href: './index.html', label: '首页', img: 'he_home.svg' },
    { key: 'video', href: './video.html', label: '视频', img: 'he_video.svg' },
    { key: 'ai', href: './ai.html', label: '小团', img: 'xiaotuan.png' },
    { key: 'cart', href: './cart.html', label: '购物车', img: 'he_cart.svg' },
    { key: 'profile', href: './profile.html', label: '我的', img: 'he_smile.svg' }
  ];

  he_nav.innerHTML = he_tabs.map((he_tab) => {
    const he_isActive = he_tab.key === he_activeKey;
    const he_homeActive = he_isActive && he_tab.key === 'home' && document.querySelector('.he_home_shell');
    const he_wrap = he_homeActive ? 'he_home_indicator' : he_tab.key === 'ai' ? 'he_bottom_ai_wrap' : 'he_bottom_icon_wrap';
    const he_icon = he_homeActive ? 'he_down.svg' : he_tab.img;
    const he_graphic = `<span class="${he_wrap}"><img src="${he_imgSrc(he_icon)}" alt=""></span>`;
    const he_badge = he_tab.key === 'cart' ? '<span class="he_cart_badge" hidden></span>' : '';
    return `<a class="he_bottom_link${he_isActive ? ' he_bottom_active' : ''}" href="${he_tab.href}"${he_isActive ? ' aria-current="page"' : ''}>${he_graphic}${he_badge}<span>${he_homeActive ? '推荐' : he_tab.label}</span></a>`;
  }).join('');
  if (he_activeKey !== 'cart') he_refreshCartBadge();
}

// 未接入第三方交易的服务仅保存本机备忘，不收集证件或支付信息。
function he_openNotebook(he_key, he_title, he_hint, he_dated = false) {
  const he_storage = `he_mt_notes_${he_getUser()?.id || 'guest'}_${he_key}`;
  const he_notes = he_getStorageList(he_storage);
  he_openModal(he_title, `<form class="he_note_form">
      <p>仅保存在本机，不会发起预约、交易或申请。请勿填写个人敏感信息。</p>
      <input class="he_input_field" maxlength="65" required name="memo" aria-label="备忘内容" placeholder="${he_escapeHtml(he_hint)}">
      ${he_dated ? '<input class="he_input_field" type="datetime-local" name="when" aria-label="计划时间" required>' : ''}
      <button class="he_primary_btn" type="submit">保存备忘</button>
    </form><ul class="he_note_list" aria-live="polite"></ul>`);
  const he_form = document.querySelector('.he_note_form');
  const he_list = document.querySelector('.he_note_list');
  function he_drawNotes() {
    he_list.innerHTML = he_notes.map((he_note, he_index) =>
      `<li><span>${he_escapeHtml(he_note)}</span><button type="button" data-note="${he_index}">删除</button></li>`).join('');
  }
  he_drawNotes();
  he_form.addEventListener('submit', (he_event) => {
    he_event.preventDefault();
    const he_data = new FormData(he_form);
    const he_memo = he_data.get('memo').trim();
    if (!he_memo) return he_toast('请填写备忘内容');
    const he_when = he_data.get('when');
    he_notes.unshift((he_when ? he_when.replace('T', ' ') + '　' : '') + he_memo);
    he_saveStorageList(he_storage, he_notes);
    he_form.reset();
    he_drawNotes();
  });
  he_list.addEventListener('click', (he_event) => {
    const he_button = he_event.target.closest('[data-note]');
    if (!he_button) return;
    he_notes.splice(Number(he_button.dataset.note), 1);
    he_saveStorageList(he_storage, he_notes);
    he_drawNotes();
  });
}

function he_showCartCount(he_items) {
  const he_badge = document.querySelector('.he_cart_badge');
  if (!he_badge) return;
  const he_count = he_items.reduce((he_sum, he_item) => he_sum + he_item.qty, 0);
  he_badge.hidden = !he_count;
  he_badge.textContent = he_count > 99 ? '99+' : String(he_count);
}

async function he_refreshCartBadge() {
  if (!he_getToken()) return he_showCartCount([]);
  try {
    const he_cart = await he_api('/cart', { redirectOn401: false });
    he_showCartCount(he_cart.list);
  } catch {
    he_showCartCount([]);
  }
}

function he_productGridHtml(he_products, he_showCategory = false) {
  return he_products.map((he_p) => `
    <article class="he_prod_card">
      <a class="he_prod_link" href="./detail.html?id=${he_p.id}">
        <img class="he_prod_cover" loading="lazy" src="${he_imgSrc(he_p.image)}" alt="">
        ${he_showCategory ? `<span class="he_product_ribbon">${he_escapeHtml(he_p.category_name)}</span>` : ''}
        <div class="he_prod_body">
          <h3 class="he_prod_title">${he_escapeHtml(he_p.title)}</h3>
          <div class="he_prod_shop">${he_escapeHtml(he_p.shop)}</div>
          <div class="he_prod_stats">
            <strong>★ ${Number(he_p.rating).toFixed(1)}</strong>
            <span>已售 ${he_p.sales}</span>
          </div>
        </div>
      </a>
      <div class="he_prod_price_row">
        <div class="he_price_group">
          <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_p.price)}</strong>
          ${he_p.original_price > he_p.price ? `<del class="he_price_old">¥${he_formatYuan(he_p.original_price)}</del>` : ''}
        </div>
        <button type="button" class="he_quick_add_btn" data-add-id="${he_p.id}" aria-label="加购${he_escapeHtml(he_p.title)}">+</button>
      </div>
    </article>
  `).join('');
}

function he_productListHtml(he_list) {
  return he_list.map((he_p) => `
    <article class="he_list_card">
      <a href="./detail.html?id=${he_p.id}">
        <img class="he_list_thumb" src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
      </a>
      <div class="he_list_info">
        <a class="he_list_title" href="./detail.html?id=${he_p.id}">${he_escapeHtml(he_p.title)}</a>
        <div class="he_prod_stats">
          <strong>★ ${Number(he_p.rating).toFixed(1)}</strong>
          <span>已售 ${he_p.sales}</span>
          <span>${he_escapeHtml(he_p.category_name)}</span>
        </div>
        <div class="he_list_meta">${he_escapeHtml(he_p.shop)} · ${he_escapeHtml(he_p.address)}</div>
        <div class="he_list_footer">
          <div class="he_price_group">
            <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_p.price)}</strong>
            ${he_p.original_price > he_p.price ? `<del class="he_price_old">¥${he_formatYuan(he_p.original_price)}</del>` : ''}
          </div>
          <button type="button" class="he_quick_add_btn" data-add-id="${he_p.id}" aria-label="加购${he_escapeHtml(he_p.title)}">+</button>
        </div>
      </div>
    </article>
  `).join('');
}

function he_bindQuickAdd(he_container, he_onAdd = he_refreshCartBadge) {
  he_container.addEventListener('click', async (he_event) => {
    const he_addBtn = he_event.target.closest('[data-add-id]');
    if (!he_addBtn) return;
    he_addBtn.disabled = true;
    try {
      await he_api('/cart', { method: 'POST', body: { product_id: Number(he_addBtn.dataset.addId), qty: 1 } });
      he_toast('已加入购物车');
      await he_onAdd();
    } catch (he_error) {
      he_toast(he_error.message);
    } finally {
      he_addBtn.disabled = false;
    }
  });
}

window.addEventListener('pageshow', (he_event) => {
  if (he_event.persisted && document.querySelector('.he_cart_badge') && !document.querySelector('.he_cart_main')) {
    he_refreshCartBadge();
  }
});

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
  let he_backdrop = document.querySelector('.he_action_sheet');
  if (!he_backdrop) {
    he_backdrop = document.createElement('dialog');
    he_backdrop.className = 'he_modal_backdrop he_action_sheet';
    he_backdrop.innerHTML = [
      '<div class="he_modal_box">',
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
  he_backdrop.setAttribute('aria-label', he_title);
  if (!he_backdrop.open) he_backdrop.showModal();
}

function he_closeModal() {
  const he_backdrop = document.querySelector('.he_action_sheet');
  if (he_backdrop) {
    he_backdrop.close();
  }
}

function he_orderTotals(he_items) {
  let he_cents = 0;
  let he_original = 0;
  let he_quantity = 0;
  for (const he_item of he_items) {
    he_cents += Math.round(he_item.price * 100) * he_item.qty;
    he_original += Math.round((he_item.original_price ?? he_item.price) * 100) * he_item.qty;
    he_quantity += he_item.qty;
  }
  return { cents: he_cents, saved: he_original - he_cents, qty: he_quantity };
}

function he_confirmOrder(he_items, he_payload, he_afterOrder) {
  const he_sum = he_orderTotals(he_items);
  const he_direct = he_payload.product_id !== undefined;
  const he_lines = he_items.map((he_item) => `
    <div class="he_confirm_row">
      <img src="${he_imgSrc(he_item.image)}" alt="">
      <div><strong>${he_escapeHtml(he_item.title)}</strong>
        <small>${he_escapeHtml(he_item.shop)}</small><small>${he_escapeHtml(he_item.address)}</small>
      </div>
      <div><strong>¥${he_formatCents(Math.round(he_item.price * 100) * he_item.qty)}</strong><small>× ${he_item.qty}</small></div>
    </div>`).join('');
  he_openModal('确认订单', `
    <form class="he_order_sheet ${he_direct ? 'he_quick_order_form' : 'he_cart_checkout_form'}">
      <div class="he_confirm_items">${he_lines}</div>
      <label>订单备注<input class="he_input_field" name="remark" maxlength="80" placeholder="口味、取餐时间等（选填）"></label>
      <div class="he_confirm_summary">
        <span>共 ${he_sum.qty} 件${he_sum.saved > 0 ? ` · 已省 ¥${he_formatCents(he_sum.saved)}` : ''}</span>
        <span>应付 <strong>¥${he_formatCents(he_sum.cents)}</strong></span>
      </div>
      <p role="alert" class="he_order_error" hidden></p>
      <button type="submit" class="he_primary_btn">提交订单</button>
    </form>`);
  const he_form = document.querySelector('.he_order_sheet');
  he_form.addEventListener('submit', async (he_event) => {
    he_event.preventDefault();
    const he_btn = he_form.querySelector('[type="submit"]');
    if (he_btn.disabled) return;
    const he_alert = he_form.querySelector('.he_order_error');
    he_alert.hidden = true;
    he_btn.disabled = true;
    try {
      const he_order = await he_api('/orders', {
        method: 'POST',
        body: { ...he_payload, expected_total_cents: he_sum.cents, remark: he_form.elements.remark.value.trim() }
      });
      he_openModal('下单成功', `<div class="he_order_sheet">
        <div class="he_confirm_summary">待支付 <strong>¥${he_formatCents(he_order.total_cents)}</strong></div>
        <small>订单号　${he_escapeHtml(he_order.order_no)}</small>
        <a class="he_primary_btn" href="./profile.html#orders">查看我的订单</a>
        <a class="he_secondary_btn" href="./index.html">继续逛逛</a>
      </div>`);
      if (he_afterOrder) await he_afterOrder();
    } catch (he_error) {
      if ([400, 404, 409].includes(he_error.he_status)) {
        he_openModal('请重新确认订单', `<div class="he_order_sheet">
          <p role="alert" class="he_order_error">${he_escapeHtml(he_error.message)}</p>
          <button type="button" class="he_primary_btn he_reload_order">刷新当前页面</button>
        </div>`);
        document.querySelector('.he_reload_order').addEventListener('click', () => location.reload());
        return;
      }
      he_btn.disabled = false;
      he_alert.textContent = he_error.message;
      he_alert.hidden = false;
    }
  });
}

function he_renderEmptyState(he_message, he_actionText = '查看全部商品', he_actionHref = './list.html') {
  return `<div class="he_empty_box"><p>${he_escapeHtml(he_message)}</p><a class="he_primary_btn" href="${he_escapeHtml(he_actionHref)}">${he_escapeHtml(he_actionText)}</a></div>`;
}
