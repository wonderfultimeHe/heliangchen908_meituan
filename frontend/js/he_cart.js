/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

const he_cartState = {
  items: [],
  selectedTotalCents: 0,
  manageMode: false,
  couponClaimed: false
};

function he_getActiveItems() {
  return he_cartState.items.filter((he_item) => he_item.status === 'active');
}

function he_getInactiveItems() {
  return he_cartState.items.filter((he_item) => he_item.status !== 'active');
}

function he_updateHeaderAndBar() {
  const he_manageBtn = document.querySelector('.he_manage_btn');
  const he_bar = document.querySelector('.he_checkout_bar');
  const he_allCheck = document.querySelector('.he_all_check');
  const he_totalPrice = document.querySelector('.he_total_price');
  const he_submitBtn = document.querySelector('.he_checkout_submit');
  const he_couponBtn = document.querySelector('.he_coupon_btn');

  if (he_manageBtn) {
    he_manageBtn.textContent = he_cartState.manageMode ? '完成' : '管理';
  }
  if (he_couponBtn) {
    he_couponBtn.textContent = he_cartState.couponClaimed ? '已领取' : '立即领取';
    he_couponBtn.disabled = he_cartState.couponClaimed;
  }

  const he_active = he_getActiveItems();
  if (he_bar) {
    he_bar.hidden = !he_getToken() || he_cartState.items.length === 0;
  }

  const he_allSelected = he_active.length > 0 && he_active.every((he_item) => Boolean(he_item.selected));
  if (he_allCheck) {
    he_allCheck.classList.toggle('he_cart_checked', he_allSelected);
  }
  if (he_totalPrice) {
    he_totalPrice.textContent = `¥${he_formatCents(he_cartState.selectedTotalCents)}`;
  }
  if (he_submitBtn) {
    he_submitBtn.textContent = he_cartState.manageMode ? '删除选中' : '提交订单';
  }
}

function he_renderCart() {
  const he_main = document.querySelector('.he_cart_main');
  if (!he_main) return;

  if (!he_getToken()) {
    he_updateHeaderAndBar();
    he_main.innerHTML = he_renderEmptyState(
      '登录后即可查看购物车、领券并提交真实订单',
      '去登录',
      './login.html?redirect=%2Fcart.html'
    );
    return;
  }

  he_updateHeaderAndBar();

  if (!he_cartState.items.length) {
    he_main.innerHTML = he_renderEmptyState('购物车还是空的，去挑选校园美食吧', '去逛逛', './home.html');
    return;
  }

  const he_active = he_getActiveItems();
  const he_inactive = he_getInactiveItems();
  const he_shops = [...new Set(he_active.map((he_item) => he_item.shop))];

  const he_groupsHtml = he_shops.map((he_shop) => {
    const he_rows = he_active.filter((he_item) => he_item.shop === he_shop);
    const he_shopChecked = he_rows.every((he_item) => Boolean(he_item.selected));
    return `
      <section class="he_shop_group">
        <div class="he_shop_group_head">
          <button type="button" class="he_cart_check${he_shopChecked ? ' he_cart_checked' : ''}" data-shop-toggle="${he_escapeHtml(he_shop)}" aria-label="全选店铺商品">✓</button>
          <span>${he_escapeHtml(he_shop)}</span>
          <span class="he_shop_tag">校园到店/自提</span>
        </div>
        ${he_rows.map((he_item) => `
          <div class="he_cart_row">
            <button type="button" class="he_cart_check${he_item.selected ? ' he_cart_checked' : ''}" data-item-toggle="${he_item.id}" data-selected="${he_item.selected ? 1 : 0}" aria-label="勾选商品">✓</button>
            <a href="./detail.html?id=${he_item.product_id}">
              <img class="he_cart_thumb" src="${he_imgSrc(he_item.image)}" alt="${he_escapeHtml(he_item.title)}">
            </a>
            <div class="he_cart_info">
              <a class="he_cart_title" href="./detail.html?id=${he_item.product_id}">${he_escapeHtml(he_item.title)}</a>
              <div class="he_cart_bottom_row">
                <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_item.price)}</strong>
                <div class="he_stepper">
                  <button type="button" data-qty-step="${he_item.id}" data-delta="-1" data-qty="${he_item.qty}" aria-label="减少数量">−</button>
                  <span>${he_item.qty}</span>
                  <button type="button" data-qty-step="${he_item.id}" data-delta="1" data-qty="${he_item.qty}" aria-label="增加数量">+</button>
                </div>
              </div>
            </div>
          </div>
        `).join('')}
      </section>
    `;
  }).join('');

  const he_inactiveHtml = he_inactive.length
    ? `
      <section class="he_shop_group he_cart_inactive">
        <div class="he_shop_group_head">
          <span>已下架失效商品 (${he_inactive.length})</span>
          <span class="he_inactive_badge">不可结算</span>
        </div>
        ${he_inactive.map((he_item) => `
          <div class="he_cart_row">
            <img class="he_cart_thumb" src="${he_imgSrc(he_item.image)}" alt="${he_escapeHtml(he_item.title)}">
            <div class="he_cart_info">
              <span class="he_cart_title">${he_escapeHtml(he_item.title)}</span>
              <div class="he_cart_bottom_row">
                <span class="he_inactive_badge">该商品已被后台下架</span>
                <button type="button" class="he_secondary_btn" data-remove-id="${he_item.id}">移出购物车</button>
              </div>
            </div>
          </div>
        `).join('')}
      </section>
    `
    : '';

  he_main.innerHTML = (he_groupsHtml || '') + he_inactiveHtml;
}

async function he_loadCartData() {
  if (!he_getToken()) {
    he_renderCart();
    return;
  }
  try {
    const [he_cartData, he_profileData] = await Promise.all([
      he_api('/cart'),
      he_api('/user/profile')
    ]);
    he_cartState.items = he_cartData.list || [];
    he_cartState.selectedTotalCents = he_cartData.selected_total_cents || 0;
    he_cartState.couponClaimed = Boolean(he_profileData.coupon_claimed);
    he_renderCart();
  } catch (he_err) {
    const he_main = document.querySelector('.he_cart_main');
    if (he_main && he_getToken()) {
      he_main.innerHTML = he_renderEmptyState(`加载失败：${he_err.message}`, '重新加载', './cart.html');
    }
  }
}

function he_openCheckoutModal() {
  const he_selectedActive = he_getActiveItems().filter((he_item) => Boolean(he_item.selected));
  if (!he_selectedActive.length) {
    he_toast('请先勾选要结算的在售商品');
    return;
  }

  const he_selectedInactive = he_cartState.items.filter((he_item) => he_item.status !== 'active' && Boolean(he_item.selected));
  if (he_selectedInactive.length) {
    he_toast('请先取消勾选或移除已下架商品');
    return;
  }

  const he_totalCents = he_selectedActive.reduce(
    (he_sum, he_item) => he_sum + Math.round(he_item.price * 100) * he_item.qty,
    0
  );

  he_openModal(
    '确认提交订单',
    `<form class="he_cart_checkout_form" style="display:flex;flex-direction:column;gap:10px;">
      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px;font-size:13px;">
        <div>共选中 <strong>${he_selectedActive.length}</strong> 项校园商品</div>
        <div style="margin-top:4px;font-size:15px;color:#eb402c;"><strong>实付金额：¥${he_formatCents(he_totalCents)}</strong></div>
      </div>
      <input class="he_input_field" name="remark" maxlength="80" placeholder="订单备注（如：放食堂取餐架 / 少冰）">
      <button type="submit" class="he_primary_btn">立即下单</button>
    </form>`
  );

  const he_form = document.querySelector('.he_cart_checkout_form');
  he_form?.addEventListener('submit', async (he_ev) => {
    he_ev.preventDefault();
    const he_btn = he_form.querySelector('button[type="submit"]');
    const he_remark = he_form.querySelector('input[name="remark"]')?.value.trim() || '';
    if (he_btn) he_btn.disabled = true;

    try {
      const he_order = await he_api('/orders', {
        method: 'POST',
        body: { cartIds: he_selectedActive.map((he_item) => he_item.id), remark: he_remark }
      });
      await he_loadCartData();
      he_openModal(
        '下单成功',
        `<div style="display:flex;flex-direction:column;gap:10px;font-size:13.5px;">
          <p><strong>订单号：</strong>${he_escapeHtml(he_order.order_no)}</p>
          <p><strong>实付金额：</strong><span style="color:#eb402c;font-weight:700;">¥${he_formatCents(he_order.total_cents)}</span></p>
          <div style="display:flex;gap:8px;">
            <a class="he_primary_btn" href="./profile.html" style="flex:1;">查看我的订单</a>
            <a class="he_secondary_btn" href="./home.html" style="flex:1;">返回首页</a>
          </div>
        </div>`
      );
    } catch (he_err) {
      he_toast(he_err.message);
      if (he_btn) he_btn.disabled = false;
    }
  });
}

function he_initCart() {
  he_renderBottomNav('cart');

  document.querySelector('.he_manage_btn')?.addEventListener('click', () => {
    he_cartState.manageMode = !he_cartState.manageMode;
    he_renderCart();
  });

  document.querySelector('.he_coupon_btn')?.addEventListener('click', async () => {
    if (!he_getToken()) {
      he_toast('请先登录后领券');
      window.setTimeout(() => { window.location.href = './login.html?redirect=%2Fcart.html'; }, 600);
      return;
    }
    try {
      await he_api('/user/coupon', { method: 'POST', body: {} });
      he_cartState.couponClaimed = true;
      he_updateHeaderAndBar();
      he_toast('校园神券领取成功');
    } catch (he_err) {
      he_toast(he_err.message);
    }
  });

  document.querySelector('.he_select_all_btn')?.addEventListener('click', async () => {
    const he_active = he_getActiveItems();
    const he_nextSelected = !(he_active.length > 0 && he_active.every((he_item) => Boolean(he_item.selected)));
    try {
      await he_api('/cart/select-all', { method: 'PUT', body: { selected: he_nextSelected } });
      await he_loadCartData();
    } catch (he_err) {
      he_toast(he_err.message);
    }
  });

  document.querySelector('.he_checkout_submit')?.addEventListener('click', async () => {
    if (he_cartState.manageMode) {
      const he_selected = he_cartState.items.filter((he_item) => Boolean(he_item.selected));
      if (!he_selected.length) {
        he_toast('请先勾选要删除的商品');
        return;
      }
      try {
        for (const he_item of he_selected) {
          await he_api(`/cart/${he_item.id}`, { method: 'DELETE' });
        }
        he_toast('已删除选中商品');
        await he_loadCartData();
      } catch (he_err) {
        he_toast(he_err.message);
      }
      return;
    }
    he_openCheckoutModal();
  });

  document.querySelector('.he_cart_main')?.addEventListener('click', async (he_ev) => {
    const he_itemToggle = he_ev.target.closest('[data-item-toggle]');
    if (he_itemToggle) {
      const he_next = he_itemToggle.dataset.selected === '1' ? 0 : 1;
      try {
        await he_api(`/cart/${he_itemToggle.dataset.itemToggle}`, { method: 'PUT', body: { selected: he_next } });
        await he_loadCartData();
      } catch (he_err) {
        he_toast(he_err.message);
      }
      return;
    }

    const he_shopToggle = he_ev.target.closest('[data-shop-toggle]');
    if (he_shopToggle) {
      const he_shopRows = he_getActiveItems().filter((he_item) => he_item.shop === he_shopToggle.dataset.shopToggle);
      const he_next = he_shopRows.every((he_item) => Boolean(he_item.selected)) ? 0 : 1;
      try {
        for (const he_row of he_shopRows) {
          await he_api(`/cart/${he_row.id}`, { method: 'PUT', body: { selected: he_next } });
        }
        await he_loadCartData();
      } catch (he_err) {
        he_toast(he_err.message);
      }
      return;
    }

    const he_stepBtn = he_ev.target.closest('[data-qty-step]');
    if (he_stepBtn) {
      const he_id = Number(he_stepBtn.dataset.qtyStep);
      const he_nextQty = Number(he_stepBtn.dataset.qty) + Number(he_stepBtn.dataset.delta);
      try {
        if (he_nextQty <= 0) {
          await he_api(`/cart/${he_id}`, { method: 'DELETE' });
          he_toast('已从购物车移除');
        } else {
          await he_api(`/cart/${he_id}`, { method: 'PUT', body: { qty: he_nextQty } });
        }
        await he_loadCartData();
      } catch (he_err) {
        he_toast(he_err.message);
      }
      return;
    }

    const he_removeBtn = he_ev.target.closest('[data-remove-id]');
    if (he_removeBtn) {
      try {
        await he_api(`/cart/${he_removeBtn.dataset.removeId}`, { method: 'DELETE' });
        he_toast('已移出失效商品');
        await he_loadCartData();
      } catch (he_err) {
        he_toast(he_err.message);
      }
    }
  });

  he_loadCartData();
}

document.addEventListener('DOMContentLoaded', he_initCart);
