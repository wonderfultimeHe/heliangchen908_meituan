/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

const he_profileState = {
  user: null,
  activeTab: 'orders',
  orders: [],
  products: []
};

const he_statusLabelMap = {
  pending: '待支付',
  paid: '已支付',
  completed: '已完成',
  cancelled: '已取消'
};

function he_renderUserHeader() {
  const he_hero = document.querySelector('.he_user_hero');
  const he_adminSlot = document.querySelector('.he_admin_slot');
  const he_couponBtn = document.querySelector('.he_profile_coupon_btn');
  if (!he_hero) return;

  if (!he_profileState.user) {
    if (he_adminSlot) he_adminSlot.innerHTML = '';
    if (he_couponBtn) {
      he_couponBtn.textContent = '去登录领券';
      he_couponBtn.disabled = false;
    }
    he_hero.innerHTML = `
      <img class="he_avatar_circle" src="/images/kangaroo.png" alt="游客头像">
      <div class="he_user_meta">
        <div class="he_user_name_row">
          <strong class="he_user_name">美团校园游客</strong>
          <span class="he_role_badge">未登录</span>
        </div>
        <div class="he_user_sub">登录后可查看个人订单、领券及管理员后台</div>
      </div>
      <div style="display:flex;gap:6px;">
        <a class="he_primary_btn" href="./login.html?redirect=%2Fprofile.html">登录</a>
        <a class="he_secondary_btn" href="./register.html">注册</a>
      </div>
    `;
    return;
  }

  const he_u = he_profileState.user;
  const he_isAdmin = he_u.role === 'admin';
  he_hero.innerHTML = `
    <img class="he_avatar_circle" src="/images/kangaroo.png" alt="用户头像">
    <div class="he_user_meta">
      <div class="he_user_name_row">
        <strong class="he_user_name">${he_escapeHtml(he_u.nickname || he_u.username)}</strong>
        <span class="he_role_badge">${he_isAdmin ? '管理员' : '校园学生'}</span>
      </div>
      <div class="he_user_sub">@${he_escapeHtml(he_u.username)} · ${he_escapeHtml(he_u.email || he_u.phone || '软件园校区')}</div>
    </div>
    <button type="button" class="he_secondary_btn he_logout_btn">退出</button>
  `;

  if (he_adminSlot) {
    he_adminSlot.innerHTML = he_isAdmin
      ? `<a class="he_admin_banner" href="./admin.html">
          <div>
            <strong>进入后台管理系统与数据仪表盘</strong>
            <span>管理店铺、商品上下架、价格、分类、用户与订单</span>
          </div>
          <span style="font-size:18px;font-weight:700;">›</span>
        </a>`
      : '';
  }

  if (he_couponBtn) {
    he_couponBtn.textContent = he_u.coupon_claimed ? '今日已领取' : '每日领券';
    he_couponBtn.disabled = Boolean(he_u.coupon_claimed);
  }

  he_hero.querySelector('.he_logout_btn')?.addEventListener('click', () => {
    he_clearAuth();
    he_profileState.user = null;
    he_profileState.orders = [];
    he_toast('已退出登录');
    he_renderUserHeader();
    he_renderActiveTab();
  });
}

function he_renderOrderTab() {
  if (!he_profileState.user) {
    return he_renderEmptyState('登录后即可同步个人下单记录', '去登录', './login.html?redirect=%2Fprofile.html');
  }
  if (!he_profileState.orders.length) {
    return he_renderEmptyState('还没有下单记录，去挑选校园美食吧', '去下单', './home.html');
  }

  return he_profileState.orders.map((he_order) => {
    const he_label = he_statusLabelMap[he_order.status] || he_order.status;
    const he_itemsHtml = (he_order.items || []).map((he_it) => `
      <div class="he_order_item_line">
        <span>${he_escapeHtml(he_it.title)} × ${he_it.qty}</span>
        <span>¥${he_formatCents(he_it.unit_cents * he_it.qty)}</span>
      </div>
    `).join('');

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

function he_renderActiveTab() {
  const he_panel = document.querySelector('.he_profile_panel');
  if (!he_panel) return;

  document.querySelectorAll('.he_profile_tab').forEach((he_btn) => {
    he_btn.classList.toggle('he_profile_tab_active', he_btn.dataset.tab === he_profileState.activeTab);
  });

  if (he_profileState.activeTab === 'orders') {
    he_panel.innerHTML = he_renderOrderTab();
  } else if (he_profileState.activeTab === 'favorites') {
    he_panel.innerHTML = he_renderLocalProductList(he_storageKeys.favorites, '暂无收藏商品，去详情页点击收藏吧', 'favorites');
  } else {
    he_panel.innerHTML = he_renderLocalProductList(he_storageKeys.history, '暂无浏览记录', 'history');
  }
}

async function he_initProfile() {
  he_renderBottomNav('profile');

  document.querySelector('.he_profile_tabs')?.addEventListener('click', (he_ev) => {
    const he_btn = he_ev.target.closest('[data-tab]');
    if (!he_btn) return;
    he_profileState.activeTab = he_btn.dataset.tab;
    he_renderActiveTab();
  });

  document.querySelector('.he_profile_coupon_btn')?.addEventListener('click', async () => {
    if (!he_profileState.user) {
      window.location.href = './login.html?redirect=%2Fprofile.html';
      return;
    }
    try {
      await he_api('/user/coupon', { method: 'POST', body: {} });
      he_profileState.user.coupon_claimed = 1;
      he_setAuth(he_getToken(), he_profileState.user);
      he_toast('会员神券已到账');
      he_renderUserHeader();
    } catch (he_err) {
      he_toast(he_err.message);
    }
  });

  document.querySelector('.he_profile_panel')?.addEventListener('click', (he_ev) => {
    const he_unfav = he_ev.target.closest('[data-unfav]');
    if (he_unfav) {
      const he_id = Number(he_unfav.dataset.unfav);
      const he_next = he_getStorageList(he_storageKeys.favorites).map(Number).filter((he_x) => he_x !== he_id);
      he_saveStorageList(he_storageKeys.favorites, he_next);
      he_toast('已取消收藏');
      he_renderActiveTab();
      return;
    }
    if (he_ev.target.closest('.he_clear_history_btn')) {
      he_saveStorageList(he_storageKeys.history, []);
      he_toast('已清空浏览记录');
      he_renderActiveTab();
    }
  });

  const he_jobs = [he_api('/products?size=100')];
  if (he_getToken()) {
    he_jobs.push(
      he_api('/user/profile', { redirectOn401: false }),
      he_api('/orders?page=1&size=20', { redirectOn401: false })
    );
  }

  try {
    const [he_prodRes, he_profRes, he_orderRes] = await Promise.all(he_jobs);
    he_profileState.products = he_prodRes?.list || [];
    if (he_profRes) {
      he_profileState.user = he_profRes;
      he_setAuth(he_getToken(), he_profRes);
    }
    if (he_orderRes) {
      he_profileState.orders = he_orderRes.list || [];
    }
  } catch (he_err) {
    console.error('[he_profile_init_error]', he_err);
  }

  he_renderUserHeader();
  he_renderActiveTab();
}

document.addEventListener('DOMContentLoaded', he_initProfile);
