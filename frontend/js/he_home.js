/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

const he_homeState = {
  categories: [],
  products: [],
  sort: 'default',
  slideIndex: 0,
  slideCount: 0,
  carouselTimer: 0
};

function he_renderPlace() {
  const he_label = document.querySelector('.he_place_label');
  if (he_label) {
    he_label.textContent = he_getPlace();
  }
}

function he_openPlaceModal() {
  const he_presets = [
    '大连东软信息学院(软件园校区)',
    '软件园校区食堂取餐区',
    '软件园校区A座教学楼',
    '软件园路校园步行街'
  ];
  const he_chips = he_presets
    .map((he_addr) => `<button type="button" class="he_history_chip" data-preset="${he_escapeHtml(he_addr)}">${he_escapeHtml(he_addr)}</button>`)
    .join('');

  he_openModal(
    '切换校园收货/自提点',
    `<form class="he_place_form" style="display:flex;flex-direction:column;gap:10px;">
      <input class="he_input_field" name="place" required maxlength="60" value="${he_escapeHtml(he_getPlace())}" placeholder="输入校园地点">
      <div style="display:flex;flex-wrap:wrap;gap:6px;">${he_chips}</div>
      <button type="submit" class="he_primary_btn">保存地址</button>
    </form>`
  );

  const he_form = document.querySelector('.he_place_form');
  if (he_form) {
    he_form.addEventListener('click', (he_ev) => {
      const he_btn = he_ev.target.closest('[data-preset]');
      if (!he_btn) return;
      he_form.querySelector('input[name="place"]').value = he_btn.dataset.preset;
    });
    he_form.addEventListener('submit', (he_ev) => {
      he_ev.preventDefault();
      const he_val = he_form.querySelector('input[name="place"]').value.trim();
      if (!he_val) return;
      he_setPlace(he_val);
      he_renderPlace();
      he_closeModal();
      he_toast('位置已更新');
    });
  }
}

function he_renderCategories(he_categories) {
  const he_grid = document.querySelector('.he_cat_grid');
  if (!he_grid) return;

  const he_cards = he_categories.map((he_cat) => `
    <a class="he_cat_item" href="./list.html?category_id=${he_cat.id}">
      <span class="he_cat_icon_box">
        <img src="${he_imgSrc(he_cat.icon)}" alt="${he_escapeHtml(he_cat.name)}">
        ${he_cat.badge ? `<span class="he_cat_badge">${he_escapeHtml(he_cat.badge)}</span>` : ''}
      </span>
      <span class="he_cat_name">${he_escapeHtml(he_cat.name)}</span>
      <span class="he_cat_count">${Number(he_cat.product_count || 0)}款在售</span>
    </a>
  `);

  he_cards.push(`
    <a class="he_cat_item" href="./list.html">
      <span class="he_cat_icon_box">
        <img src="/images/fast.png" alt="全部商品">
      </span>
      <span class="he_cat_name">全部商品</span>
      <span class="he_cat_count">查看全部</span>
    </a>
  `);

  he_grid.innerHTML = he_cards.join('');
}

function he_moveSlide(he_nextIndex) {
  if (!he_homeState.slideCount) return;
  he_homeState.slideIndex = (he_nextIndex + he_homeState.slideCount) % he_homeState.slideCount;
  const he_track = document.querySelector('.he_carousel_track');
  if (he_track) {
    he_track.style.transform = `translateX(-${he_homeState.slideIndex * 100}%)`;
  }
  document.querySelectorAll('.he_carousel_dot').forEach((he_dot, he_idx) => {
    he_dot.classList.toggle('he_carousel_dot_active', he_idx === he_homeState.slideIndex);
  });
}

function he_startCarouselTimer() {
  window.clearInterval(he_homeState.carouselTimer);
  if (he_homeState.slideCount <= 1) return;
  he_homeState.carouselTimer = window.setInterval(() => {
    he_moveSlide(he_homeState.slideIndex + 1);
  }, 4000);
}

function he_renderCarousel(he_products) {
  const he_box = document.querySelector('.he_carousel');
  if (!he_box) return;

  const he_slides = [...he_products]
    .sort((he_a, he_b) => he_b.sales - he_a.sales || he_b.rating - he_a.rating)
    .slice(0, 3);

  if (!he_slides.length) {
    he_box.innerHTML = '';
    he_box.style.display = 'none';
    return;
  }

  he_box.style.display = 'block';
  he_homeState.slideCount = he_slides.length;
  he_homeState.slideIndex = 0;

  he_box.innerHTML = `
    <div class="he_carousel_track">
      ${he_slides.map((he_item) => `
        <a class="he_carousel_slide" href="./detail.html?id=${he_item.id}">
          <img src="${he_imgSrc(he_item.image)}" alt="${he_escapeHtml(he_item.title)}">
          <div class="he_carousel_overlay">
            <span class="he_carousel_shop">${he_escapeHtml(he_item.shop)}</span>
            <strong class="he_carousel_title">${he_escapeHtml(he_item.title)}</strong>
            <div class="he_carousel_meta">
              <span>¥${he_formatYuan(he_item.price)}</span>
              <span>· 月售 ${he_item.sales}</span>
              <span>· ★ ${Number(he_item.rating || 0).toFixed(1)}</span>
            </div>
          </div>
        </a>
      `).join('')}
    </div>
    <button type="button" class="he_carousel_arrow he_carousel_prev" aria-label="上一张">‹</button>
    <button type="button" class="he_carousel_arrow he_carousel_next" aria-label="下一张">›</button>
    <div class="he_carousel_dots">
      ${he_slides.map((he_item, he_idx) => `<button type="button" class="he_carousel_dot${he_idx === 0 ? ' he_carousel_dot_active' : ''}" data-slide="${he_idx}" aria-label="切换到第${he_idx + 1}张"></button>`).join('')}
    </div>
  `;

  he_box.querySelector('.he_carousel_prev')?.addEventListener('click', () => {
    he_moveSlide(he_homeState.slideIndex - 1);
    he_startCarouselTimer();
  });
  he_box.querySelector('.he_carousel_next')?.addEventListener('click', () => {
    he_moveSlide(he_homeState.slideIndex + 1);
    he_startCarouselTimer();
  });
  he_box.querySelector('.he_carousel_dots')?.addEventListener('click', (he_ev) => {
    const he_dot = he_ev.target.closest('[data-slide]');
    if (!he_dot) return;
    he_moveSlide(Number(he_dot.dataset.slide));
    he_startCarouselTimer();
  });

  let he_touchStartX = 0;
  he_box.addEventListener('touchstart', (he_ev) => {
    he_touchStartX = he_ev.touches[0].clientX;
    window.clearInterval(he_homeState.carouselTimer);
  }, { passive: true });
  he_box.addEventListener('touchend', (he_ev) => {
    const he_diff = he_ev.changedTouches[0].clientX - he_touchStartX;
    if (Math.abs(he_diff) > 36) {
      he_moveSlide(he_homeState.slideIndex + (he_diff < 0 ? 1 : -1));
    }
    he_startCarouselTimer();
  }, { passive: true });

  he_box.addEventListener('mouseenter', () => window.clearInterval(he_homeState.carouselTimer));
  he_box.addEventListener('mouseleave', he_startCarouselTimer);
  he_startCarouselTimer();
}

function he_renderDeals(he_products) {
  const he_deals = document.querySelector('.he_deals_card');
  if (!he_deals) return;

  const he_picks = [...he_products]
    .filter((he_p) => he_p.original_price > he_p.price)
    .sort((he_a, he_b) => (he_b.original_price - he_b.price) / he_b.original_price - (he_a.original_price - he_a.price) / he_a.original_price)
    .slice(0, 2);

  if (!he_picks.length) {
    he_deals.style.display = 'none';
    return;
  }
  he_deals.style.display = 'block';

  he_deals.innerHTML = `
    <div class="he_deals_head">
      <div class="he_deals_title">特价团 <span class="he_deals_tag">天天有低价</span></div>
      <a class="he_chip_link" href="./list.html?sort=price_asc">更多 ›</a>
    </div>
    <div class="he_deals_grid">
      ${he_picks.map((he_p) => {
        const he_off = ((he_p.price / he_p.original_price) * 10).toFixed(1);
        return `
          <a class="he_deal_row" href="./detail.html?id=${he_p.id}">
            <img src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
            <div class="he_deal_info">
              <span class="he_deal_name">${he_escapeHtml(he_p.title)}</span>
              <span class="he_deal_sub">${he_escapeHtml(he_p.shop)} · ${he_off}折</span>
              <div>
                <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_p.price)}</strong>
                <del class="he_price_old">¥${he_formatYuan(he_p.original_price)}</del>
              </div>
            </div>
          </a>
        `;
      }).join('')}
    </div>
  `;
}

function he_renderFeed(he_products) {
  const he_feed = document.querySelector('.he_feed_grid');
  if (!he_feed) return;

  if (!he_products.length) {
    he_feed.innerHTML = `<div style="grid-column:1/-1;">${he_renderEmptyState('当前暂无在售校园商品')}</div>`;
    return;
  }

  he_feed.innerHTML = he_products.map((he_p) => `
    <article class="he_prod_card">
      <a class="he_prod_link" href="./detail.html?id=${he_p.id}">
        <img class="he_prod_cover" src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
      </a>
      <div class="he_prod_body">
        <a class="he_prod_link" href="./detail.html?id=${he_p.id}">
          <h3 class="he_prod_title">${he_escapeHtml(he_p.title)}</h3>
        </a>
        <div class="he_prod_shop">${he_escapeHtml(he_p.shop)} · ${he_escapeHtml(he_p.category_name || '')}</div>
        <div class="he_prod_stats">
          <span>★ ${Number(he_p.rating || 0).toFixed(1)}</span>
          <span style="color:#6b7280;">已售 ${he_p.sales}</span>
        </div>
        <div class="he_prod_price_row">
          <div class="he_price_group">
            <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_p.price)}</strong>
            ${he_p.original_price > he_p.price ? `<del class="he_price_old">¥${he_formatYuan(he_p.original_price)}</del>` : ''}
          </div>
          <button type="button" class="he_quick_add_btn" data-add-id="${he_p.id}" aria-label="加入购物车">+</button>
        </div>
      </div>
    </article>
  `).join('');
}

async function he_loadFeedBySort(he_sort) {
  he_homeState.sort = he_sort;
  document.querySelectorAll('.he_sort_chip').forEach((he_btn) => {
    he_btn.classList.toggle('he_sort_active', he_btn.dataset.sort === he_sort);
  });
  const he_data = await he_api(`/products?size=100&sort=${encodeURIComponent(he_sort)}`);
  he_homeState.products = he_data.list || [];
  he_renderFeed(he_homeState.products);
}

async function he_initHome() {
  he_renderBottomNav('home');
  he_initScrollHelpers();
  he_renderPlace();
  he_renderUserBadge('.he_user_badge');

  document.querySelector('.he_place_btn')?.addEventListener('click', he_openPlaceModal);

  document.querySelector('.he_search_form')?.addEventListener('submit', (he_ev) => {
    he_ev.preventDefault();
    const he_kw = he_ev.target.querySelector('input[name="kw"]')?.value.trim() || '';
    window.location.href = he_kw ? `./list.html?kw=${encodeURIComponent(he_kw)}` : './list.html';
  });

  document.querySelector('.he_sort_bar')?.addEventListener('click', (he_ev) => {
    const he_btn = he_ev.target.closest('[data-sort]');
    if (!he_btn) return;
    he_loadFeedBySort(he_btn.dataset.sort).catch((he_err) => he_toast(he_err.message));
  });

  document.querySelector('.he_feed_grid')?.addEventListener('click', async (he_ev) => {
    const he_addBtn = he_ev.target.closest('[data-add-id]');
    if (!he_addBtn) return;
    he_addBtn.disabled = true;
    try {
      await he_api('/cart', { method: 'POST', body: { product_id: Number(he_addBtn.dataset.addId), qty: 1 } });
      he_toast('已加入购物车');
    } catch (he_err) {
      he_toast(he_err.message);
    } finally {
      he_addBtn.disabled = false;
    }
  });

  try {
    const [he_categories, he_prodData] = await Promise.all([
      he_api('/categories'),
      he_api('/products?size=100&sort=default')
    ]);
    he_homeState.categories = he_categories || [];
    he_homeState.products = he_prodData.list || [];
    he_renderCategories(he_homeState.categories);
    he_renderCarousel(he_homeState.products);
    he_renderDeals(he_homeState.products);
    he_renderFeed(he_homeState.products);
  } catch (he_err) {
    const he_feed = document.querySelector('.he_feed_grid');
    if (he_feed) {
      he_feed.innerHTML = `<div style="grid-column:1/-1;">${he_renderEmptyState(`加载失败：${he_err.message}`, '重新加载', './home.html')}</div>`;
    }
  }
}

document.addEventListener('DOMContentLoaded', he_initHome);
