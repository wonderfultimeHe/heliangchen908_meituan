/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-12 | 大模型：GPT-6
 */

const he_profileState = { user: null, orders: [], products: [], ready: false, error: '' };

const he_statusLabelMap = {
  pending: '待支付',
  paid: '待使用',
  completed: '已完成',
  cancelled: '已取消'
};
const he_pageTitles = {
  orders: '全部订单', ...he_statusLabelMap,
  favorites: '我的收藏', history: '浏览记录', settings: '账号设置',
  coupon: '红包卡券', member: '会员中心', wallet: '校园钱包'
};

function he_loginUrl() {
  return `./login.html?redirect=${encodeURIComponent('/profile.html' + location.hash)}`;
}

function he_renderDashboard() {
  const { user: he_user, products: he_products, orders: he_orders } = he_profileState;
  const he_identity = document.querySelector('.he_profile_identity');
  he_identity.href = he_user ? '#settings' : './login.html?redirect=%2Fprofile.html';
  document.querySelector('.he_user_name').textContent = he_user ? he_user.nickname || he_user.username : '登录 / 注册';
  document.querySelector('.he_user_sub').textContent = he_user
    ? `${he_user.role === 'admin' ? '管理员' : '校园学生'} · ${he_user.username} ›` : '查看校园会员权益 ›';
  document.querySelector('.he_admin_slot').innerHTML = he_user?.role === 'admin'
    ? '<a class="he_admin_banner" href="./admin.html"><strong>进入后台管理系统与数据仪表盘</strong>›</a>' : '';

  const he_count = (he_status) => he_orders.filter((he_order) => he_order.status === he_status).length;
  const he_completed = he_count('completed');
  const he_stars = Math.min(5, he_completed);
  document.querySelector('.he_vip_stars').innerHTML = `${'★'.repeat(he_stars)}<span>${'★'.repeat(5 - he_stars)}</span>`;
  document.querySelector('.he_vip_caption').textContent = he_user ? `校园订单已完成 ${he_completed} 单` : '登录享软件园校区专属权益';
  document.querySelector('.he_profile_grid [href="#paid"]').classList.toggle('he_has_orders', he_count('paid') > 0);

  const he_picks = new Map();
  for (const he_item of [...he_products].sort((he_a, he_b) => he_a.price - he_b.price)) {
    if (!he_picks.has(he_item.category_id)) he_picks.set(he_item.category_id, he_item);
    if (he_picks.size === 3) break;
  }
  document.querySelector('.he_vip_picks').innerHTML = [...he_picks.values()].map((he_p) => `
    <a href="./detail.html?id=${he_p.id}">
      <strong><small>¥</small>${he_formatYuan(he_p.price)}</strong><span>${he_escapeHtml(he_p.category_name)}</span>
    </a>`).join('');
  document.querySelector('.he_pending_total').textContent = he_user ? he_count('pending') + ' 笔' : '—';
  document.querySelector('.he_paid_total').textContent = he_user ? he_count('paid') + ' 笔' : '—';
  document.querySelector('.he_coupon_total').textContent = he_user ? Number(he_user.coupon_claimed) + ' 张' : '—';
  const he_claim = document.querySelector('.he_profile_coupon_btn');
  he_claim.textContent = he_user?.coupon_claimed ? '已领取' : '一键领取';
  he_claim.disabled = Boolean(he_user?.coupon_claimed);
  document.querySelector('.he_profile_dashboard .he_feed_grid').innerHTML =
    he_productGridHtml([...he_products].sort((he_a, he_b) => he_b.sales - he_a.sales).slice(0, 6));
}

function he_renderOrderTab(he_status) {
  const he_nav = ['orders', ...Object.keys(he_statusLabelMap)].map((he_key) =>
    `<a href="#${he_key}"${he_status === he_key ? ' aria-current="page"' : ''}>${he_key === 'orders' ? '全部' : he_pageTitles[he_key]}</a>`
  ).join('');
  const he_orders = he_profileState.orders.filter((he_o) => he_status === 'orders' || he_o.status === he_status);
  const he_help = he_status === 'cancelled' ? '<a class="he_service_link" href="./ai.html?persona=support">需要售后帮助？联系校园客服 ›</a>' : '';
  return `<nav class="he_order_filters">${he_nav}</nav>${he_help}` +
    (he_orders.length ? he_orderCards(he_orders) : he_renderEmptyState('这里还没有订单', '去逛逛', './home.html'));
}

function he_orderCards(he_orders) {
  return he_orders.map((he_order) => {
    const he_label = he_statusLabelMap[he_order.status] || he_order.status;
    const he_itemsHtml = (he_order.items || []).map((he_it) => {
      const he_product = he_profileState.products.find((he_p) => he_p.id === he_it.product_id);
      const he_label = `${he_escapeHtml(he_it.title)} × ${he_it.qty}`;
      const he_item = he_product
        ? `<a href="./detail.html?id=${he_product.id}"><img src="${he_imgSrc(he_product.image)}" alt="">${he_label}</a>`
        : `<span>${he_label}</span>`;
      return `
        <div class="he_order_item_line">
          ${he_item}
          <span>¥${he_formatCents(he_it.unit_cents * he_it.qty)}</span>
        </div>
      `;
    }).join('');

    return `
      <article class="he_order_card">
        <div class="he_order_head">
          <span>单号：${he_escapeHtml(he_order.order_no)}</span>
          <span class="he_order_status he_status_${he_escapeHtml(he_order.status)}">${he_escapeHtml(he_label)}</span>
        </div>
        <div class="he_order_items">${he_itemsHtml}</div>
        ${he_order.remark ? `<div style="font-size:12px;color:#6b7280;">备注：${he_escapeHtml(he_order.remark)}</div>` : ''}
        <div class="he_order_foot">
          <span>${he_escapeHtml(he_order.created_at)}</span>
          <span>合计：<strong class="he_price_now">¥${he_formatCents(he_order.total_cents)}</strong></span>
        </div>
      </article>
    `;
  }).join('');
}

function he_renderLocalProductList(he_storageKey, he_emptyMsg, he_mode) {
  const he_ids = he_getStorageList(he_storageKey).map(Number);
  const he_items = he_ids
    .map((he_id) => he_profileState.products.find((he_p) => Number(he_p.id) === he_id))
    .filter(Boolean);

  if (!he_items.length) {
    return he_renderEmptyState(he_emptyMsg, '逛逛在售商品', './list.html');
  }

  const he_clearBtn = he_mode === 'history'
    ? `<div style="display:flex;justify-content:flex-end;padding:10px 12px 0;">
         <button type="button" class="he_secondary_btn he_clear_history_btn">清空浏览记录</button>
       </div>`
    : '';

  return he_clearBtn + `<div class="he_list_stack">${he_items.map((he_p) => `
    <article class="he_list_card">
      <a href="./detail.html?id=${he_p.id}">
        <img class="he_list_thumb" src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
      </a>
      <div class="he_list_info">
        <div>
          <a class="he_list_title" href="./detail.html?id=${he_p.id}">${he_escapeHtml(he_p.title)}</a>
          <div class="he_list_meta">${he_escapeHtml(he_p.shop)} · ★ ${Number(he_p.rating || 0).toFixed(1)}</div>
        </div>
        <div class="he_list_footer">
          <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_p.price)}</strong>
          ${he_mode === 'favorites'
            ? `<button type="button" class="he_secondary_btn" data-unfav="${he_p.id}">取消收藏</button>`
            : `<a class="he_primary_btn" href="./detail.html?id=${he_p.id}">去查看</a>`}
        </div>
      </div>
    </article>
  `).join('')}</div>`;
}

function he_renderAccountPage(he_page) {
  const he_user = he_profileState.user;
  if (he_page === 'favorites') return he_renderLocalProductList(he_storageKeys.favorites, '还没有收藏商品', 'favorites');
  if (he_page === 'history') return he_renderLocalProductList(he_storageKeys.history, '暂无浏览记录', 'history');
  if (!he_user) return he_renderEmptyState('登录后查看' + he_pageTitles[he_page], '去登录', he_loginUrl());
  switch (he_page) {
    case 'settings':
      return `<div class="he_record_box">
        <h3>${he_escapeHtml(he_user.nickname)}</h3>
        <p>账号　${he_escapeHtml(he_user.username)}</p>
        <p>手机　${he_escapeHtml(he_user.phone || '未填写')}</p>
        <p>邮箱　${he_escapeHtml(he_user.email || '未填写')}</p>
        <a href="./home.html#place">校园地点　${he_escapeHtml(he_getPlace())} ›</a>
        <button type="button" class="he_secondary_btn he_logout_btn">退出登录</button>
      </div>`;
    case 'coupon':
      return `<div class="he_record_box">
        <h3>校园会员神券</h3><p>软件园校区专享，每个账号可领取一次。</p>
        ${he_user.coupon_claimed
          ? '<p>已领取 · 可在购物车查看领券状态</p><a class="he_primary_btn" href="./cart.html">去购物车</a>'
          : '<button type="button" class="he_primary_btn he_profile_coupon_btn">一键领取</button>'}
      </div>`;
    case 'member':
      return `<div class="he_record_box">
        <h3>校园黄金会员</h3>
        <p>每完成一笔订单点亮一颗星，最多显示五颗。</p>
        <a href="#coupon">校园神券 · ${he_user.coupon_claimed ? '已领取' : '待领取'} ›</a>
        <a href="./video.html?channel=drink">饮品精选 ›</a><a href="#paid">查看待使用订单 ›</a>
      </div>`;
    case 'wallet': {
      const he_settled = he_profileState.orders.filter((he_o) => ['paid', 'completed'].includes(he_o.status));
      const he_total = he_settled.reduce((he_sum, he_o) => he_sum + he_o.total_cents, 0);
      return `<div class="he_record_box">
        <p>累计消费</p><h2>¥${he_formatCents(he_total)}</h2>
        <p>共 ${he_settled.length} 笔，含已支付及已完成订单</p>
        <a href="#orders">查看全部订单 ›</a>
      </div>` + he_orderCards(he_settled);
    }
    default:
      return he_renderOrderTab(he_page);
  }
}

function he_renderProfilePage() {
  const he_page = location.hash.slice(1);
  const he_detail = Object.hasOwn(he_pageTitles, he_page) || Boolean(he_profileState.error);
  document.querySelector('.he_profile_dashboard').hidden = he_detail;
  document.querySelector('.he_profile_detail').hidden = !he_detail;
  document.querySelector('.he_profile_detail h2').textContent = he_pageTitles[he_page] || '我的';
  const he_panel = document.querySelector('.he_profile_panel');
  if (!he_detail) {
    he_panel.innerHTML = '';
  } else if (he_profileState.error) {
    he_panel.innerHTML = he_renderEmptyState(he_profileState.error, '重新加载', './profile.html');
  } else {
    he_panel.innerHTML = he_profileState.ready ? he_renderAccountPage(he_page) : '正在加载…';
  }
}

async function he_claimCoupon(he_btn) {
  const he_user = he_profileState.user;
  if (!he_user) {
    location.href = he_loginUrl();
    return;
  }
  he_btn.disabled = true;
  try {
    await he_api('/user/coupon', { method: 'POST', body: {} });
    he_user.coupon_claimed = 1;
    he_setAuth(he_getToken(), he_user);
    he_renderDashboard();
    he_renderProfilePage();
    he_toast('会员神券已到账');
  } catch (he_err) {
    he_btn.disabled = false;
    he_toast(he_err.message);
  }
}

// 汇总所有分页，避免账单和状态角标只统计第一页。
async function he_loadProfileList(he_endpoint) {
  const he_rows = [];
  for (let he_page = 1; ; he_page++) {
    const he_data = await he_api(`/${he_endpoint}?page=${he_page}&size=100`, { redirectOn401: false });
    he_rows.push(...he_data.list);
    if (he_rows.length >= he_data.total || !he_data.list.length) return he_rows;
  }
}

async function he_loadProfile() {
  const he_token = he_getToken();
  try {
    const [he_products, he_user, he_orders] = await Promise.all([
      he_loadProfileList('products'),
      he_token ? he_api('/user/profile', { redirectOn401: false }) : null,
      he_token ? he_loadProfileList('orders') : []
    ]);
    if (he_token !== he_getToken()) return he_loadProfile();
    Object.assign(he_profileState, { products: he_products, user: he_user, orders: he_orders, ready: true, error: '' });
    if (he_user) he_setAuth(he_token, he_user);
    he_renderDashboard();
  } catch (he_err) {
    if (he_err.he_status === 401 && he_token) return he_loadProfile();
    he_profileState.error = he_err.message;
  }
  he_renderProfilePage();
}

function he_initProfile() {
  he_renderBottomNav('profile');
  he_bindQuickAdd(document.querySelector('.he_feed_grid'));
  document.querySelector('.he_profile_shell').addEventListener('click', (he_event) => {
    const he_claim = he_event.target.closest('.he_profile_coupon_btn');
    if (he_claim) return he_claimCoupon(he_claim);
    if (he_event.target.closest('.he_logout_btn')) {
      he_clearAuth();
      location.replace('./profile.html');
      return;
    }
    const he_unfav = he_event.target.closest('[data-unfav]');
    if (he_unfav) {
      const he_id = Number(he_unfav.dataset.unfav);
      he_saveStorageList(he_storageKeys.favorites, he_getStorageList(he_storageKeys.favorites).filter((he_x) => Number(he_x) !== he_id));
      he_renderProfilePage();
      he_toast('已取消收藏');
    }
    if (he_event.target.closest('.he_clear_history_btn')) {
      he_saveStorageList(he_storageKeys.history, []);
      he_renderProfilePage();
      he_toast('已清空浏览记录');
    }
  });
  window.addEventListener('hashchange', () => {
    he_renderProfilePage();
    window.scrollTo(0, 0);
  });
  window.addEventListener('pageshow', (he_event) => {
    if (he_event.persisted) he_loadProfile();
  });
  he_renderProfilePage();
  he_loadProfile();
}

document.addEventListener('DOMContentLoaded', he_initProfile);
