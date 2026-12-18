const hlc908_profileState = { user: null, orders: [], products: [], ready: false, error: '' };

const hlc908_statusLabelMap = {
  pending: '待支付',
  paid: '待使用',
  completed: '已完成',
  cancelled: '已取消'
};
const hlc908_pageTitles = {
  orders: '全部订单', ...hlc908_statusLabelMap,
  favorites: '我的收藏', history: '浏览记录', settings: '账号设置',
  coupon: '红包卡券', member: '会员中心', wallet: '校园钱包',
  reviews: '待评价', aftersale: '退款售后', coins: '美团币', invoice: '开发票',
  surprise: '惊喜多选1', hotel: '延迟退房', tools: '更多工具'
};

function hlc908_loginUrl() {
  return `./login.html?redirect=${encodeURIComponent('/profile.html' + location.hash)}`;
}

function hlc908_renderDashboard() {
  const { user: hlc908_user, products: hlc908_products, orders: hlc908_orders } = hlc908_profileState;
  const hlc908_identity = document.querySelector('.hlc908_profile_identity');
  hlc908_identity.href = hlc908_user ? '#settings' : './login.html?redirect=%2Fprofile.html';
  document.querySelector('.hlc908_user_name').textContent = hlc908_user ? hlc908_user.nickname || hlc908_user.username : '登录 / 注册';
  document.querySelector('.hlc908_user_sub').textContent = hlc908_user
    ? `${hlc908_user.role === 'admin' ? '管理员' : '校园学生'} · ${hlc908_user.username} ›` : '查看校园会员权益 ›';
  

  const hlc908_count = (hlc908_status) => hlc908_orders.filter((hlc908_order) => hlc908_order.status === hlc908_status).length;
  const hlc908_completed = hlc908_count('completed');
  const hlc908_stars = Math.min(5, hlc908_completed);
  document.querySelector('.hlc908_vip_stars').innerHTML = `${'★'.repeat(hlc908_stars)}<span>${'★'.repeat(5 - hlc908_stars)}</span>`;
  document.querySelector('.hlc908_vip_caption').textContent = hlc908_user ? `成长进度 ${hlc908_stars} / 5 星` : '登录享软件园校区专属权益';
  document.querySelector('.hlc908_profile_grid [href="#paid"]').classList.toggle('hlc908_has_orders', hlc908_count('paid') > 0);

  // 根据在售商品原价和现价展示真实优惠，不把商品差额计为券余额。
  const hlc908_picks = new Map();
  for (const hlc908_item of [...hlc908_products].sort((hlc908_a, hlc908_b) => (hlc908_b.original_price - hlc908_b.price) - (hlc908_a.original_price - hlc908_a.price))) {
    if (hlc908_item.price < hlc908_item.original_price && !hlc908_picks.has(hlc908_item.category_id)) hlc908_picks.set(hlc908_item.category_id, hlc908_item);
    if (hlc908_picks.size === 3) break;
  }
  document.querySelector('.hlc908_vip_picks').innerHTML = [...hlc908_picks.values()].map((hlc908_p) => `
    <a href="./detail.html?id=${hlc908_p.id}">
      <strong><small>¥</small>${hlc908_formatYuan(hlc908_p.original_price - hlc908_p.price)}</strong><span>${hlc908_escapeHtml(hlc908_p.category_name)}优惠</span>
    </a>`).join('');
  document.querySelector('.hlc908_pending_total').textContent = hlc908_user ? hlc908_count('pending') + ' 笔' : '—';
  const hlc908_last = hlc908_billedOrders()[0];
  document.querySelector('.hlc908_account_status').textContent = hlc908_user ? '已登录' : '—';
  document.querySelector('.hlc908_last_bill').textContent = hlc908_last ? '¥' + hlc908_formatCents(hlc908_last.total_cents) : '—';
  document.querySelector('.hlc908_profile_grid [href="#reviews"]').classList.toggle('hlc908_has_orders', Boolean(hlc908_profileState.reviews?.length));
  hlc908_renderSurvey();
  const hlc908_claim = document.querySelector('.hlc908_profile_coupon_btn');
  hlc908_claim.textContent = hlc908_user?.coupon_claimed ? '已领取' : '一键领取';
  hlc908_claim.disabled = Boolean(hlc908_user?.coupon_claimed);
  document.querySelector('.hlc908_profile_dashboard .hlc908_feed_grid').innerHTML =
    hlc908_productGridHtml([...hlc908_products].sort((hlc908_a, hlc908_b) => hlc908_b.sales - hlc908_a.sales), true);
}

function hlc908_billedOrders() {
  return hlc908_profileState.orders.filter((hlc908_order) => ['paid', 'completed'].includes(hlc908_order.status));
}

function hlc908_surveyKey() {
  return `hlc908_pages_survey_${hlc908_profileState.user?.id || 'guest'}`;
}

function hlc908_renderSurvey() {
  const hlc908_score = localStorage.getItem(hlc908_surveyKey());
  const hlc908_survey = document.querySelector('.hlc908_survey');
  hlc908_survey.hidden = hlc908_score === 'closed';
  hlc908_survey.querySelector('.hlc908_survey_scores').innerHTML =
    ['非常困难', '比较困难', '一般', '比较容易', '非常容易'].map((hlc908_label, hlc908_i) =>
      `<button type="button" class="hlc908_score_option" data-score="${hlc908_i + 1}" aria-pressed="${Number(hlc908_score) === hlc908_i + 1}">
        ${hlc908_i + 1}<small>${hlc908_label}</small></button>`).join('');
  hlc908_survey.querySelector('.hlc908_survey_result').textContent =
    Number(hlc908_score) ? '感谢反馈，评分已保存在本机。' : '';
}

// 同一商品重复购买时，仅检查最近一次已完成的订单。
async function hlc908_loadReviewQueue() {
  const hlc908_user = hlc908_profileState.user;
  if (!hlc908_user) return;
  const hlc908_queue = new Map();
  for (const hlc908_order of hlc908_profileState.orders) {
    if (hlc908_order.status !== 'completed') continue;
    for (const hlc908_item of hlc908_order.items) {
      if (!hlc908_queue.has(hlc908_item.product_id)) hlc908_queue.set(hlc908_item.product_id, hlc908_order.created_at);
    }
  }
  const hlc908_candidates = hlc908_profileState.products.filter((hlc908_p) => hlc908_queue.has(hlc908_p.id));
  const hlc908_pending = [];
  let hlc908_failed = false;
  for (const hlc908_item of hlc908_candidates) {
    try {
      const hlc908_detail = await hlc908_api(`/products/detail?id=${hlc908_item.id}`);
      const hlc908_reviewed = hlc908_detail.comments.some((hlc908_c) =>
        hlc908_c.user_id === hlc908_user.id && hlc908_c.created_at >= hlc908_queue.get(hlc908_item.id));
      if (!hlc908_reviewed) hlc908_pending.push(hlc908_item);
    } catch {
      hlc908_failed = true;
    }
  }
  if (hlc908_profileState.user !== hlc908_user) return;
  hlc908_profileState.reviews = hlc908_pending;
  hlc908_profileState.reviewError = hlc908_failed;
  document.querySelector('.hlc908_profile_grid [href="#reviews"]').classList.toggle('hlc908_has_orders', hlc908_pending.length > 0);
  if (location.hash === '#reviews') hlc908_renderProfilePage();
}

function hlc908_renderOrderTab(hlc908_status) {
  const hlc908_nav = ['orders', ...Object.keys(hlc908_statusLabelMap)].map((hlc908_key) =>
    `<a href="#${hlc908_key}"${hlc908_status === hlc908_key ? ' aria-current="page"' : ''}>${hlc908_key === 'orders' ? '全部' : hlc908_pageTitles[hlc908_key]}</a>`
  ).join('');
  const hlc908_orders = hlc908_profileState.orders.filter((hlc908_o) => hlc908_status === 'orders' || hlc908_o.status === hlc908_status);
  const hlc908_help = hlc908_status === 'cancelled' ? '<a class="hlc908_service_link" href="./ai.html?persona=support">需要售后帮助？联系校园客服 ›</a>' : '';
  return `<nav class="hlc908_order_filters">${hlc908_nav}</nav>${hlc908_help}` +
    (hlc908_orders.length ? hlc908_orderCards(hlc908_orders) : hlc908_renderEmptyState('这里还没有订单', '去逛逛', './index.html'));
}

function hlc908_orderCards(hlc908_orders) {
  return hlc908_orders.map((hlc908_order) => {
    const hlc908_label = hlc908_statusLabelMap[hlc908_order.status] || hlc908_order.status;
    const hlc908_itemsHtml = (hlc908_order.items || []).map((hlc908_it) => {
      const hlc908_product = hlc908_profileState.products.find((hlc908_p) => hlc908_p.id === hlc908_it.product_id);
      const hlc908_label = `${hlc908_escapeHtml(hlc908_it.title)} × ${hlc908_it.qty}`;
      const hlc908_item = hlc908_product
        ? `<a href="./detail.html?id=${hlc908_product.id}"><img src="${hlc908_imgSrc(hlc908_product.image)}" alt="">${hlc908_label}</a>`
        : `<span>${hlc908_label}</span>`;
      return `
        <div class="hlc908_order_item_line">
          ${hlc908_item}
          <span>¥${hlc908_formatCents(hlc908_it.unit_cents * hlc908_it.qty)}</span>
        </div>
      `;
    }).join('');

    return `
      <article class="hlc908_order_card">
        <div class="hlc908_order_head">
          <span>单号：${hlc908_escapeHtml(hlc908_order.order_no)}</span>
          <span class="hlc908_order_status hlc908_status_${hlc908_escapeHtml(hlc908_order.status)}">${hlc908_escapeHtml(hlc908_label)}</span>
        </div>
        <div class="hlc908_order_items">${hlc908_itemsHtml}</div>
        ${hlc908_order.remark ? `<div class="hlc908_order_note">备注：${hlc908_escapeHtml(hlc908_order.remark)}</div>` : ''}
        <div class="hlc908_order_foot">
          <span>${hlc908_escapeHtml(hlc908_order.created_at)}</span>
          <span>合计：<strong class="hlc908_price_now">¥${hlc908_formatCents(hlc908_order.total_cents)}</strong></span>
        </div>
      </article>
    `;
  }).join('');
}

function hlc908_renderLocalProductList(hlc908_storageKey, hlc908_emptyMsg, hlc908_mode) {
  const hlc908_ids = hlc908_getStorageList(hlc908_storageKey).map(Number);
  const hlc908_items = hlc908_ids
    .map((hlc908_id) => hlc908_profileState.products.find((hlc908_p) => Number(hlc908_p.id) === hlc908_id))
    .filter(Boolean);

  if (!hlc908_items.length) {
    return hlc908_renderEmptyState(hlc908_emptyMsg, '逛逛在售商品', './list.html');
  }

  const hlc908_clearBtn = hlc908_mode === 'history'
    ? `<div class="hlc908_history_actions">
         <button type="button" class="hlc908_secondary_btn hlc908_clear_history_btn">清空浏览记录</button>
       </div>`
    : '';

  return hlc908_clearBtn + `<div class="hlc908_list_stack">${hlc908_items.map((hlc908_p) => `
    <article class="hlc908_list_card">
      <a href="./detail.html?id=${hlc908_p.id}">
        <img class="hlc908_list_thumb" src="${hlc908_imgSrc(hlc908_p.image)}" alt="${hlc908_escapeHtml(hlc908_p.title)}">
      </a>
      <div class="hlc908_list_info">
        <div>
          <a class="hlc908_list_title" href="./detail.html?id=${hlc908_p.id}">${hlc908_escapeHtml(hlc908_p.title)}</a>
          <div class="hlc908_list_meta">${hlc908_escapeHtml(hlc908_p.shop)} · ★ ${Number(hlc908_p.rating || 0).toFixed(1)}</div>
        </div>
        <div class="hlc908_list_footer">
          <strong class="hlc908_price_now"><small>¥</small>${hlc908_formatYuan(hlc908_p.price)}</strong>
          ${hlc908_mode === 'favorites'
            ? `<button type="button" class="hlc908_secondary_btn" data-unfav="${hlc908_p.id}">取消收藏</button>`
            : `<a class="hlc908_primary_btn" href="./detail.html?id=${hlc908_p.id}">去查看</a>`}
        </div>
      </div>
    </article>
  `).join('')}</div>`;
}

function hlc908_renderAccountPage(hlc908_page) {
  const hlc908_user = hlc908_profileState.user;
  if (hlc908_page === 'favorites') return hlc908_renderLocalProductList(hlc908_storageKeys.favorites, '还没有收藏商品', 'favorites');
  if (hlc908_page === 'history') return hlc908_renderLocalProductList(hlc908_storageKeys.history, '暂无浏览记录', 'history');
  if (hlc908_page === 'tools') return `<div class="hlc908_record_box">
    <a href="./portal.html">项目导航 ›</a><a href="./index.html#place">设置自提地点 ›</a>
    <a href="./list.html">全部商品 ›</a><a href="./video.html">探店推荐 ›</a>
    <a href="./ai.html">问小团 ›</a><a href="#settings">个人资料 ›</a>
    <a href="#completed">已完成订单 ›</a><a href="#cancelled">已取消订单 ›</a>
    <button type="button" class="hlc908_secondary_btn hlc908_survey_reset">重新评价服务入口</button>
  </div>`;
  if (!hlc908_user) return hlc908_renderEmptyState('登录后查看' + hlc908_pageTitles[hlc908_page], '去登录', hlc908_loginUrl());
  switch (hlc908_page) {
    case 'surprise': {
      const hlc908_drinks = hlc908_profileState.products.filter((hlc908_p) => /茶饮|咖啡/.test(hlc908_p.category_name));
      return `<div class="hlc908_record_box"><h3>任选一款校园饮品</h3><p>点击查看商品，按页面标价购买。</p>
        ${hlc908_drinks.map((hlc908_product) => `<a href="./detail.html?id=${hlc908_product.id}">${hlc908_escapeHtml(hlc908_product.title)} · ¥${hlc908_formatYuan(hlc908_product.price)} ›</a>`).join('')}
        <a href="./list.html">更多商品 ›</a></div>`;
    }
    case 'hotel':
      return `<div class="hlc908_record_box"><h3>入住与延迟退房</h3>
        <p>在住宿订单中确认店铺和房型，是否能延迟退房以酒店答复为准。</p>
        <a href="#orders">查看我的订单 ›</a><a href="./list.html?kw=酒店">查找酒店 ›</a>
        <a href="./ai.html?persona=support">咨询校园客服 ›</a></div>`;
    case 'coins':
      return `<div class="hlc908_record_box"><h3>校园模拟美团币</h3>
        <p>已累计 ${hlc908_profileState.orders.filter((hlc908_o) => hlc908_o.status === 'completed').length} 枚</p>
        <p>每笔已完成订单对应 1 枚展示币，仅用于学习演示，不可抵现。</p>
        <a href="#completed">查看累计记录 ›</a></div>`;
    case 'reviews': {
      const hlc908_items = hlc908_profileState.reviews;
      if (!hlc908_items) return '正在核对商品评价…';
      const hlc908_feedback = hlc908_profileState.reviewError ? '<p>部分评价加载失败，请刷新重试。</p>' : '';
      return `<div class="hlc908_record_box">${hlc908_feedback}
        ${hlc908_items.map((hlc908_p) => `<a class="hlc908_review_target" href="./detail.html?id=${hlc908_p.id}#review">
          <img src="${hlc908_imgSrc(hlc908_p.image)}" alt="">${hlc908_escapeHtml(hlc908_p.title)}　去评价 ›</a>`).join('')
          || '<p>暂无待评价商品</p>'}<a href="#completed">查看已完成订单 ›</a></div>`;
    }
    case 'aftersale':
      return `<div class="hlc908_record_box"><h3>售后服务</h3><p>请先在订单中核对单号，咨询退款或商品问题。</p>
        <a class="hlc908_primary_btn" href="./ai.html?persona=support">联系校园客服</a>
        <a href="#cancelled">已取消订单 ›</a></div>` + hlc908_orderCards(hlc908_billedOrders());
    case 'invoice':
      return `<div class="hlc908_record_box"><h3>开票订单清单</h3>
        <p>请向对应商家提供订单号和开票资料。本演示仅展示已支付或已完成的订单，不能开具正式发票。</p>
        <a href="#wallet">核对账单 ›</a></div>` + hlc908_orderCards(hlc908_billedOrders());
    case 'settings':
      return `<div class="hlc908_record_box">
        <h3>${hlc908_escapeHtml(hlc908_user.nickname)}</h3>
        <p>账号　${hlc908_escapeHtml(hlc908_user.username)}</p>
        <p>手机　${hlc908_escapeHtml(hlc908_user.phone || '未填写')}</p>
        <p>邮箱　${hlc908_escapeHtml(hlc908_user.email || '未填写')}</p>
        <a href="./index.html#place">校园地点　${hlc908_escapeHtml(hlc908_getPlace())} ›</a>
        <button type="button" class="hlc908_secondary_btn hlc908_logout_btn">重置演示数据</button>
      </div>`;
    case 'coupon':
      return `<div class="hlc908_record_box">
        <h3>校园会员神券</h3><p>软件园校区专享，每个账号可领取一次。</p>
        ${hlc908_user.coupon_claimed
          ? '<p>已领取 · 可在购物车查看领券状态</p><a class="hlc908_primary_btn" href="./cart.html">去购物车</a>'
          : '<button type="button" class="hlc908_primary_btn hlc908_profile_coupon_btn">一键领取</button>'}
      </div>`;
    case 'member':
      return `<div class="hlc908_record_box">
        <h3>校园黄金会员</h3>
        <p>每完成一笔订单点亮一颗星，最多显示五颗。</p>
        <a href="#coupon">校园神券 · ${hlc908_user.coupon_claimed ? '已领取' : '待领取'} ›</a>
        <a href="./video.html?channel=drink">饮品精选 ›</a><a href="#paid">查看待使用订单 ›</a>
      </div>`;
    case 'wallet': {
      const hlc908_settled = hlc908_billedOrders();
      const hlc908_total = hlc908_settled.reduce((hlc908_sum, hlc908_o) => hlc908_sum + hlc908_o.total_cents, 0);
      return `<div class="hlc908_record_box">
        <p>累计消费</p><h2>¥${hlc908_formatCents(hlc908_total)}</h2>
        <p>共 ${hlc908_settled.length} 笔，含已支付及已完成订单</p>
        <a href="#orders">查看全部订单 ›</a>
      </div>` + hlc908_orderCards(hlc908_settled);
    }
    default:
      return hlc908_renderOrderTab(hlc908_page);
  }
}

function hlc908_renderProfilePage() {
  const hlc908_page = location.hash.slice(1);
  const hlc908_detail = Object.hasOwn(hlc908_pageTitles, hlc908_page) || Boolean(hlc908_profileState.error);
  document.querySelector('.hlc908_profile_dashboard').hidden = hlc908_detail;
  document.querySelector('.hlc908_profile_detail').hidden = !hlc908_detail;
  document.querySelector('.hlc908_profile_detail h2').textContent = hlc908_pageTitles[hlc908_page] || '我的';
  const hlc908_panel = document.querySelector('.hlc908_profile_panel');
  if (!hlc908_detail) {
    hlc908_panel.innerHTML = '';
  } else if (hlc908_profileState.error) {
    hlc908_panel.innerHTML = hlc908_renderEmptyState(hlc908_profileState.error, '重新加载', './profile.html');
  } else {
    hlc908_panel.innerHTML = hlc908_profileState.ready ? hlc908_renderAccountPage(hlc908_page) : '正在加载…';
  }
}

async function hlc908_claimCoupon(hlc908_btn) {
  const hlc908_user = hlc908_profileState.user;
  if (!hlc908_user) {
    location.href = hlc908_loginUrl();
    return;
  }
  hlc908_btn.disabled = true;
  try {
    await hlc908_api('/user/coupon', { method: 'POST', body: {} });
    hlc908_user.coupon_claimed = 1;
    hlc908_setAuth(hlc908_getToken(), hlc908_user);
    hlc908_renderDashboard();
    hlc908_renderProfilePage();
    hlc908_toast('会员神券已到账');
  } catch (hlc908_err) {
    hlc908_btn.disabled = false;
    hlc908_toast(hlc908_err.message);
  }
}

// 汇总所有分页，避免账单和状态角标只统计第一页。
async function hlc908_loadProfileList(hlc908_endpoint) {
  const hlc908_rows = [];
  for (let hlc908_page = 1; ; hlc908_page++) {
    const hlc908_data = await hlc908_api(`/${hlc908_endpoint}?page=${hlc908_page}&size=100`, { redirectOn401: false });
    hlc908_rows.push(...hlc908_data.list);
    if (hlc908_rows.length >= hlc908_data.total || !hlc908_data.list.length) return hlc908_rows;
  }
}

async function hlc908_loadProfile() {
  const hlc908_token = hlc908_getToken();
  try {
    const [hlc908_products, hlc908_user, hlc908_orders] = await Promise.all([
      hlc908_loadProfileList('products'),
      hlc908_token ? hlc908_api('/user/profile', { redirectOn401: false }) : null,
      hlc908_token ? hlc908_loadProfileList('orders') : []
    ]);
    if (hlc908_token !== hlc908_getToken()) return hlc908_loadProfile();
    Object.assign(hlc908_profileState, { products: hlc908_products, user: hlc908_user, orders: hlc908_orders, reviews: null, ready: true, error: '' });
    if (hlc908_user) hlc908_setAuth(hlc908_token, hlc908_user);
    hlc908_renderDashboard();
    hlc908_loadReviewQueue();
  } catch (hlc908_err) {
    if (hlc908_err.hlc908_status === 401 && hlc908_token) return hlc908_loadProfile();
    hlc908_profileState.error = hlc908_err.message;
  }
  hlc908_renderProfilePage();
}

function hlc908_initProfile() {
  const hlc908_hero = document.querySelector('.hlc908_user_hero');
  const hlc908_syncHeader = () => hlc908_hero.classList.toggle('hlc908_compact', window.scrollY > 68);
  window.addEventListener('scroll', hlc908_syncHeader, { passive: true });
  hlc908_syncHeader();
  const hlc908_tools = {
    charity: ['我的公益记录', '志愿活动与服务时长'],
    join: ['入驻美团 · 申请草稿', '店铺名称、经营品类'],
    merchant: ['添加商户 · 本地商户簿', '商户名称与地址'],
    jobs: ['工作兼职 · 求职备忘', '岗位与面试安排', true],
    carbon: ['我的碳账户 · 低碳记录', '记录步行、自备餐具等低碳行动']
  };
  hlc908_renderBottomNav('profile');
  hlc908_bindQuickAdd(document.querySelector('.hlc908_feed_grid'));
  document.querySelector('.hlc908_profile_shell').addEventListener('click', (hlc908_event) => {
    const hlc908_tool = hlc908_event.target.closest('[data-tool]')?.dataset.tool;
    if (hlc908_tool && Object.hasOwn(hlc908_tools, hlc908_tool)) return hlc908_openNotebook(hlc908_tool, ...hlc908_tools[hlc908_tool]);
    const hlc908_score = hlc908_event.target.closest('[data-score]')?.dataset.score;
    if (hlc908_score || hlc908_event.target.closest('.hlc908_survey_close')) {
      localStorage.setItem(hlc908_surveyKey(), hlc908_score || 'closed');
      hlc908_renderSurvey();
    }
    if (hlc908_event.target.closest('.hlc908_survey_reset')) {
      localStorage.removeItem(hlc908_surveyKey());
      hlc908_renderSurvey();
      location.hash = 'survey';
    }
    const hlc908_claim = hlc908_event.target.closest('.hlc908_profile_coupon_btn');
    if (hlc908_claim) return hlc908_claimCoupon(hlc908_claim);
    if (hlc908_event.target.closest('.hlc908_logout_btn')) {
      if (!confirm('重置此浏览器保存的购物车、订单和收藏等演示数据？')) return;
      for (const hlc908_key of Object.keys(localStorage)) {
        if (hlc908_key.startsWith('hlc908_pages_')) localStorage.removeItem(hlc908_key);
      }
      location.replace('./profile.html');
      return;
    }
    const hlc908_unfav = hlc908_event.target.closest('[data-unfav]');
    if (hlc908_unfav) {
      const hlc908_id = Number(hlc908_unfav.dataset.unfav);
      hlc908_saveStorageList(hlc908_storageKeys.favorites, hlc908_getStorageList(hlc908_storageKeys.favorites).filter((hlc908_x) => Number(hlc908_x) !== hlc908_id));
      hlc908_renderProfilePage();
      hlc908_toast('已取消收藏');
    }
    if (hlc908_event.target.closest('.hlc908_clear_history_btn')) {
      hlc908_saveStorageList(hlc908_storageKeys.history, []);
      hlc908_renderProfilePage();
      hlc908_toast('已清空浏览记录');
    }
  });
  window.addEventListener('hashchange', (hlc908_event) => {
    hlc908_renderProfilePage();
    if (hlc908_event.newURL.endsWith('#survey')) document.querySelector('.hlc908_survey').scrollIntoView({ block: 'center' });
    else window.scrollTo(0, 0);
  });
  window.addEventListener('pageshow', (hlc908_event) => {
    if (hlc908_event.persisted) hlc908_loadProfile();
  });
  hlc908_renderProfilePage();
  hlc908_loadProfile();
}

document.addEventListener('DOMContentLoaded', hlc908_initProfile);
