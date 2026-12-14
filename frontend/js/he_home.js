/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-14 | 大模型：GPT-6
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
    '大连东软信息学院(软件园校区)G7号公寓',
    '软件园校区食堂取餐区',
    '软件园校区A座教学楼',
    '软件园路校园步行街'
  ];
  const he_chips = he_presets
    .map((he_addr) => `<button type="button" class="he_history_chip" data-preset="${he_escapeHtml(he_addr)}">${he_escapeHtml(he_addr)}</button>`)
    .join('');

  he_openModal(
    '切换校园收货/自提点',
    `<form class="he_place_form">
      <input class="he_input_field" name="place" required maxlength="60" value="${he_escapeHtml(he_getPlace())}" placeholder="输入校园地点">
      <div class="he_suggestions">${he_chips}</div>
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

const he_categoryArt = {
  'tea.jpg': 'he_bubbletea.svg',
  'stirfry.jpg': 'he_pan.svg',
  'pizza.jpg': 'he_pizza.svg',
  'hotpot.jpg': 'he_hotpot.svg',
  'fruit.jpg': 'he_fruit.svg',
  'coffee.jpg': 'he_coffee.svg'
};

function he_renderCategories(he_categories) {
  const he_catalog = he_categories.map((he_cat) => ({
    ...he_cat,
    icon: he_categoryArt[he_cat.icon] || he_cat.icon,
    href: `./list.html?category_id=${he_cat.id}`
  }));
  const he_categoryUrl = (he_name) => he_catalog.find((he_cat) => he_cat.name === he_name)?.href || './list.html';
  const he_plans = {
    health: ['就诊与购药备忘', '填写医院、科室或购药清单'],
    cinema: ['电影演出计划', '填写片名、演出与场馆'],
    errand: ['跑腿代取清单', '填写取件地点和物品'],
    travel: ['机票火车票行程', '填写出发地、目的地与班次']
  };
  const he_shortcuts = [
    ['外卖', 'kangaroo.png', he_categoryUrl('校园简餐')],
    ['团购', 'ticket.png', he_categoryUrl('周末聚餐')],
    ['酒店/旅行', 'hotelicon.png', he_categoryUrl('周边住宿')],
    ['闪购', 'he_fast.svg', './list.html?sort=price_asc'],
    ['看病买药', 'he_medicine.svg', 'health'],
    ['美食', 'cutlery.png', './list.html'],
    ['休闲玩乐', 'he_leisure.svg', './video.html'],
    ['民宿公寓', 'he_house.svg', he_categoryUrl('周边住宿')],
    ['拼好饭', 'rice.png', './list.html?kw=饭', '拼单'],
    ['电影演出', 'he_cat.svg', 'cinema'],
    ['跑腿', 'he_runner.svg', 'errand'],
    ['机票火车票', 'he_trip.svg', 'travel'],
    ['蔬菜水果', 'he_basket.svg', he_categoryUrl('鲜果零食')],
    ['免费水果', 'he_tree.svg', 'fruit', '种果树'],
    ['更多服务', 'he_grid.svg', '']
  ].map(([he_name, he_icon, he_href, he_badge]) => ({
    name: he_name, icon: he_icon, href: he_href, badge: he_badge
  }));
  he_catalog.push(
    { name: '全部分类', icon: 'he_fast.svg', href: './list.html' },
    { name: '我的订单', icon: 'he_orders.svg', href: './profile.html#orders' },
    { name: '收藏', icon: 'he_star.svg', href: './profile.html#favorites' },
    { name: '浏览记录', icon: 'he_history.svg', href: './profile.html#history' },
    { name: '问小团', icon: 'xiaotuan.png', href: './ai.html' },
    { name: '校园客服', icon: 'he_headset.svg', href: './ai.html?persona=support' },
    { name: '项目导航', icon: 'he_menu.svg', href: './portal.html' }
  );
  const he_groups = [he_shortcuts];
  for (let he_i = 0; he_i < he_catalog.length; he_i += 15) {
    he_groups.push(he_catalog.slice(he_i, he_i + 15));
  }

  const he_pages = document.querySelector('.he_cat_pages');
  const he_dots = document.querySelector('.he_cat_dots');
  he_pages.innerHTML = he_groups.map((he_group) => `
    <div class="he_cat_grid">${he_group.map((he_entry) => {
      const he_body = `<span class="he_cat_icon_box">
        <img src="${he_imgSrc(he_entry.icon)}" alt="">
        ${he_entry.badge ? `<span class="he_cat_badge">${he_escapeHtml(he_entry.badge)}</span>` : ''}
      </span><span class="he_cat_name">${he_escapeHtml(he_entry.name)}</span>`;
      if (Object.hasOwn(he_plans, he_entry.href) || he_entry.href === 'fruit') {
        return `<button type="button" class="he_cat_item" data-service="${he_entry.href}">${he_body}</button>`;
      }
      return he_entry.href
        ? `<a class="he_cat_item" href="${he_entry.href}">${he_body}</a>`
        : `<button type="button" class="he_cat_item" data-group="1">${he_body}</button>`;
    }).join('')}</div>`).join('');
  he_dots.innerHTML = he_groups.map((he_group, he_i) =>
    `<button type="button" aria-label="第${he_i + 1}页" data-group="${he_i}" aria-pressed="${he_i === 0}"></button>`
  ).join('');
  document.querySelector('.he_cat_panel').addEventListener('click', (he_event) => {
    const he_service = he_event.target.closest('[data-service]')?.dataset.service;
    if (he_service === 'fruit') return he_openFruitTree(he_categoryUrl('鲜果零食'));
    if (he_service && Object.hasOwn(he_plans, he_service)) {
      return he_openNotebook(he_service, ...he_plans[he_service], true);
    }
    const he_btn = he_event.target.closest('[data-group]');
    if (he_btn) he_pages.scrollLeft = Number(he_btn.dataset.group) * he_pages.clientWidth;
  });
  he_pages.addEventListener('scroll', () => {
    const he_page = Math.round(he_pages.scrollLeft / he_pages.clientWidth);
    he_dots.querySelectorAll('button').forEach((he_dot, he_i) => he_dot.setAttribute('aria-pressed', String(he_page === he_i)));
  }, { passive: true });
}

function he_openFruitTree(he_href) {
  const he_key = `he_mt_tree_${he_getUser()?.id || 'guest'}`;
  const he_today = new Date().toLocaleDateString('sv-SE');
  const he_days = he_getStorageList(he_key);
  const he_done = he_days.includes(he_today);
  he_openModal('免费水果 · 校园果树', `<div class="he_record_box">
    <img class="he_tree_art" src="/images/he_tree.svg" alt="">
    <h3>已浇水 ${he_days.length} 天 · 收获 ${Math.floor(he_days.length / 3)} 个果实</h3>
    <p>每天浇水一次，每 3 天收获一个虚拟水果。本机体验，不兑换实物。</p>
    <button type="button" class="he_primary_btn he_water_tree" ${he_done ? 'disabled' : ''}>${he_done ? '今日已浇水' : '给果树浇水'}</button>
    <a href="${he_href}">选购校园鲜果 ›</a></div>`);
  document.querySelector('.he_water_tree').addEventListener('click', () => {
    he_saveStorageList(he_key, [...he_days, he_today]);
    he_openFruitTree(he_href);
  }, { once: true });
}

function he_moveSlide(he_nextIndex) {
  if (!he_homeState.slideCount) return;
  he_homeState.slideIndex = (he_nextIndex + he_homeState.slideCount) % he_homeState.slideCount;
  const he_track = document.querySelector('.he_carousel_track');
  if (he_track) {
    he_track.dataset.slideIndex = String(he_homeState.slideIndex);
  }
  document.querySelectorAll('.he_carousel_dot').forEach((he_dot, he_idx) => {
    he_dot.classList.toggle('he_carousel_dot_active', he_idx === he_homeState.slideIndex);
  });
}

function he_startCarouselTimer() {
  window.clearInterval(he_homeState.carouselTimer);
  if (he_homeState.slideCount <= 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  he_homeState.carouselTimer = window.setInterval(() => {
    he_moveSlide(he_homeState.slideIndex + 1);
  }, 4000);
}

function he_renderCarousel(he_products) {
  const he_box = document.querySelector('.he_carousel');
  if (!he_box) return;

  const he_slides = he_products;

  if (!he_slides.length) {
    he_box.innerHTML = '';
    he_box.hidden = true;
    return;
  }

  he_box.hidden = false;
  he_homeState.slideCount = he_slides.length;
  he_homeState.slideIndex = 0;

  he_box.innerHTML = `
    <div class="he_carousel_track">
      ${he_slides.map((he_item) => `
        <a class="he_carousel_slide" href="./detail.html?id=${he_item.id}">
          <div class="he_carousel_photo">
            <img src="${he_imgSrc(he_item.image)}" alt="${he_escapeHtml(he_item.title)}">
            <span><b>外卖</b>${he_escapeHtml(he_item.category_name)}</span>
          </div>
          <div class="he_carousel_copy">
            <div class="he_carousel_title"><em>特惠</em>${he_escapeHtml(he_item.shop)}</div>
            <div class="he_carousel_meta"><strong>¥${he_formatYuan(he_item.price)}</strong> ${Number(he_item.rating).toFixed(1)}分　已售${he_item.sales}</div>
            <div class="he_carousel_tags">
              ${(he_item.tags || []).slice(0, 2).map((he_tag) => `<span>${he_escapeHtml(he_tag)}</span>`).join('')}
              ${he_item.original_price > he_item.price ? `<span>省${he_formatYuan(he_item.original_price - he_item.price)}元</span>` : ''}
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

  he_box.addEventListener('touchcancel', he_startCarouselTimer);
  he_box.addEventListener('pointerenter', (he_ev) => {
    if (he_ev.pointerType === 'mouse') window.clearInterval(he_homeState.carouselTimer);
  });
  he_box.addEventListener('pointerleave', he_startCarouselTimer);
  he_startCarouselTimer();
}

function he_renderDeals(he_products) {
  const he_deals = document.querySelector('.he_deals_card');

  const he_picks = [...he_products]
    .filter((he_p) => he_p.original_price > he_p.price)
    .sort((he_a, he_b) => (he_b.original_price - he_b.price) / he_b.original_price - (he_a.original_price - he_a.price) / he_a.original_price)
    .slice(0, 2);

  if (!he_picks.length) {
    he_deals.hidden = true;
    return [];
  }
  he_deals.hidden = false;

  he_deals.innerHTML = `
    <a class="he_deals_head" href="./list.html?sort=price_asc">
      <strong>特价团</strong><b>天天有低价</b><span>›</span>
    </a>
    <div class="he_deals_grid">
      ${he_picks.map((he_p) => {
        const he_off = ((he_p.price / he_p.original_price) * 10).toFixed(1);
        return `
          <a class="he_deal_row" href="./detail.html?id=${he_p.id}">
            <img src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
            <div class="he_deal_info">
              <span class="he_deal_name">${he_escapeHtml(he_p.shop)} · ${he_escapeHtml(he_p.title)}</span>
              <span class="he_deal_sub">${he_off}折</span>
              <div class="he_price_group">
                <strong class="he_price_now"><small>¥</small>${he_formatYuan(he_p.price)}</strong>
                <del class="he_price_old">¥${he_formatYuan(he_p.original_price)}</del>
              </div>
            </div>
          </a>
        `;
      }).join('')}
    </div>
  `;
  return he_picks;
}

function he_renderSpotlight(he_products) {
  const he_spot = document.querySelector('.he_spotlight');
  if (he_products.length < 4) {
    he_spot.hidden = true;
    return;
  }
  const he_food = he_products.filter((he_p) => /餐|小馆|饭/.test(he_p.category_name));
  const he_focus = he_food.length >= 3 ? he_food : he_products;
  const he_picks = [...he_focus].sort((he_a, he_b) => he_b.sales - he_a.sales).slice(0, 3);
  const he_remaining = he_products.filter((he_p) => !he_picks.includes(he_p));
  const he_deals = he_renderDeals(he_remaining);
  he_renderCarousel(he_picks);
  const he_extra = he_remaining.filter((he_p) => !he_deals.includes(he_p));
  const he_left = he_extra.find((he_p) => /餐|小馆/.test(he_p.category_name)) || he_extra[0] || he_remaining[0];
  const he_visit = [...he_products].sort((he_a, he_b) => he_b.rating - he_a.rating || he_a.id - he_b.id)[0];
  document.querySelector('.he_spot_extra').innerHTML = `
    <a class="he_spot_link" href="./detail.html?id=${he_left.id}">
      <img src="${he_imgSrc(he_left.image)}" alt="">
      <strong>${he_escapeHtml(he_left.title)}</strong>
      <span>¥${he_formatYuan(he_left.price)}</span>
    </a>`;
  document.querySelector('.he_spot_video').innerHTML = `
    <a class="he_spot_link" href="./video.html">
      <div class="he_deals_head"><strong>校园探店</strong><b>▶ 去逛逛</b><span>›</span></div>
      <img src="${he_imgSrc(he_visit.image)}" alt="${he_escapeHtml(he_visit.title)}">
      <strong>${he_escapeHtml(he_visit.shop)}</strong>
    </a>`;
}

function he_renderFeed(he_products) {
  const he_feed = document.querySelector('.he_feed_grid');
  if (!he_feed) return;

  if (!he_products.length) {
    he_feed.innerHTML = `<div class="he_feed_message">${he_renderEmptyState('当前暂无在售校园商品')}</div>`;
    return;
  }

  he_feed.innerHTML = he_productGridHtml(he_products);
}

async function he_loadFeedBySort(he_sort) {
  he_homeState.sort = he_sort;
  const he_data = await he_api(`/products?size=100&sort=${encodeURIComponent(he_sort)}`);
  if (he_homeState.sort !== he_sort) return;
  document.querySelectorAll('.he_sort_chip').forEach((he_btn) => {
    const he_active = he_btn.dataset.sort === he_sort;
    he_btn.classList.toggle('he_sort_active', he_active);
    he_btn.setAttribute('aria-pressed', String(he_active));
  });
  he_renderFeed(he_data.list);
}

function he_findProduct() {
  const he_scan = 'BarcodeDetector' in window;
  he_openModal('扫码找商品', `<form class="he_find_form">
    <label>校园商品编号或详情链接<input name="product" class="he_input_field" placeholder="例如 3" required></label>
    <button class="he_primary_btn">查看商品</button>
    ${he_scan ? '<label class="he_secondary_btn">拍照或选择二维码<input type="file" accept="image/*" hidden></label>' : ''}
  </form>`);
  const he_form = document.querySelector('.he_find_form');
  he_form.addEventListener('submit', (he_event) => {
    he_event.preventDefault();
    const he_text = he_form.elements.product.value.trim();
    const he_id = /^\d+$/.test(he_text) ? he_text : he_text.match(/detail\.html\?id=(\d+)/)?.[1];
    if (!he_homeState.products.some((he_product) => he_product.id === Number(he_id))) {
      return he_toast('没有找到对应的在售商品');
    }
    location.href = `./detail.html?id=${Number(he_id)}`;
  });
  he_form.querySelector('[type="file"]')?.addEventListener('change', async (he_event) => {
    const he_file = he_event.target.files[0];
    if (!he_file) return;
    try {
      const he_codes = await new BarcodeDetector({ formats: ['qr_code'] }).detect(he_file);
      if (!he_codes.length) return he_toast('没有识别到二维码，请输入商品编号');
      he_form.elements.product.value = he_codes[0].rawValue;
      he_form.requestSubmit();
    } catch {
      he_toast('当前浏览器无法扫码，请输入商品编号');
    }
  });
}

// 仅在浏览器内比较缩略图的颜色，无需上传照片。
function he_thumbnail(he_image) {
  const he_canvas = document.createElement('canvas');
  he_canvas.width = he_canvas.height = 12;
  const he_ctx = he_canvas.getContext('2d');
  he_ctx.drawImage(he_image, 0, 0, 12, 12);
  return he_ctx.getImageData(0, 0, 12, 12).data;
}

function he_openPhotoSearch() {
  he_openModal('拍照找相似商品', `<div class="he_find_form">
    <p>按图片颜色匹配在售商品。照片只在本机处理。</p>
    <input type="file" accept="image/*" aria-label="选择图片">
    <div class="he_photo_results" aria-live="polite"></div>
  </div>`);
  const he_result = document.querySelector('.he_photo_results');
  he_result.previousElementSibling.addEventListener('change', async (he_event) => {
    const he_file = he_event.target.files[0];
    if (!he_file) return;
    he_result.textContent = '正在匹配…';
    he_event.target.disabled = true;
    try {
      const he_bitmap = await createImageBitmap(he_file);
      const he_pixels = he_thumbnail(he_bitmap);
      he_bitmap.close();
      const he_matches = await Promise.allSettled(he_homeState.products.map(async (he_product) => {
        const he_img = new Image();
        he_img.src = he_imgSrc(he_product.image);
        await he_img.decode();
        const he_diff = he_thumbnail(he_img).reduce((he_sum, he_channel, he_i) =>
          he_sum + Math.abs(he_pixels[he_i] - he_channel), 0);
        return { product: he_product, diff: he_diff };
      }));
      const he_items = he_matches.filter((he_m) => he_m.status === 'fulfilled').map((he_m) => he_m.value)
        .sort((he_a, he_b) => he_a.diff - he_b.diff).slice(0, 3);
      he_result.innerHTML = he_items.map(({ product: he_p }) => `
        <a href="./detail.html?id=${he_p.id}"><img src="${he_imgSrc(he_p.image)}" alt="">${he_escapeHtml(he_p.title)} · ¥${he_formatYuan(he_p.price)}</a>`
      ).join('') || '暂无可匹配的商品';
    } catch {
      he_result.textContent = '图片无法读取，请重新选择';
    } finally {
      he_event.target.disabled = false;
    }
  });
}

async function he_initHome() {
  he_renderBottomNav('home');
  document.querySelector('.he_bottom_active').addEventListener('click', (he_event) => {
    he_event.preventDefault();
    const he_feed = document.querySelector('.he_section_bar');
    const he_search = document.querySelector('.he_sticky_search');
    const he_target = window.scrollY + he_feed.getBoundingClientRect().top - he_search.offsetHeight;
    window.scrollTo({ top: window.scrollY >= he_target - 8 ? 0 : he_target,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
  he_initScrollHelpers();
  he_renderPlace();
  he_bindQuickAdd(document.querySelector('.he_feed_grid'));

  document.querySelector('.he_place_btn')?.addEventListener('click', he_openPlaceModal);
  document.querySelector('.he_scan_btn').addEventListener('click', he_findProduct);
  document.querySelector('.he_photo_btn').addEventListener('click', he_openPhotoSearch);
  if (location.hash === '#place') he_openPlaceModal();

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

  try {
    const [he_categories, he_prodData] = await Promise.all([
      he_api('/categories'),
      he_api('/products?size=100&sort=default')
    ]);
    he_homeState.categories = he_categories || [];
    he_homeState.products = he_prodData.list || [];
    he_renderCategories(he_homeState.categories);
    he_renderSpotlight(he_homeState.products);
    if (he_homeState.sort === 'default') he_renderFeed(he_homeState.products);
  } catch (he_err) {
    const he_feed = document.querySelector('.he_feed_grid');
    if (he_feed) {
      he_feed.innerHTML = `<div class="he_feed_message">${he_renderEmptyState(`加载失败：${he_err.message}`, '重新加载', './index.html')}</div>`;
    }
  }
}

document.addEventListener('DOMContentLoaded', he_initHome);
