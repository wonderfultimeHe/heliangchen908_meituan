const hlc908_detailState = {
  id: 0,
  product: null,
  qty: 1,
  rating: 5
};

function hlc908_recordHistory(hlc908_id) {
  const hlc908_num = Number(hlc908_id);
  if (!Number.isInteger(hlc908_num) || hlc908_num <= 0) return;
  const hlc908_next = [hlc908_num, ...hlc908_getStorageList(hlc908_storageKeys.history).filter((hlc908_x) => Number(hlc908_x) !== hlc908_num)].slice(0, 30);
  hlc908_saveStorageList(hlc908_storageKeys.history, hlc908_next);
}

function hlc908_isFav(hlc908_id) {
  return hlc908_getStorageList(hlc908_storageKeys.favorites).some((hlc908_x) => Number(hlc908_x) === Number(hlc908_id));
}

function hlc908_updateFavButton() {
  const hlc908_btn = document.querySelector('.hlc908_fav_btn');
  if (!hlc908_btn) return;
  const hlc908_active = hlc908_isFav(hlc908_detailState.id);
  hlc908_btn.setAttribute('aria-pressed', String(hlc908_active));
  hlc908_btn.innerHTML = `<span aria-hidden="true">${hlc908_active ? '★' : '☆'}</span>${hlc908_active ? '已收藏' : '收藏'}`;
}

function hlc908_updateQtyDisplay() {
  const hlc908_val = document.querySelector('.hlc908_qty_value');
  if (hlc908_val) {
    hlc908_val.textContent = String(hlc908_detailState.qty);
  }
}

function hlc908_renderStars(hlc908_score) {
  const hlc908_full = Math.max(0, Math.min(5, Math.round(Number(hlc908_score) || 0)));
  return '★'.repeat(hlc908_full) + '☆'.repeat(5 - hlc908_full);
}

function hlc908_renderDetail(hlc908_data) {
  const hlc908_main = document.querySelector('.hlc908_detail_main');
  const hlc908_actionBar = document.querySelector('.hlc908_detail_actionbar');
  if (!hlc908_main) return;

  hlc908_detailState.product = hlc908_data;
  document.title = `${hlc908_data.title} - 美团校园生活`;

  if (hlc908_actionBar) {
    hlc908_actionBar.hidden = false;
  }
  hlc908_updateFavButton();
  hlc908_updateQtyDisplay();

  const hlc908_discount = hlc908_data.original_price > hlc908_data.price
    ? `${((hlc908_data.price / hlc908_data.original_price) * 10).toFixed(1)}折`
    : '校园精选价';

  const hlc908_tagsHtml = Array.isArray(hlc908_data.tags) && hlc908_data.tags.length
    ? `<div class="hlc908_tags_row">${hlc908_data.tags.map((hlc908_t) => `<span class="hlc908_tag_chip">${hlc908_escapeHtml(hlc908_t)}</span>`).join('')}</div>`
    : '';

  const hlc908_commentsHtml = Array.isArray(hlc908_data.comments) && hlc908_data.comments.length
    ? hlc908_data.comments.map((hlc908_c) => `
      <div class="hlc908_comment_item">
        <div class="hlc908_comment_head">
          <strong>${hlc908_escapeHtml(hlc908_c.nickname || '校园用户')}</strong>
          <span class="hlc908_comment_stars">${hlc908_renderStars(hlc908_c.rating)}</span>
        </div>
        <p class="hlc908_comment_text">${hlc908_escapeHtml(hlc908_c.content)}</p>
        <small class="hlc908_comment_time">${hlc908_escapeHtml(hlc908_c.created_at)}</small>
      </div>
    `).join('')
    : '<p class="hlc908_detail_empty">暂无同学评价，欢迎成为首位评价者。</p>';

  const hlc908_relatedHtml = Array.isArray(hlc908_data.recommendations) && hlc908_data.recommendations.length
    ? hlc908_data.recommendations.map((hlc908_r) => `
      <a class="hlc908_prod_card hlc908_prod_link" href="./detail.html?id=${hlc908_r.id}">
        <img class="hlc908_prod_cover" src="${hlc908_imgSrc(hlc908_r.image)}" alt="${hlc908_escapeHtml(hlc908_r.title)}">
        <div class="hlc908_prod_body">
          <div class="hlc908_prod_title">${hlc908_escapeHtml(hlc908_r.title)}</div>
          <div class="hlc908_prod_shop">${hlc908_escapeHtml(hlc908_r.shop)}</div>
          <strong class="hlc908_price_now"><small>¥</small>${hlc908_formatYuan(hlc908_r.price)}</strong>
        </div>
      </a>
    `).join('')
    : '<p class="hlc908_detail_empty">暂无相关推荐</p>';

  hlc908_main.innerHTML = `
    <img class="hlc908_detail_hero" src="${hlc908_imgSrc(hlc908_data.image)}" alt="${hlc908_escapeHtml(hlc908_data.title)}">

    <section class="hlc908_detail_card">
      <div class="hlc908_detail_price_bar">
        <div class="hlc908_price_group">
          <strong class="hlc908_detail_price_main"><small>¥</small>${hlc908_formatYuan(hlc908_data.price)}</strong>
          ${hlc908_data.original_price > hlc908_data.price ? `<del class="hlc908_price_old">¥${hlc908_formatYuan(hlc908_data.original_price)}</del>` : ''}
        </div>
        <span class="hlc908_detail_discount">${hlc908_discount}</span>
      </div>

      <h2 class="hlc908_detail_title">${hlc908_escapeHtml(hlc908_data.title)}</h2>
      <div class="hlc908_prod_stats">
        <strong>★ ${Number(hlc908_data.rating).toFixed(1)}</strong>
        <span>已售 ${hlc908_data.sales}</span>
        <a href="./list.html?category_id=${hlc908_data.category_id}">${hlc908_escapeHtml(hlc908_data.category_name)}</a>
      </div>
      ${hlc908_tagsHtml}
      <a class="hlc908_shop_banner" href="./list.html?kw=${encodeURIComponent(hlc908_data.shop)}">
        <img src="./images/hlc908_store.svg" alt="" width="23" height="23">
        <div>
          <div class="hlc908_shop_name">${hlc908_escapeHtml(hlc908_data.shop)}</div>
          <div class="hlc908_shop_addr">${hlc908_escapeHtml(hlc908_data.address || '大连东软信息学院软件园校区')}</div>
        </div>
        <span aria-hidden="true">›</span>
      </a>
    </section>

    <section class="hlc908_detail_card">
      <h3 class="hlc908_detail_heading">商品介绍</h3>
      <p class="hlc908_detail_description">${hlc908_escapeHtml(hlc908_data.description || '校园精选商家直供，品质保障。')}</p>
    </section>

    <section class="hlc908_detail_card">
      <h3 class="hlc908_detail_heading">同学评价 (${Array.isArray(hlc908_data.comments) ? hlc908_data.comments.length : 0})</h3>
      <div class="hlc908_comment_list">${hlc908_commentsHtml}</div>

      <form class="hlc908_comment_form">
        <div class="hlc908_star_picker" role="group" aria-label="选择评分">
          <span class="hlc908_score_label">我的评分：</span>
          ${[1, 2, 3, 4, 5].map((hlc908_n) => `<button type="button" class="hlc908_star_btn${hlc908_n === hlc908_detailState.rating ? ' hlc908_star_selected' : ''}" data-star="${hlc908_n}">${hlc908_n}★</button>`).join('')}
        </div>
        <textarea class="hlc908_textarea" name="content" required maxlength="300" placeholder="写下你的真实校园用餐体验（提交前请先登录）"></textarea>
        <button type="submit" class="hlc908_primary_btn">发表评价</button>
      </form>
    </section>

    <section class="hlc908_detail_card">
      <h3 class="hlc908_detail_heading">同校相关推荐</h3>
      <div class="hlc908_related_grid">${hlc908_relatedHtml}</div>
    </section>
  `;

  hlc908_main.querySelector('.hlc908_star_picker')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_btn = hlc908_ev.target.closest('[data-star]');
    if (!hlc908_btn) return;
    hlc908_detailState.rating = Number(hlc908_btn.dataset.star);
    hlc908_main.querySelectorAll('.hlc908_star_btn').forEach((hlc908_el) => {
      hlc908_el.classList.toggle('hlc908_star_selected', Number(hlc908_el.dataset.star) === hlc908_detailState.rating);
    });
  });

  hlc908_main.querySelector('.hlc908_comment_form')?.addEventListener('submit', async (hlc908_ev) => {
    hlc908_ev.preventDefault();
    const hlc908_textarea = hlc908_ev.target.querySelector('textarea[name="content"]');
    const hlc908_content = hlc908_textarea ? hlc908_textarea.value.trim() : '';
    if (!hlc908_content) {
      hlc908_toast('请输入评价内容');
      return;
    }
    const hlc908_submitBtn = hlc908_ev.target.querySelector('button[type="submit"]');
    if (hlc908_submitBtn) hlc908_submitBtn.disabled = true;
    try {
      await hlc908_api(`/products/${hlc908_detailState.id}/comments`, {
        method: 'POST',
        body: { rating: hlc908_detailState.rating, content: hlc908_content }
      });
      hlc908_toast('评价发布成功');
      await hlc908_loadDetail();
    } catch (hlc908_err) {
      hlc908_toast(hlc908_err.message);
    } finally {
      if (hlc908_submitBtn) hlc908_submitBtn.disabled = false;
    }
  });
}

async function hlc908_loadDetail() {
  const hlc908_main = document.querySelector('.hlc908_detail_main');
  const hlc908_actionBar = document.querySelector('.hlc908_detail_actionbar');
  const hlc908_params = new URLSearchParams(window.location.search);
  const hlc908_rawId = hlc908_params.get('id') || '1';
  const hlc908_parsedId = Number(hlc908_rawId);

  if (!hlc908_rawId || !Number.isInteger(hlc908_parsedId) || hlc908_parsedId <= 0) {
    if (hlc908_actionBar) hlc908_actionBar.hidden = true;
    if (hlc908_main) {
      hlc908_main.innerHTML = hlc908_renderEmptyState('缺少有效商品 ID 参数（示例：detail.html?id=1）', '返回商品列表', './list.html');
    }
    return;
  }

  hlc908_detailState.id = hlc908_parsedId;
  try {
    const hlc908_data = await hlc908_api(`/products/detail?id=${encodeURIComponent(hlc908_rawId)}`);
    hlc908_recordHistory(hlc908_parsedId);
    hlc908_renderDetail(hlc908_data);
    if (location.hash === '#review') {
      hlc908_main.querySelector('.hlc908_comment_form')?.scrollIntoView({ block: 'center' });
    }
  } catch (hlc908_err) {
    if (hlc908_actionBar) hlc908_actionBar.hidden = true;
    if (hlc908_main) {
      hlc908_main.innerHTML = hlc908_renderEmptyState(`该商品已下架或不存在（${hlc908_err.message}）`, '逛逛其他在售商品', './list.html');
    }
  }
}

function hlc908_openQuickOrderModal() {
  const { product: hlc908_product, qty: hlc908_qty } = hlc908_detailState;
  hlc908_confirmOrder([{ ...hlc908_product, qty: hlc908_qty }], { product_id: hlc908_product.id, qty: hlc908_qty });
}

function hlc908_initDetail() {
  hlc908_refreshCartBadge();
  if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
    document.querySelector('.hlc908_detail_back').addEventListener('click', (hlc908_event) => {
      hlc908_event.preventDefault();
      history.back();
    });
  }

  document.querySelector('.hlc908_fav_btn')?.addEventListener('click', () => {
    if (!hlc908_detailState.id) return;
    const hlc908_saved = hlc908_toggleStoredId(hlc908_storageKeys.favorites, hlc908_detailState.id);
    hlc908_updateFavButton();
    hlc908_toast(hlc908_saved ? '已加入收藏' : '已取消收藏');
  });
  window.addEventListener('pageshow', hlc908_updateFavButton);

  document.querySelector('.hlc908_qty_minus')?.addEventListener('click', () => {
    if (hlc908_detailState.qty > 1) {
      hlc908_detailState.qty -= 1;
      hlc908_updateQtyDisplay();
    }
  });

  document.querySelector('.hlc908_qty_plus')?.addEventListener('click', () => {
    if (hlc908_detailState.qty < 99) {
      hlc908_detailState.qty += 1;
      hlc908_updateQtyDisplay();
    }
  });

  document.querySelector('.hlc908_add_cart_btn')?.addEventListener('click', async (hlc908_ev) => {
    if (!hlc908_detailState.product) return;
    const hlc908_btn = hlc908_ev.currentTarget;
    hlc908_btn.disabled = true;
    try {
      await hlc908_api('/cart', {
        method: 'POST',
        body: { product_id: hlc908_detailState.product.id, qty: hlc908_detailState.qty }
      });
      hlc908_toast('已加入购物车');
      await hlc908_refreshCartBadge();
    } catch (hlc908_err) {
      hlc908_toast(hlc908_err.message);
    } finally {
      hlc908_btn.disabled = false;
    }
  });

  document.querySelector('.hlc908_buy_now_btn')?.addEventListener('click', () => {
    if (!hlc908_detailState.product) return;
    if (!hlc908_getToken()) {
      hlc908_toast('请先登录后再下单');
      const hlc908_back = encodeURIComponent(window.location.pathname + window.location.search);
      window.setTimeout(() => {
        window.location.href = `./login.html?redirect=${hlc908_back}`;
      }, 650);
      return;
    }
    hlc908_openQuickOrderModal();
  });

  hlc908_loadDetail();
}

document.addEventListener('DOMContentLoaded', hlc908_initDetail);
