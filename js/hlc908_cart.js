const hlc908_cartState = {
  items: [],
  filter: 'all',
  manageMode: false,
  marked: new Set(),
  couponClaimed: false
};

function hlc908_activeCart() {
  return hlc908_cartState.items.filter((hlc908_item) => hlc908_item.status === 'active');
}

function hlc908_inactiveCart() {
  return hlc908_cartState.items.filter((hlc908_item) => hlc908_item.status !== 'active');
}

// 管理模式下的勾选只用于移除商品，独立于结算勾选。
function hlc908_cartChecked(hlc908_item) {
  return hlc908_cartState.manageMode ? hlc908_cartState.marked.has(hlc908_item.id) : Boolean(hlc908_item.selected);
}

function hlc908_updateHeaderAndBar() {
  const hlc908_active = hlc908_activeCart();
  const hlc908_inactive = hlc908_inactiveCart();
  const hlc908_selected = hlc908_active.filter(hlc908_cartChecked);
  const hlc908_sum = hlc908_orderTotals(hlc908_selected);
  const hlc908_manage = hlc908_cartState.manageMode;
  const hlc908_manageBtn = document.querySelector('.hlc908_manage_btn');
  const hlc908_bar = document.querySelector('.hlc908_checkout_bar');
  const hlc908_filter = document.querySelector('.hlc908_cart_filter');
  const hlc908_coupon = document.querySelector('.hlc908_coupon_btn');
  const hlc908_all = document.querySelector('.hlc908_select_all_btn');
  const hlc908_submit = document.querySelector('.hlc908_checkout_submit');

  hlc908_showCartCount(hlc908_cartState.items);
  const hlc908_counts = [hlc908_cartState.items, hlc908_active, hlc908_inactive];
  ['全部', '在售', '失效'].forEach((hlc908_label, hlc908_i) => {
    hlc908_filter.options[hlc908_i].textContent = `${hlc908_label} (${hlc908_orderTotals(hlc908_counts[hlc908_i]).qty})`;
  });
  hlc908_filter.value = hlc908_cartState.filter;
  hlc908_manageBtn.hidden = !hlc908_active.length || hlc908_cartState.filter === 'inactive';
  hlc908_manageBtn.textContent = hlc908_manage ? '完成' : '管理';
  hlc908_coupon.textContent = hlc908_cartState.couponClaimed ? '已领取' : '立即领取';
  hlc908_coupon.disabled = hlc908_cartState.couponClaimed;
  hlc908_bar.hidden = hlc908_manageBtn.hidden;
  const hlc908_checked = hlc908_selected.length > 0 && hlc908_selected.length === hlc908_active.length;
  hlc908_all.setAttribute('aria-pressed', String(hlc908_checked));
  hlc908_all.querySelector('.hlc908_cart_check').classList.toggle('hlc908_cart_checked', hlc908_checked);
  document.querySelector('.hlc908_checkout_total').hidden = hlc908_manage;
  document.querySelector('.hlc908_total_price').textContent = '¥' + hlc908_formatCents(hlc908_sum.cents);
  document.querySelector('.hlc908_cart_saving').textContent = hlc908_sum.saved > 0 ? `已省 ¥${hlc908_formatCents(hlc908_sum.saved)}　明细 ⌃` : '';
  hlc908_submit.classList.toggle('hlc908_cart_danger', hlc908_manage);
  hlc908_submit.textContent = (hlc908_manage ? '删除' : '结算') + (hlc908_sum.qty ? ` (${hlc908_sum.qty})` : '');
}

function hlc908_cartRow(hlc908_item) {
  const hlc908_checked = hlc908_cartChecked(hlc908_item);
  return `<div class="hlc908_cart_row">
    <button type="button" class="hlc908_cart_check${hlc908_checked ? ' hlc908_cart_checked' : ''}" data-item-toggle="${hlc908_item.id}"
      aria-pressed="${hlc908_checked}" aria-label="选择${hlc908_escapeHtml(hlc908_item.title)}">✓</button>
    <a href="./detail.html?id=${hlc908_item.product_id}">
      <img class="hlc908_cart_thumb" src="${hlc908_imgSrc(hlc908_item.image)}" alt="${hlc908_escapeHtml(hlc908_item.title)}">
    </a>
    <div class="hlc908_cart_info">
      <a class="hlc908_cart_title" href="./detail.html?id=${hlc908_item.product_id}">${hlc908_escapeHtml(hlc908_item.title)}</a>
      <small class="hlc908_cart_address">${hlc908_escapeHtml(hlc908_item.address)}</small>
      <div class="hlc908_cart_bottom_row">
        <div class="hlc908_price_group">
          <strong class="hlc908_price_now"><small>¥</small>${hlc908_formatYuan(hlc908_item.price)}</strong>
          ${hlc908_item.original_price > hlc908_item.price ? `<del class="hlc908_price_old">¥${hlc908_formatYuan(hlc908_item.original_price)}</del>` : ''}
        </div>
        <button type="button" class="hlc908_edit_qty" aria-label="修改数量，当前${hlc908_item.qty}件" data-edit-qty="${hlc908_item.id}">×${hlc908_item.qty}</button>
      </div>
    </div>
  </div>`;
}

function hlc908_cartGroups(hlc908_active) {
  const hlc908_shops = [...new Set(hlc908_active.map((hlc908_item) => hlc908_item.shop))];
  return hlc908_shops.map((hlc908_shop) => {
    const hlc908_rows = hlc908_active.filter((hlc908_item) => hlc908_item.shop === hlc908_shop);
    const hlc908_checked = hlc908_rows.every(hlc908_cartChecked);
    return `<section class="hlc908_shop_group">
      <div class="hlc908_shop_group_head">
        <button type="button" class="hlc908_cart_check${hlc908_checked ? ' hlc908_cart_checked' : ''}"
          data-shop-toggle="${hlc908_escapeHtml(hlc908_shop)}" aria-pressed="${hlc908_checked}" aria-label="全选店铺商品">✓</button>
        <a href="./list.html?kw=${encodeURIComponent(hlc908_shop)}">${hlc908_escapeHtml(hlc908_shop)}</a>
        <span class="hlc908_shop_tag">到店</span>›
      </div>
      ${hlc908_rows.map(hlc908_cartRow).join('')}
    </section>`;
  }).join('');
}

function hlc908_inactiveRows(hlc908_items) {
  if (!hlc908_items.length) return '';
  return `<section class="hlc908_shop_group hlc908_cart_inactive">
    <div class="hlc908_shop_group_head">
      <span>${hlc908_orderTotals(hlc908_items).qty} 件失效商品</span>
      <button type="button" class="hlc908_clear_unavailable">清空失效商品</button>
    </div>
    ${hlc908_items.map((hlc908_item) => `
      <div class="hlc908_cart_row">
        <img class="hlc908_cart_thumb" src="${hlc908_imgSrc(hlc908_item.image)}" alt="">
        <div class="hlc908_cart_info">
          <strong class="hlc908_cart_title">${hlc908_escapeHtml(hlc908_item.title)}</strong>
          <small>已下架 · 不参与结算</small>
        </div>
        <button type="button" class="hlc908_secondary_btn" data-remove-id="${hlc908_item.id}">移除</button>
      </div>`).join('')}
  </section>`;
}

function hlc908_renderCart() {
  const hlc908_main = document.querySelector('.hlc908_cart_main');
  if (!hlc908_getToken()) {
    hlc908_cartState.items = [];
    hlc908_cartState.couponClaimed = false;
  }
  if (!hlc908_activeCart().length || hlc908_cartState.filter === 'inactive') {
    hlc908_cartState.manageMode = false;
    hlc908_cartState.marked.clear();
  }
  hlc908_updateHeaderAndBar();
  if (!hlc908_getToken()) {
    hlc908_main.innerHTML = hlc908_renderEmptyState('登录后即可查看购物车', '去登录', './login.html?redirect=%2Fcart.html');
    return;
  }
  const hlc908_groups = hlc908_cartState.filter === 'inactive' ? '' : hlc908_cartGroups(hlc908_activeCart());
  const hlc908_inactive = hlc908_cartState.filter === 'active' ? '' : hlc908_inactiveRows(hlc908_inactiveCart());
  const hlc908_empty = hlc908_cartState.filter === 'inactive' ? '没有失效商品' : '暂无可结算商品';
  hlc908_main.innerHTML = (hlc908_groups + hlc908_inactive) || hlc908_renderEmptyState(hlc908_empty, '去逛逛', './index.html');
}

async function hlc908_loadCartData() {
  if (!hlc908_getToken()) return hlc908_renderCart();
  try {
    const [hlc908_cart, hlc908_profile] = await Promise.all([hlc908_api('/cart'), hlc908_api('/user/profile')]);
    hlc908_cartState.items = hlc908_cart.list;
    hlc908_cartState.couponClaimed = Boolean(hlc908_profile.coupon_claimed);
    hlc908_renderCart();
  } catch (hlc908_err) {
    if (!hlc908_getToken()) return hlc908_renderCart();
    document.querySelector('.hlc908_checkout_bar').hidden = true;
    document.querySelector('.hlc908_cart_main').innerHTML = hlc908_renderEmptyState(hlc908_err.message, '重新加载', './cart.html');
  }
}

async function hlc908_editCart(hlc908_action) {
  const hlc908_controls = document.querySelectorAll('.hlc908_cart_shell, .hlc908_checkout_bar');
  hlc908_controls.forEach((hlc908_el) => { hlc908_el.inert = true; });
  try {
    await hlc908_action();
  } catch (hlc908_err) {
    hlc908_toast(hlc908_err.message);
  } finally {
    await hlc908_loadCartData();
    hlc908_controls.forEach((hlc908_el) => { hlc908_el.inert = false; });
  }
}

function hlc908_toggleCartRows(hlc908_rows) {
  if (!hlc908_rows.length) return;
  const hlc908_selected = !hlc908_rows.every(hlc908_cartChecked);
  if (hlc908_cartState.manageMode) {
    for (const hlc908_item of hlc908_rows) {
      if (hlc908_selected) hlc908_cartState.marked.add(hlc908_item.id);
      else hlc908_cartState.marked.delete(hlc908_item.id);
    }
    hlc908_renderCart();
    return;
  }
  hlc908_editCart(async () => {
    if (hlc908_rows.length === hlc908_cartState.items.length && hlc908_rows.length > 1) {
      await hlc908_api('/cart/select-all', { method: 'PUT', body: { selected: hlc908_selected } });
      return;
    }
    for (const hlc908_item of hlc908_rows) {
      if (Boolean(hlc908_item.selected) === hlc908_selected) continue;
      await hlc908_api(`/cart/${hlc908_item.id}`, { method: 'PUT', body: { selected: hlc908_selected } });
    }
  });
}

function hlc908_confirmRemoval(hlc908_items) {
  if (!hlc908_items.length) return hlc908_toast('请勾选要移除的商品');
  hlc908_openModal('移出购物车', `<div class="hlc908_order_sheet">
    <p>确定移除这 ${hlc908_orderTotals(hlc908_items).qty} 件商品吗？</p>
    <button type="button" class="hlc908_primary_btn hlc908_cart_danger hlc908_remove_confirm">确定移除</button>
    <button type="button" class="hlc908_secondary_btn hlc908_remove_cancel">取消</button>
  </div>`);
  document.querySelector('.hlc908_remove_cancel').addEventListener('click', hlc908_closeModal);
  document.querySelector('.hlc908_remove_confirm').addEventListener('click', () => {
    hlc908_closeModal();
    hlc908_editCart(async () => {
      for (const hlc908_item of hlc908_items) await hlc908_api(`/cart/${hlc908_item.id}`, { method: 'DELETE' });
      hlc908_cartState.marked.clear();
      hlc908_cartState.manageMode = false;
      hlc908_toast('已移出购物车');
    });
  });
}

function hlc908_editQuantity(hlc908_item) {
  hlc908_openModal('修改数量', `<form class="hlc908_order_sheet hlc908_quantity_form">
    <div class="hlc908_confirm_row">
      <img src="${hlc908_imgSrc(hlc908_item.image)}" alt="">
      <strong>${hlc908_escapeHtml(hlc908_item.title)}</strong>
      <div class="hlc908_stepper">
        <button type="button" data-delta="-1" aria-label="减少数量">−</button>
        <input name="qty" type="number" inputmode="numeric" aria-label="购买数量" required min="1" step="1" value="${hlc908_item.qty}">
        <button type="button" data-delta="1" aria-label="增加数量">+</button>
      </div>
    </div>
    <button type="submit" class="hlc908_primary_btn">确定</button>
    <button type="button" class="hlc908_secondary_btn hlc908_remove_one">移出购物车</button>
  </form>`);
  const hlc908_form = document.querySelector('.hlc908_quantity_form');
  hlc908_form.addEventListener('click', (hlc908_event) => {
    const hlc908_delta = Number(hlc908_event.target.dataset.delta);
    if (hlc908_delta) hlc908_form.elements.qty.stepUp(hlc908_delta);
    if (hlc908_event.target.closest('.hlc908_remove_one')) hlc908_confirmRemoval([hlc908_item]);
  });
  hlc908_form.addEventListener('submit', (hlc908_event) => {
    hlc908_event.preventDefault();
    const hlc908_qty = hlc908_form.elements.qty.valueAsNumber;
    hlc908_closeModal();
    hlc908_editCart(() => hlc908_api(`/cart/${hlc908_item.id}`, { method: 'PUT', body: { qty: hlc908_qty } }));
  });
}

function hlc908_openCheckoutModal() {
  const hlc908_selected = hlc908_activeCart().filter(hlc908_cartChecked);
  if (hlc908_cartState.manageMode) return hlc908_confirmRemoval(hlc908_selected);
  if (!hlc908_selected.length) return hlc908_toast('请先勾选要结算的在售商品');
  hlc908_confirmOrder(hlc908_selected, { cartIds: hlc908_selected.map((hlc908_item) => hlc908_item.id) }, hlc908_loadCartData);
}

async function hlc908_loadCartSuggestions() {
  const hlc908_section = document.querySelector('.hlc908_cart_suggestions');
  try {
    const hlc908_products = await hlc908_api('/products?size=4&sort=sales');
    hlc908_section.querySelector('.hlc908_list_stack').innerHTML = hlc908_productListHtml(hlc908_products.list);
    hlc908_section.hidden = !hlc908_products.list.length;
  } catch (hlc908_error) {
    console.error('[hlc908_cart_suggestions]', hlc908_error);
  }
}

function hlc908_initCart() {
  hlc908_renderBottomNav('cart');
  document.querySelector('.hlc908_cart_place').textContent = hlc908_getPlace();
  hlc908_bindQuickAdd(document.querySelector('.hlc908_cart_suggestions'), hlc908_loadCartData);

  document.querySelector('.hlc908_cart_filter').addEventListener('change', (hlc908_event) => {
    hlc908_cartState.filter = hlc908_event.target.value;
    hlc908_renderCart();
  });
  document.querySelector('.hlc908_manage_btn').addEventListener('click', () => {
    hlc908_cartState.manageMode = !hlc908_cartState.manageMode;
    hlc908_cartState.marked.clear();
    hlc908_renderCart();
  });

  document.querySelector('.hlc908_coupon_btn')?.addEventListener('click', async () => {
    if (!hlc908_getToken()) {
      hlc908_toast('请先登录后领券');
      window.setTimeout(() => { window.location.href = './login.html?redirect=%2Fcart.html'; }, 600);
      return;
    }
    try {
      await hlc908_api('/user/coupon', { method: 'POST', body: {} });
      hlc908_cartState.couponClaimed = true;
      hlc908_updateHeaderAndBar();
      hlc908_toast('校园神券领取成功');
    } catch (hlc908_err) {
      hlc908_toast(hlc908_err.message);
    }
  });

  document.querySelector('.hlc908_select_all_btn').addEventListener('click', () => hlc908_toggleCartRows(hlc908_activeCart()));
  document.querySelector('.hlc908_checkout_submit').addEventListener('click', hlc908_openCheckoutModal);
  document.querySelector('.hlc908_checkout_total').addEventListener('click', hlc908_openCheckoutModal);
  document.querySelector('.hlc908_cart_main').addEventListener('click', (hlc908_event) => {
    const hlc908_button = hlc908_event.target.closest('button');
    if (!hlc908_button) return;
    const { itemToggle: hlc908_toggle, shopToggle: hlc908_shop, editQty: hlc908_edit, removeId: hlc908_remove } = hlc908_button.dataset;
    if (hlc908_button.classList.contains('hlc908_clear_unavailable')) return hlc908_confirmRemoval(hlc908_inactiveCart());
    if (hlc908_shop !== undefined) return hlc908_toggleCartRows(hlc908_activeCart().filter((hlc908_row) => hlc908_row.shop === hlc908_shop));
    const hlc908_item = hlc908_cartState.items.find((hlc908_row) => hlc908_row.id === Number(hlc908_toggle || hlc908_edit || hlc908_remove));
    if (!hlc908_item) return;
    if (hlc908_toggle) hlc908_toggleCartRows([hlc908_item]);
    if (hlc908_edit) hlc908_editQuantity(hlc908_item);
    if (hlc908_remove) hlc908_confirmRemoval([hlc908_item]);
  });

  hlc908_loadCartData();
  hlc908_loadCartSuggestions();
  window.addEventListener('pageshow', (hlc908_event) => {
    if (hlc908_event.persisted) hlc908_loadCartData();
  });
}

document.addEventListener('DOMContentLoaded', hlc908_initCart);
