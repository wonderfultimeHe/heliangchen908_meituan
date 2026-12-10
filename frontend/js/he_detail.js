/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

const he_detailState = {
  id: 0,
  product: null,
  qty: 1,
  rating: 5
};

function he_recordHistory(he_id) {
  const he_num = Number(he_id);
  if (!Number.isInteger(he_num) || he_num <= 0) return;
  const he_next = [he_num, ...he_getStorageList(he_storageKeys.history).filter((he_x) => Number(he_x) !== he_num)].slice(0, 30);
  he_saveStorageList(he_storageKeys.history, he_next);
}

function he_isFav(he_id) {
  return he_getStorageList(he_storageKeys.favorites).some((he_x) => Number(he_x) === Number(he_id));
}

function he_updateFavButton() {
  const he_btn = document.querySelector('.he_fav_btn');
  if (!he_btn) return;
  he_btn.textContent = he_isFav(he_detailState.id) ? '★ 已收藏' : '☆ 收藏';
}

function he_updateQtyDisplay() {
  const he_val = document.querySelector('.he_qty_value');
  if (he_val) {
    he_val.textContent = String(he_detailState.qty);
  }
}

function he_renderStars(he_score) {
  const he_full = Math.max(0, Math.min(5, Math.round(Number(he_score) || 0)));
  return '★'.repeat(he_full) + '☆'.repeat(5 - he_full);
}

function he_renderDetail(he_data) {
  const he_main = document.querySelector('.he_detail_main');
  const he_actionBar = document.querySelector('.he_detail_actionbar');
  if (!he_main) return;

  he_detailState.product = he_data;
  document.title = `${he_data.title} - 美团校园生活`;

  if (he_actionBar) {
    he_actionBar.hidden = false;
  }
  he_updateFavButton();
  he_updateQtyDisplay();

  const he_discount = he_data.original_price > he_data.price
    ? `${((he_data.price / he_data.original_price) * 10).toFixed(1)}折`
    : '校园精选价';

  const he_tagsHtml = Array.isArray(he_data.tags) && he_data.tags.length
    ? `<div class="he_tags_row">${he_data.tags.map((he_t) => `<span class="he_tag_chip">${he_escapeHtml(he_t)}</span>`).join('')}</div>`
    : '';

  const he_commentsHtml = Array.isArray(he_data.comments) && he_data.comments.length
    ? he_data.comments.map((he_c) => `
      <div class="he_comment_item">
        <div class="he_comment_head">
          <strong>${he_escapeHtml(he_c.nickname || '校园用户')}</strong>
          <span class="he_comment_stars">${he_renderStars(he_c.rating)}</span>
        </div>
        <p style="font-size:13.5px;color:#374151;">${he_escapeHtml(he_c.content)}</p>
        <small style="font-size:11.5px;color:#9ca3af;">${he_escapeHtml(he_c.created_at)}</small>
      </div>
    `).join('')
    : '<p style="font-size:13px;color:#6b7280;">暂无同学评价，欢迎成为首位评价者。</p>';

  const he_relatedHtml = Array.isArray(he_data.recommendations) && he_data.recommendations.length
    ? he_data.recommendations.map((he_r) => `
      <a class="he_prod_card he_prod_link" href="./detail.html?id=${he_r.id}">
        <img class="he_prod_cover" src="${he_imgSrc(he_r.image)}" alt="${he_escapeHtml(he_r.title)}">
        <div class="he_prod_body">
          <div class="he_prod_title">${he_escapeHtml(he_r.title)}</div>
          <div class="he_prod_shop">${he_escapeHtml(he_r.shop)}</div>
          <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_r.price)}</strong>
        </div>
      </a>
    `).join('')
    : '<p style="font-size:13px;color:#6b7280;">暂无相关推荐</p>';

  he_main.innerHTML = `
    <img class="he_detail_hero" src="${he_imgSrc(he_data.image)}" alt="${he_escapeHtml(he_data.title)}">

    <section class="he_detail_card">
      <div class="he_detail_price_bar">
        <div class="he_price_group">
          <strong class="he_detail_price_main"><small style="font-size:15px;">¥</small>${he_formatYuan(he_data.price)}</strong>
          ${he_data.original_price > he_data.price ? `<del class="he_price_old">¥${he_formatYuan(he_data.original_price)}</del>` : ''}
        </div>
        <span class="he_detail_discount">${he_discount}</span>
      </div>

      <h2 class="he_detail_title">${he_escapeHtml(he_data.title)}</h2>
      <div style="font-size:12.5px;color:#6b7280;">
        分类：${he_escapeHtml(he_data.category_name || '')} · 评分 ★ ${Number(he_data.rating || 0).toFixed(1)} · 已售 ${he_data.sales}
      </div>
      ${he_tagsHtml}

      <div class="he_shop_banner">
        <div class="he_shop_name">店铺：${he_escapeHtml(he_data.shop)}</div>
        <div class="he_shop_addr">自提/门店地址：${he_escapeHtml(he_data.address || '大连东软信息学院软件园校区')}</div>
      </div>
    </section>

    <section class="he_detail_card">
      <h3 style="font-size:15px;font-weight:700;">商品介绍与使用须知</h3>
      <p style="font-size:14px;color:#374151;">${he_escapeHtml(he_data.description || '校园精选商家直供，品质保障。')}</p>
      <p style="font-size:12.5px;color:#6b7280;">使用规则：周一至周日校园营业时段可用 · 到店扫码或报尾号核销</p>
    </section>

    <section class="he_detail_card">
      <h3 style="font-size:15px;font-weight:700;">同学评价 (${Array.isArray(he_data.comments) ? he_data.comments.length : 0})</h3>
      <div class="he_comment_list">${he_commentsHtml}</div>

      <form class="he_comment_form">
        <div class="he_star_picker" role="group" aria-label="选择评分">
          <span style="font-size:13px;color:#4b5563;">我的评分：</span>
          ${[1, 2, 3, 4, 5].map((he_n) => `<button type="button" class="he_star_btn${he_n === he_detailState.rating ? ' he_star_selected' : ''}" data-star="${he_n}">${he_n}★</button>`).join('')}
        </div>
        <textarea class="he_textarea" name="content" required maxlength="300" placeholder="写下你的真实校园用餐体验（提交前请先登录）"></textarea>
        <button type="submit" class="he_primary_btn">发表评价</button>
      </form>
    </section>

    <section class="he_detail_card">
      <h3 style="font-size:15px;font-weight:700;">同校相关推荐</h3>
      <div class="he_related_grid">${he_relatedHtml}</div>
    </section>
  `;

  he_main.querySelector('.he_star_picker')?.addEventListener('click', (he_ev) => {
    const he_btn = he_ev.target.closest('[data-star]');
    if (!he_btn) return;
    he_detailState.rating = Number(he_btn.dataset.star);
    he_main.querySelectorAll('.he_star_btn').forEach((he_el) => {
      he_el.classList.toggle('he_star_selected', Number(he_el.dataset.star) === he_detailState.rating);
    });
  });

  he_main.querySelector('.he_comment_form')?.addEventListener('submit', async (he_ev) => {
    he_ev.preventDefault();
    const he_textarea = he_ev.target.querySelector('textarea[name="content"]');
    const he_content = he_textarea ? he_textarea.value.trim() : '';
    if (!he_content) {
      he_toast('请输入评价内容');
      return;
    }
    const he_submitBtn = he_ev.target.querySelector('button[type="submit"]');
    if (he_submitBtn) he_submitBtn.disabled = true;
    try {
      await he_api(`/products/${he_detailState.id}/comments`, {
        method: 'POST',
        body: { rating: he_detailState.rating, content: he_content }
      });
      he_toast('评价发布成功');
      await he_loadDetail();
    } catch (he_err) {
      he_toast(he_err.message);
    } finally {
      if (he_submitBtn) he_submitBtn.disabled = false;
    }
  });
}

async function he_loadDetail() {
  const he_main = document.querySelector('.he_detail_main');
  const he_actionBar = document.querySelector('.he_detail_actionbar');
  const he_params = new URLSearchParams(window.location.search);
  const he_rawId = he_params.get('id');
  const he_parsedId = Number(he_rawId);

  if (!he_rawId || !Number.isInteger(he_parsedId) || he_parsedId <= 0) {
    if (he_actionBar) he_actionBar.hidden = true;
    if (he_main) {
      he_main.innerHTML = he_renderEmptyState('缺少有效商品 ID 参数（示例：detail.html?id=1）', '返回商品列表', './list.html');
    }
    return;
  }

  he_detailState.id = he_parsedId;
  try {
    const he_data = await he_api(`/products/detail?id=${encodeURIComponent(he_rawId)}`);
    he_recordHistory(he_parsedId);
    he_renderDetail(he_data);
  } catch (he_err) {
    if (he_actionBar) he_actionBar.hidden = true;
    if (he_main) {
      he_main.innerHTML = he_renderEmptyState(`该商品已下架或不存在（${he_err.message}）`, '逛逛其他在售商品', './list.html');
    }
  }
}

function he_openQuickOrderModal() {
  const he_p = he_detailState.product;
  if (!he_p) return;
  const he_totalCents = Math.round(he_p.price * 100) * he_detailState.qty;

  he_openModal(
    '确认立即下单',
    `<form class="he_quick_order_form" style="display:flex;flex-direction:column;gap:10px;">
      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px;font-size:13px;">
        <div><strong>店铺：</strong>${he_escapeHtml(he_p.shop)}</div>
        <div><strong>商品：</strong>${he_escapeHtml(he_p.title)}</div>
        <div><strong>单价与数量：</strong>¥${he_formatYuan(he_p.price)} × ${he_detailState.qty}</div>
        <div style="margin-top:4px;font-size:15px;color:#eb402c;"><strong>实付金额：¥${he_formatCents(he_totalCents)}</strong></div>
      </div>
      <input class="he_input_field" name="remark" maxlength="80" placeholder="备注（如：少冰三分糖 / 午休自取）">
      <button type="submit" class="he_primary_btn">提交订单</button>
    </form>`
  );

  const he_form = document.querySelector('.he_quick_order_form');
  he_form?.addEventListener('submit', async (he_ev) => {
    he_ev.preventDefault();
    const he_remark = he_form.querySelector('input[name="remark"]')?.value.trim() || '';
    const he_btn = he_form.querySelector('button[type="submit"]');
    if (he_btn) he_btn.disabled = true;

    try {
      const he_cartItem = await he_api('/cart', {
        method: 'POST',
        body: { product_id: he_p.id, qty: he_detailState.qty }
      });
      if (he_cartItem.qty !== he_detailState.qty) {
        await he_api(`/cart/${he_cartItem.id}`, {
          method: 'PUT',
          body: { qty: he_detailState.qty, selected: 1 }
        });
      }
      const he_order = await he_api('/orders', {
        method: 'POST',
        body: { cartIds: [he_cartItem.id], remark: he_remark }
      });

      he_openModal(
        '下单成功',
        `<div style="display:flex;flex-direction:column;gap:10px;font-size:13.5px;">
          <p><strong>订单号：</strong>${he_escapeHtml(he_order.order_no)}</p>
          <p><strong>实付金额：</strong><span style="color:#eb402c;font-weight:700;">¥${he_formatCents(he_order.total_cents)}</span></p>
          <p style="color:#6b7280;">已保存至个人订单列表，可前往“我的”或后台订单管理查看。</p>
          <div style="display:flex;gap:8px;">
            <a class="he_primary_btn" href="./profile.html" style="flex:1;">查看我的订单</a>
            <a class="he_secondary_btn" href="./list.html" style="flex:1;">继续逛逛</a>
          </div>
        </div>`
      );
    } catch (he_err) {
      he_toast(he_err.message);
      if (he_btn) he_btn.disabled = false;
    }
  });
}

function he_initDetail() {
  he_renderUserBadge('.he_user_badge');

  document.querySelector('.he_fav_btn')?.addEventListener('click', () => {
    if (!he_detailState.id) return;
    const he_favs = he_getStorageList(he_storageKeys.favorites).map(Number);
    const he_exists = he_favs.includes(he_detailState.id);
    const he_next = he_exists
      ? he_favs.filter((he_x) => he_x !== he_detailState.id)
      : [he_detailState.id, ...he_favs];
    he_saveStorageList(he_storageKeys.favorites, he_next);
    he_updateFavButton();
    he_toast(he_exists ? '已取消收藏' : '已加入收藏');
  });

  document.querySelector('.he_qty_minus')?.addEventListener('click', () => {
    if (he_detailState.qty > 1) {
      he_detailState.qty -= 1;
      he_updateQtyDisplay();
    }
  });

  document.querySelector('.he_qty_plus')?.addEventListener('click', () => {
    if (he_detailState.qty < 99) {
      he_detailState.qty += 1;
      he_updateQtyDisplay();
    }
  });

  document.querySelector('.he_add_cart_btn')?.addEventListener('click', async (he_ev) => {
    if (!he_detailState.product) return;
    const he_btn = he_ev.currentTarget;
    he_btn.disabled = true;
    try {
      await he_api('/cart', {
        method: 'POST',
        body: { product_id: he_detailState.product.id, qty: he_detailState.qty }
      });
      he_toast('已加入购物车');
    } catch (he_err) {
      he_toast(he_err.message);
    } finally {
      he_btn.disabled = false;
    }
  });

  document.querySelector('.he_buy_now_btn')?.addEventListener('click', () => {
    if (!he_detailState.product) return;
    if (!he_getToken()) {
      he_toast('请先登录后再下单');
      const he_back = encodeURIComponent(window.location.pathname + window.location.search);
      window.setTimeout(() => {
        window.location.href = `/login.html?redirect=${he_back}`;
      }, 650);
      return;
    }
    he_openQuickOrderModal();
  });

  he_loadDetail();
}

document.addEventListener('DOMContentLoaded', he_initDetail);
