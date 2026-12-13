/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-13 | 大模型：GPT-6
 */

const he_cartState = {
  items: [],
  filter: 'all',
  manageMode: false,
  marked: new Set(),
  couponClaimed: false
};

function he_activeCart() {
  return he_cartState.items.filter((he_item) => he_item.status === 'active');
}

function he_inactiveCart() {
  return he_cartState.items.filter((he_item) => he_item.status !== 'active');
}

// 管理模式下的勾选只用于移除商品，独立于结算勾选。
function he_cartChecked(he_item) {
  return he_cartState.manageMode ? he_cartState.marked.has(he_item.id) : Boolean(he_item.selected);
}

function he_updateHeaderAndBar() {
  const he_active = he_activeCart();
  const he_inactive = he_inactiveCart();
  const he_selected = he_active.filter(he_cartChecked);
  const he_sum = he_orderTotals(he_selected);
  const he_manage = he_cartState.manageMode;
  const he_manageBtn = document.querySelector('.he_manage_btn');
  const he_bar = document.querySelector('.he_checkout_bar');
  const he_filter = document.querySelector('.he_cart_filter');
  const he_coupon = document.querySelector('.he_coupon_btn');
  const he_all = document.querySelector('.he_select_all_btn');
  const he_submit = document.querySelector('.he_checkout_submit');

  he_showCartCount(he_cartState.items);
  const he_counts = [he_cartState.items, he_active, he_inactive];
  ['全部', '在售', '失效'].forEach((he_label, he_i) => {
    he_filter.options[he_i].textContent = `${he_label} (${he_orderTotals(he_counts[he_i]).qty})`;
  });
  he_filter.value = he_cartState.filter;
  he_manageBtn.hidden = !he_active.length || he_cartState.filter === 'inactive';
  he_manageBtn.textContent = he_manage ? '完成' : '管理';
  he_coupon.textContent = he_cartState.couponClaimed ? '已领取' : '立即领取';
  he_coupon.disabled = he_cartState.couponClaimed;
  he_bar.hidden = he_manageBtn.hidden;
  const he_checked = he_selected.length > 0 && he_selected.length === he_active.length;
  he_all.setAttribute('aria-pressed', String(he_checked));
  he_all.querySelector('.he_cart_check').classList.toggle('he_cart_checked', he_checked);
  document.querySelector('.he_checkout_total').hidden = he_manage;
  document.querySelector('.he_total_price').textContent = '¥' + he_formatCents(he_sum.cents);
  document.querySelector('.he_cart_saving').textContent = he_sum.saved > 0 ? `已省 ¥${he_formatCents(he_sum.saved)}　明细 ⌃` : '';
  he_submit.classList.toggle('he_cart_danger', he_manage);
  he_submit.textContent = (he_manage ? '删除' : '结算') + (he_sum.qty ? ` (${he_sum.qty})` : '');
}

function he_cartRow(he_item) {
  const he_checked = he_cartChecked(he_item);
  return `<div class="he_cart_row">
    <button type="button" class="he_cart_check${he_checked ? ' he_cart_checked' : ''}" data-item-toggle="${he_item.id}"
      aria-pressed="${he_checked}" aria-label="选择${he_escapeHtml(he_item.title)}">✓</button>
    <a href="./detail.html?id=${he_item.product_id}">
      <img class="he_cart_thumb" src="${he_imgSrc(he_item.image)}" alt="${he_escapeHtml(he_item.title)}">
    </a>
    <div class="he_cart_info">
      <a class="he_cart_title" href="./detail.html?id=${he_item.product_id}">${he_escapeHtml(he_item.title)}</a>
      <small class="he_cart_address">${he_escapeHtml(he_item.address)}</small>
      <div class="he_cart_bottom_row">
        <div class="he_price_group">
          <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_item.price)}</strong>
          ${he_item.original_price > he_item.price ? `<del class="he_price_old">¥${he_formatYuan(he_item.original_price)}</del>` : ''}
        </div>
        <button type="button" class="he_edit_qty" aria-label="修改数量，当前${he_item.qty}件" data-edit-qty="${he_item.id}">×${he_item.qty}</button>
      </div>
    </div>
  </div>`;
}

function he_cartGroups(he_active) {
  const he_shops = [...new Set(he_active.map((he_item) => he_item.shop))];
  return he_shops.map((he_shop) => {
    const he_rows = he_active.filter((he_item) => he_item.shop === he_shop);
    const he_checked = he_rows.every(he_cartChecked);
    return `<section class="he_shop_group">
      <div class="he_shop_group_head">
        <button type="button" class="he_cart_check${he_checked ? ' he_cart_checked' : ''}"
          data-shop-toggle="${he_escapeHtml(he_shop)}" aria-pressed="${he_checked}" aria-label="全选店铺商品">✓</button>
        <a href="./list.html?kw=${encodeURIComponent(he_shop)}">${he_escapeHtml(he_shop)}</a>
        <span class="he_shop_tag">到店</span>›
      </div>
      ${he_rows.map(he_cartRow).join('')}
    </section>`;
  }).join('');
}

function he_inactiveRows(he_items) {
  if (!he_items.length) return '';
  return `<section class="he_shop_group he_cart_inactive">
    <div class="he_shop_group_head">
      <span>${he_orderTotals(he_items).qty} 件失效商品</span>
      <button type="button" class="he_clear_unavailable">清空失效商品</button>
    </div>
    ${he_items.map((he_item) => `
      <div class="he_cart_row">
        <img class="he_cart_thumb" src="${he_imgSrc(he_item.image)}" alt="">
        <div class="he_cart_info">
          <strong class="he_cart_title">${he_escapeHtml(he_item.title)}</strong>
          <small>已下架 · 不参与结算</small>
        </div>
        <button type="button" class="he_secondary_btn" data-remove-id="${he_item.id}">移除</button>
      </div>`).join('')}
  </section>`;
}

function he_renderCart() {
  const he_main = document.querySelector('.he_cart_main');
  if (!he_getToken()) {
    he_cartState.items = [];
    he_cartState.couponClaimed = false;
  }
  if (!he_activeCart().length || he_cartState.filter === 'inactive') {
    he_cartState.manageMode = false;
    he_cartState.marked.clear();
  }
  he_updateHeaderAndBar();
  if (!he_getToken()) {
    he_main.innerHTML = he_renderEmptyState('登录后即可查看购物车', '去登录', './login.html?redirect=%2Fcart.html');
    return;
  }
  const he_groups = he_cartState.filter === 'inactive' ? '' : he_cartGroups(he_activeCart());
  const he_inactive = he_cartState.filter === 'active' ? '' : he_inactiveRows(he_inactiveCart());
  const he_empty = he_cartState.filter === 'inactive' ? '没有失效商品' : '暂无可结算商品';
  he_main.innerHTML = (he_groups + he_inactive) || he_renderEmptyState(he_empty, '去逛逛', './index.html');
}

async function he_loadCartData() {
  if (!he_getToken()) return he_renderCart();
  try {
    const [he_cart, he_profile] = await Promise.all([he_api('/cart'), he_api('/user/profile')]);
    he_cartState.items = he_cart.list;
    he_cartState.couponClaimed = Boolean(he_profile.coupon_claimed);
    he_renderCart();
  } catch (he_err) {
    if (!he_getToken()) return he_renderCart();
    document.querySelector('.he_checkout_bar').hidden = true;
    document.querySelector('.he_cart_main').innerHTML = he_renderEmptyState(he_err.message, '重新加载', './cart.html');
  }
}

async function he_editCart(he_action) {
  const he_controls = document.querySelectorAll('.he_cart_shell, .he_checkout_bar');
  he_controls.forEach((he_el) => { he_el.inert = true; });
  try {
    await he_action();
  } catch (he_err) {
    he_toast(he_err.message);
  } finally {
    await he_loadCartData();
    he_controls.forEach((he_el) => { he_el.inert = false; });
  }
}

function he_toggleCartRows(he_rows) {
  if (!he_rows.length) return;
  const he_selected = !he_rows.every(he_cartChecked);
  if (he_cartState.manageMode) {
    for (const he_item of he_rows) {
      if (he_selected) he_cartState.marked.add(he_item.id);
      else he_cartState.marked.delete(he_item.id);
    }
    he_renderCart();
    return;
  }
  he_editCart(async () => {
    if (he_rows.length === he_cartState.items.length && he_rows.length > 1) {
      await he_api('/cart/select-all', { method: 'PUT', body: { selected: he_selected } });
      return;
    }
    for (const he_item of he_rows) {
      if (Boolean(he_item.selected) === he_selected) continue;
      await he_api(`/cart/${he_item.id}`, { method: 'PUT', body: { selected: he_selected } });
    }
  });
}

function he_confirmRemoval(he_items) {
  if (!he_items.length) return he_toast('请勾选要移除的商品');
  he_openModal('移出购物车', `<div class="he_order_sheet">
    <p>确定移除这 ${he_orderTotals(he_items).qty} 件商品吗？</p>
    <button type="button" class="he_primary_btn he_cart_danger he_remove_confirm">确定移除</button>
    <button type="button" class="he_secondary_btn he_remove_cancel">取消</button>
  </div>`);
  document.querySelector('.he_remove_cancel').addEventListener('click', he_closeModal);
  document.querySelector('.he_remove_confirm').addEventListener('click', () => {
    he_closeModal();
    he_editCart(async () => {
      for (const he_item of he_items) await he_api(`/cart/${he_item.id}`, { method: 'DELETE' });
      he_cartState.marked.clear();
      he_cartState.manageMode = false;
      he_toast('已移出购物车');
    });
  });
}

function he_editQuantity(he_item) {
  he_openModal('修改数量', `<form class="he_order_sheet he_quantity_form">
    <div class="he_confirm_row">
      <img src="${he_imgSrc(he_item.image)}" alt="">
      <strong>${he_escapeHtml(he_item.title)}</strong>
      <div class="he_stepper">
        <button type="button" data-delta="-1" aria-label="减少数量">−</button>
        <input name="qty" type="number" inputmode="numeric" aria-label="购买数量" required min="1" step="1" value="${he_item.qty}">
        <button type="button" data-delta="1" aria-label="增加数量">+</button>
      </div>
    </div>
    <button type="submit" class="he_primary_btn">确定</button>
    <button type="button" class="he_secondary_btn he_remove_one">移出购物车</button>
  </form>`);
  const he_form = document.querySelector('.he_quantity_form');
  he_form.addEventListener('click', (he_event) => {
    const he_delta = Number(he_event.target.dataset.delta);
    if (he_delta) he_form.elements.qty.stepUp(he_delta);
    if (he_event.target.closest('.he_remove_one')) he_confirmRemoval([he_item]);
  });
  he_form.addEventListener('submit', (he_event) => {
    he_event.preventDefault();
    const he_qty = he_form.elements.qty.valueAsNumber;
    he_closeModal();
    he_editCart(() => he_api(`/cart/${he_item.id}`, { method: 'PUT', body: { qty: he_qty } }));
  });
}

function he_openCheckoutModal() {
  const he_selected = he_activeCart().filter(he_cartChecked);
  if (he_cartState.manageMode) return he_confirmRemoval(he_selected);
  if (!he_selected.length) return he_toast('请先勾选要结算的在售商品');
  he_confirmOrder(he_selected, { cartIds: he_selected.map((he_item) => he_item.id) }, he_loadCartData);
}

async function he_loadCartSuggestions() {
  const he_section = document.querySelector('.he_cart_suggestions');
  try {
    const he_products = await he_api('/products?size=4&sort=sales');
    he_section.querySelector('.he_list_stack').innerHTML = he_productListHtml(he_products.list);
    he_section.hidden = !he_products.list.length;
  } catch (he_error) {
    console.error('[he_cart_suggestions]', he_error);
  }
}

function he_initCart() {
  he_renderBottomNav('cart');
  document.querySelector('.he_cart_place').textContent = he_getPlace();
  he_bindQuickAdd(document.querySelector('.he_cart_suggestions'), he_loadCartData);

  document.querySelector('.he_cart_filter').addEventListener('change', (he_event) => {
    he_cartState.filter = he_event.target.value;
    he_renderCart();
  });
  document.querySelector('.he_manage_btn').addEventListener('click', () => {
    he_cartState.manageMode = !he_cartState.manageMode;
    he_cartState.marked.clear();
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

  document.querySelector('.he_select_all_btn').addEventListener('click', () => he_toggleCartRows(he_activeCart()));
  document.querySelector('.he_checkout_submit').addEventListener('click', he_openCheckoutModal);
  document.querySelector('.he_checkout_total').addEventListener('click', he_openCheckoutModal);
  document.querySelector('.he_cart_main').addEventListener('click', (he_event) => {
    const he_button = he_event.target.closest('button');
    if (!he_button) return;
    const { itemToggle: he_toggle, shopToggle: he_shop, editQty: he_edit, removeId: he_remove } = he_button.dataset;
    if (he_button.classList.contains('he_clear_unavailable')) return he_confirmRemoval(he_inactiveCart());
    if (he_shop !== undefined) return he_toggleCartRows(he_activeCart().filter((he_row) => he_row.shop === he_shop));
    const he_item = he_cartState.items.find((he_row) => he_row.id === Number(he_toggle || he_edit || he_remove));
    if (!he_item) return;
    if (he_toggle) he_toggleCartRows([he_item]);
    if (he_edit) he_editQuantity(he_item);
    if (he_remove) he_confirmRemoval([he_item]);
  });

  he_loadCartData();
  he_loadCartSuggestions();
  window.addEventListener('pageshow', (he_event) => {
    if (he_event.persisted) he_loadCartData();
  });
}

document.addEventListener('DOMContentLoaded', he_initCart);
