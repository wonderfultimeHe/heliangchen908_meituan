const hlc908_homeState = {
  categories: [],
  products: [],
  sort: 'default',
  slideIndex: 0,
  slideCount: 0,
  carouselTimer: 0
};

function hlc908_renderPlace() {
  const hlc908_label = document.querySelector('.hlc908_place_label');
  if (hlc908_label) {
    hlc908_label.textContent = hlc908_getPlace();
  }
}

function hlc908_openPlaceModal() {
  const hlc908_presets = [
    '大连东软信息学院(软件园校区)',
    '大连东软信息学院(软件园校区)G7号公寓',
    '软件园校区食堂取餐区',
    '软件园校区A座教学楼',
    '软件园路校园步行街'
  ];
  const hlc908_chips = hlc908_presets
    .map((hlc908_addr) => `<button type="button" class="hlc908_history_chip" data-preset="${hlc908_escapeHtml(hlc908_addr)}">${hlc908_escapeHtml(hlc908_addr)}</button>`)
    .join('');

  hlc908_openModal(
    '切换校园收货/自提点',
    `<form class="hlc908_place_form">
      <input class="hlc908_input_field" name="place" required maxlength="60" value="${hlc908_escapeHtml(hlc908_getPlace())}" placeholder="输入校园地点">
      <div class="hlc908_suggestions">${hlc908_chips}</div>
      <button type="submit" class="hlc908_primary_btn">保存地址</button>
    </form>`
  );

  const hlc908_form = document.querySelector('.hlc908_place_form');
  if (hlc908_form) {
    hlc908_form.addEventListener('click', (hlc908_ev) => {
      const hlc908_btn = hlc908_ev.target.closest('[data-preset]');
      if (!hlc908_btn) return;
      hlc908_form.querySelector('input[name="place"]').value = hlc908_btn.dataset.preset;
    });
    hlc908_form.addEventListener('submit', (hlc908_ev) => {
      hlc908_ev.preventDefault();
      const hlc908_val = hlc908_form.querySelector('input[name="place"]').value.trim();
      if (!hlc908_val) return;
      hlc908_setPlace(hlc908_val);
      hlc908_renderPlace();
      hlc908_closeModal();
      hlc908_toast('位置已更新');
    });
  }
}

const hlc908_categoryArt = {
  'tea.jpg': 'hlc908_bubbletea.svg',
  'stirfry.jpg': 'hlc908_pan.svg',
  'pizza.jpg': 'hlc908_pizza.svg',
  'hotpot.jpg': 'hlc908_hotpot.svg',
  'fruit.jpg': 'hlc908_fruit.svg',
  'coffee.jpg': 'hlc908_coffee.svg'
};

function hlc908_renderCategories(hlc908_categories) {
  const hlc908_catalog = hlc908_categories.map((hlc908_cat) => ({
    ...hlc908_cat,
    icon: hlc908_categoryArt[hlc908_cat.icon] || hlc908_cat.icon,
    href: `./list.html?category_id=${hlc908_cat.id}`
  }));
  const hlc908_categoryUrl = (hlc908_name) => hlc908_catalog.find((hlc908_cat) => hlc908_cat.name === hlc908_name)?.href || './list.html';
  const hlc908_plans = {
    health: ['就诊与购药备忘', '填写医院、科室或购药清单'],
    cinema: ['电影演出计划', '填写片名、演出与场馆'],
    errand: ['跑腿代取清单', '填写取件地点和物品'],
    travel: ['机票火车票行程', '填写出发地、目的地与班次']
  };
  const hlc908_shortcuts = [
    ['外卖', 'kangaroo.png', hlc908_categoryUrl('校园简餐')],
    ['团购', 'ticket.png', hlc908_categoryUrl('周末聚餐')],
    ['酒店/旅行', 'hotelicon.png', hlc908_categoryUrl('周边住宿')],
    ['闪购', 'hlc908_fast.svg', './list.html?sort=price_asc'],
    ['看病买药', 'hlc908_medicine.svg', 'health'],
    ['美食', 'cutlery.png', './list.html'],
    ['休闲玩乐', 'hlc908_leisure.svg', './video.html'],
    ['民宿公寓', 'hlc908_house.svg', hlc908_categoryUrl('周边住宿')],
    ['拼好饭', 'rice.png', './list.html?kw=饭', '拼单'],
    ['电影演出', 'hlc908_cat.svg', 'cinema'],
    ['跑腿', 'hlc908_runner.svg', 'errand'],
    ['机票火车票', 'hlc908_trip.svg', 'travel'],
    ['蔬菜水果', 'hlc908_basket.svg', hlc908_categoryUrl('鲜果零食')],
    ['免费水果', 'hlc908_tree.svg', 'fruit', '种果树'],
    ['更多服务', 'hlc908_grid.svg', '']
  ].map(([hlc908_name, hlc908_icon, hlc908_href, hlc908_badge]) => ({
    name: hlc908_name, icon: hlc908_icon, href: hlc908_href, badge: hlc908_badge
  }));
  hlc908_catalog.push(
    { name: '全部分类', icon: 'hlc908_fast.svg', href: './list.html' },
    { name: '我的订单', icon: 'hlc908_orders.svg', href: './profile.html#orders' },
    { name: '收藏', icon: 'hlc908_star.svg', href: './profile.html#favorites' },
    { name: '浏览记录', icon: 'hlc908_history.svg', href: './profile.html#history' },
    { name: '问小团', icon: 'xiaotuan.png', href: './ai.html' },
    { name: '校园客服', icon: 'hlc908_headset.svg', href: './ai.html?persona=support' },
    { name: '项目导航', icon: 'hlc908_menu.svg', href: './portal.html' }
  );
  const hlc908_groups = [hlc908_shortcuts];
  for (let hlc908_i = 0; hlc908_i < hlc908_catalog.length; hlc908_i += 15) {
    hlc908_groups.push(hlc908_catalog.slice(hlc908_i, hlc908_i + 15));
  }

  const hlc908_pages = document.querySelector('.hlc908_cat_pages');
  const hlc908_dots = document.querySelector('.hlc908_cat_dots');
  hlc908_pages.innerHTML = hlc908_groups.map((hlc908_group) => `
    <div class="hlc908_cat_grid">${hlc908_group.map((hlc908_entry) => {
      const hlc908_body = `<span class="hlc908_cat_icon_box">
        <img src="${hlc908_imgSrc(hlc908_entry.icon)}" alt="">
        ${hlc908_entry.badge ? `<span class="hlc908_cat_badge">${hlc908_escapeHtml(hlc908_entry.badge)}</span>` : ''}
      </span><span class="hlc908_cat_name">${hlc908_escapeHtml(hlc908_entry.name)}</span>`;
      if (Object.hasOwn(hlc908_plans, hlc908_entry.href) || hlc908_entry.href === 'fruit') {
        return `<button type="button" class="hlc908_cat_item" data-service="${hlc908_entry.href}">${hlc908_body}</button>`;
      }
      return hlc908_entry.href
        ? `<a class="hlc908_cat_item" href="${hlc908_entry.href}">${hlc908_body}</a>`
        : `<button type="button" class="hlc908_cat_item" data-group="1">${hlc908_body}</button>`;
    }).join('')}</div>`).join('');
  hlc908_dots.innerHTML = hlc908_groups.map((hlc908_group, hlc908_i) =>
    `<button type="button" aria-label="第${hlc908_i + 1}页" data-group="${hlc908_i}" aria-pressed="${hlc908_i === 0}"></button>`
  ).join('');
  document.querySelector('.hlc908_cat_panel').addEventListener('click', (hlc908_event) => {
    const hlc908_service = hlc908_event.target.closest('[data-service]')?.dataset.service;
    if (hlc908_service === 'fruit') return hlc908_openFruitTree(hlc908_categoryUrl('鲜果零食'));
    if (hlc908_service && Object.hasOwn(hlc908_plans, hlc908_service)) {
      return hlc908_openNotebook(hlc908_service, ...hlc908_plans[hlc908_service], true);
    }
    const hlc908_btn = hlc908_event.target.closest('[data-group]');
    if (hlc908_btn) hlc908_pages.scrollLeft = Number(hlc908_btn.dataset.group) * hlc908_pages.clientWidth;
  });
  hlc908_pages.addEventListener('scroll', () => {
    const hlc908_page = Math.round(hlc908_pages.scrollLeft / hlc908_pages.clientWidth);
    hlc908_dots.querySelectorAll('button').forEach((hlc908_dot, hlc908_i) => hlc908_dot.setAttribute('aria-pressed', String(hlc908_page === hlc908_i)));
  }, { passive: true });
}

function hlc908_openFruitTree(hlc908_href) {
  const hlc908_key = `hlc908_pages_tree_${hlc908_getUser()?.id || 'guest'}`;
  const hlc908_today = new Date().toLocaleDateString('sv-SE');
  const hlc908_days = hlc908_getStorageList(hlc908_key);
  const hlc908_done = hlc908_days.includes(hlc908_today);
  hlc908_openModal('免费水果 · 校园果树', `<div class="hlc908_record_box">
    <img class="hlc908_tree_art" src="./images/hlc908_tree.svg" alt="">
    <h3>已浇水 ${hlc908_days.length} 天 · 收获 ${Math.floor(hlc908_days.length / 3)} 个果实</h3>
    <p>每天浇水一次，每 3 天收获一个虚拟水果。本机体验，不兑换实物。</p>
    <button type="button" class="hlc908_primary_btn hlc908_water_tree" ${hlc908_done ? 'disabled' : ''}>${hlc908_done ? '今日已浇水' : '给果树浇水'}</button>
    <a href="${hlc908_href}">选购校园鲜果 ›</a></div>`);
  document.querySelector('.hlc908_water_tree').addEventListener('click', () => {
    hlc908_saveStorageList(hlc908_key, [...hlc908_days, hlc908_today]);
    hlc908_openFruitTree(hlc908_href);
  }, { once: true });
}

function hlc908_moveSlide(hlc908_nextIndex) {
  if (!hlc908_homeState.slideCount) return;
  hlc908_homeState.slideIndex = (hlc908_nextIndex + hlc908_homeState.slideCount) % hlc908_homeState.slideCount;
  const hlc908_track = document.querySelector('.hlc908_carousel_track');
  if (hlc908_track) {
    hlc908_track.dataset.slideIndex = String(hlc908_homeState.slideIndex);
  }
  document.querySelectorAll('.hlc908_carousel_dot').forEach((hlc908_dot, hlc908_idx) => {
    hlc908_dot.classList.toggle('hlc908_carousel_dot_active', hlc908_idx === hlc908_homeState.slideIndex);
  });
}

function hlc908_startCarouselTimer() {
  window.clearInterval(hlc908_homeState.carouselTimer);
  if (hlc908_homeState.slideCount <= 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  hlc908_homeState.carouselTimer = window.setInterval(() => {
    hlc908_moveSlide(hlc908_homeState.slideIndex + 1);
  }, 4000);
}

function hlc908_renderCarousel(hlc908_products) {
  const hlc908_box = document.querySelector('.hlc908_carousel');
  if (!hlc908_box) return;

  const hlc908_slides = hlc908_products;

  if (!hlc908_slides.length) {
    hlc908_box.innerHTML = '';
    hlc908_box.hidden = true;
    return;
  }

  hlc908_box.hidden = false;
  hlc908_homeState.slideCount = hlc908_slides.length;
  hlc908_homeState.slideIndex = 0;

  hlc908_box.innerHTML = `
    <div class="hlc908_carousel_track">
      ${hlc908_slides.map((hlc908_item) => `
        <a class="hlc908_carousel_slide" href="./detail.html?id=${hlc908_item.id}">
          <div class="hlc908_carousel_photo">
            <img src="${hlc908_imgSrc(hlc908_item.image)}" alt="${hlc908_escapeHtml(hlc908_item.title)}">
            <span><b>外卖</b>${hlc908_escapeHtml(hlc908_item.category_name)}</span>
          </div>
          <div class="hlc908_carousel_copy">
            <div class="hlc908_carousel_title"><em>特惠</em>${hlc908_escapeHtml(hlc908_item.shop)}</div>
            <div class="hlc908_carousel_meta"><strong>¥${hlc908_formatYuan(hlc908_item.price)}</strong> ${Number(hlc908_item.rating).toFixed(1)}分　已售${hlc908_item.sales}</div>
            <div class="hlc908_carousel_tags">
              ${(hlc908_item.tags || []).slice(0, 2).map((hlc908_tag) => `<span>${hlc908_escapeHtml(hlc908_tag)}</span>`).join('')}
              ${hlc908_item.original_price > hlc908_item.price ? `<span>省${hlc908_formatYuan(hlc908_item.original_price - hlc908_item.price)}元</span>` : ''}
            </div>
          </div>
        </a>
      `).join('')}
    </div>

    <button type="button" class="hlc908_carousel_arrow hlc908_carousel_prev" aria-label="上一张">‹</button>
    <button type="button" class="hlc908_carousel_arrow hlc908_carousel_next" aria-label="下一张">›</button>
    <div class="hlc908_carousel_dots">
      ${hlc908_slides.map((hlc908_item, hlc908_idx) => `<button type="button" class="hlc908_carousel_dot${hlc908_idx === 0 ? ' hlc908_carousel_dot_active' : ''}" data-slide="${hlc908_idx}" aria-label="切换到第${hlc908_idx + 1}张"></button>`).join('')}
    </div>
  `;

  hlc908_box.querySelector('.hlc908_carousel_prev')?.addEventListener('click', () => {
    hlc908_moveSlide(hlc908_homeState.slideIndex - 1);
    hlc908_startCarouselTimer();
  });
  hlc908_box.querySelector('.hlc908_carousel_next')?.addEventListener('click', () => {
    hlc908_moveSlide(hlc908_homeState.slideIndex + 1);
    hlc908_startCarouselTimer();
  });
  hlc908_box.querySelector('.hlc908_carousel_dots')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_dot = hlc908_ev.target.closest('[data-slide]');
    if (!hlc908_dot) return;
    hlc908_moveSlide(Number(hlc908_dot.dataset.slide));
    hlc908_startCarouselTimer();
  });

  let hlc908_touchStartX = 0;
  hlc908_box.addEventListener('touchstart', (hlc908_ev) => {
    hlc908_touchStartX = hlc908_ev.touches[0].clientX;
    window.clearInterval(hlc908_homeState.carouselTimer);
  }, { passive: true });
  hlc908_box.addEventListener('touchend', (hlc908_ev) => {
    const hlc908_diff = hlc908_ev.changedTouches[0].clientX - hlc908_touchStartX;
    if (Math.abs(hlc908_diff) > 36) {
      hlc908_moveSlide(hlc908_homeState.slideIndex + (hlc908_diff < 0 ? 1 : -1));
    }
    hlc908_startCarouselTimer();
  }, { passive: true });

  hlc908_box.addEventListener('touchcancel', hlc908_startCarouselTimer);
  hlc908_box.addEventListener('pointerenter', (hlc908_ev) => {
    if (hlc908_ev.pointerType === 'mouse') window.clearInterval(hlc908_homeState.carouselTimer);
  });
  hlc908_box.addEventListener('pointerleave', hlc908_startCarouselTimer);
  hlc908_startCarouselTimer();
}

function hlc908_renderDeals(hlc908_products) {
  const hlc908_deals = document.querySelector('.hlc908_deals_card');

  const hlc908_picks = [...hlc908_products]
    .filter((hlc908_p) => hlc908_p.original_price > hlc908_p.price)
    .sort((hlc908_a, hlc908_b) => (hlc908_b.original_price - hlc908_b.price) / hlc908_b.original_price - (hlc908_a.original_price - hlc908_a.price) / hlc908_a.original_price)
    .slice(0, 2);

  if (!hlc908_picks.length) {
    hlc908_deals.hidden = true;
    return [];
  }
  hlc908_deals.hidden = false;

  hlc908_deals.innerHTML = `
    <a class="hlc908_deals_head" href="./list.html?sort=price_asc">
      <strong>特价团</strong><b>天天有低价</b><span>›</span>
    </a>
    <div class="hlc908_deals_grid">
      ${hlc908_picks.map((hlc908_p) => {
        const hlc908_off = ((hlc908_p.price / hlc908_p.original_price) * 10).toFixed(1);
        return `
          <a class="hlc908_deal_row" href="./detail.html?id=${hlc908_p.id}">
            <img src="${hlc908_imgSrc(hlc908_p.image)}" alt="${hlc908_escapeHtml(hlc908_p.title)}">
            <div class="hlc908_deal_info">
              <span class="hlc908_deal_name">${hlc908_escapeHtml(hlc908_p.shop)} · ${hlc908_escapeHtml(hlc908_p.title)}</span>
              <span class="hlc908_deal_sub">${hlc908_off}折</span>
              <div class="hlc908_price_group">
                <strong class="hlc908_price_now"><small>¥</small>${hlc908_formatYuan(hlc908_p.price)}</strong>
                <del class="hlc908_price_old">¥${hlc908_formatYuan(hlc908_p.original_price)}</del>
              </div>
            </div>
          </a>
        `;
      }).join('')}
    </div>
  `;
  return hlc908_picks;
}

function hlc908_renderSpotlight(hlc908_products) {
  const hlc908_spot = document.querySelector('.hlc908_spotlight');
  if (hlc908_products.length < 4) {
    hlc908_spot.hidden = true;
    return;
  }
  const hlc908_food = hlc908_products.filter((hlc908_p) => /餐|小馆|饭/.test(hlc908_p.category_name));
  const hlc908_focus = hlc908_food.length >= 3 ? hlc908_food : hlc908_products;
  const hlc908_picks = [...hlc908_focus].sort((hlc908_a, hlc908_b) => hlc908_b.sales - hlc908_a.sales).slice(0, 3);
  const hlc908_remaining = hlc908_products.filter((hlc908_p) => !hlc908_picks.includes(hlc908_p));
  const hlc908_deals = hlc908_renderDeals(hlc908_remaining);
  hlc908_renderCarousel(hlc908_picks);
  const hlc908_extra = hlc908_remaining.filter((hlc908_p) => !hlc908_deals.includes(hlc908_p));
  const hlc908_left = hlc908_extra.find((hlc908_p) => /餐|小馆/.test(hlc908_p.category_name)) || hlc908_extra[0] || hlc908_remaining[0];
  const hlc908_visit = [...hlc908_products].sort((hlc908_a, hlc908_b) => hlc908_b.rating - hlc908_a.rating || hlc908_a.id - hlc908_b.id)[0];
  document.querySelector('.hlc908_spot_extra').innerHTML = `
    <a class="hlc908_spot_link" href="./detail.html?id=${hlc908_left.id}">
      <img src="${hlc908_imgSrc(hlc908_left.image)}" alt="">
      <strong>${hlc908_escapeHtml(hlc908_left.title)}</strong>
      <span>¥${hlc908_formatYuan(hlc908_left.price)}</span>
    </a>`;
  document.querySelector('.hlc908_spot_video').innerHTML = `
    <a class="hlc908_spot_link" href="./video.html">
      <div class="hlc908_deals_head"><strong>校园探店</strong><b>▶ 去逛逛</b><span>›</span></div>
      <img src="${hlc908_imgSrc(hlc908_visit.image)}" alt="${hlc908_escapeHtml(hlc908_visit.title)}">
      <strong>${hlc908_escapeHtml(hlc908_visit.shop)}</strong>
    </a>`;
}

function hlc908_renderFeed(hlc908_products) {
  const hlc908_feed = document.querySelector('.hlc908_feed_grid');
  if (!hlc908_feed) return;

  if (!hlc908_products.length) {
    hlc908_feed.innerHTML = `<div class="hlc908_feed_message">${hlc908_renderEmptyState('当前暂无在售校园商品')}</div>`;
    return;
  }

  hlc908_feed.innerHTML = hlc908_productGridHtml(hlc908_products);
}

async function hlc908_loadFeedBySort(hlc908_sort) {
  hlc908_homeState.sort = hlc908_sort;
  const hlc908_data = await hlc908_api(`/products?size=100&sort=${encodeURIComponent(hlc908_sort)}`);
  if (hlc908_homeState.sort !== hlc908_sort) return;
  document.querySelectorAll('.hlc908_sort_chip').forEach((hlc908_btn) => {
    const hlc908_active = hlc908_btn.dataset.sort === hlc908_sort;
    hlc908_btn.classList.toggle('hlc908_sort_active', hlc908_active);
    hlc908_btn.setAttribute('aria-pressed', String(hlc908_active));
  });
  hlc908_renderFeed(hlc908_data.list);
}

function hlc908_findProduct() {
  const hlc908_scan = 'BarcodeDetector' in window;
  hlc908_openModal('扫码找商品', `<form class="hlc908_find_form">
    <label>校园商品编号或详情链接<input name="product" class="hlc908_input_field" placeholder="例如 3" required></label>
    <button class="hlc908_primary_btn">查看商品</button>
    ${hlc908_scan ? '<label class="hlc908_secondary_btn">拍照或选择二维码<input type="file" accept="image/*" hidden></label>' : ''}
  </form>`);
  const hlc908_form = document.querySelector('.hlc908_find_form');
  hlc908_form.addEventListener('submit', (hlc908_event) => {
    hlc908_event.preventDefault();
    const hlc908_text = hlc908_form.elements.product.value.trim();
    const hlc908_id = /^\d+$/.test(hlc908_text) ? hlc908_text : hlc908_text.match(/detail\.html\?id=(\d+)/)?.[1];
    if (!hlc908_homeState.products.some((hlc908_product) => hlc908_product.id === Number(hlc908_id))) {
      return hlc908_toast('没有找到对应的在售商品');
    }
    location.href = `./detail.html?id=${Number(hlc908_id)}`;
  });
  hlc908_form.querySelector('[type="file"]')?.addEventListener('change', async (hlc908_event) => {
    const hlc908_file = hlc908_event.target.files[0];
    if (!hlc908_file) return;
    try {
      const hlc908_codes = await new BarcodeDetector({ formats: ['qr_code'] }).detect(hlc908_file);
      if (!hlc908_codes.length) return hlc908_toast('没有识别到二维码，请输入商品编号');
      hlc908_form.elements.product.value = hlc908_codes[0].rawValue;
      hlc908_form.requestSubmit();
    } catch {
      hlc908_toast('当前浏览器无法扫码，请输入商品编号');
    }
  });
}

// 仅在浏览器内比较缩略图的颜色，无需上传照片。
function hlc908_thumbnail(hlc908_image) {
  const hlc908_canvas = document.createElement('canvas');
  hlc908_canvas.width = hlc908_canvas.height = 12;
  const hlc908_ctx = hlc908_canvas.getContext('2d');
  hlc908_ctx.drawImage(hlc908_image, 0, 0, 12, 12);
  return hlc908_ctx.getImageData(0, 0, 12, 12).data;
}

function hlc908_openPhotoSearch() {
  hlc908_openModal('拍照找相似商品', `<div class="hlc908_find_form">
    <p>按图片颜色匹配在售商品。照片只在本机处理。</p>
    <input type="file" accept="image/*" aria-label="选择图片">
    <div class="hlc908_photo_results" aria-live="polite"></div>
  </div>`);
  const hlc908_result = document.querySelector('.hlc908_photo_results');
  hlc908_result.previousElementSibling.addEventListener('change', async (hlc908_event) => {
    const hlc908_file = hlc908_event.target.files[0];
    if (!hlc908_file) return;
    hlc908_result.textContent = '正在匹配…';
    hlc908_event.target.disabled = true;
    try {
      const hlc908_bitmap = await createImageBitmap(hlc908_file);
      const hlc908_pixels = hlc908_thumbnail(hlc908_bitmap);
      hlc908_bitmap.close();
      const hlc908_matches = await Promise.allSettled(hlc908_homeState.products.map(async (hlc908_product) => {
        const hlc908_img = new Image();
        hlc908_img.src = hlc908_imgSrc(hlc908_product.image);
        await hlc908_img.decode();
        const hlc908_diff = hlc908_thumbnail(hlc908_img).reduce((hlc908_sum, hlc908_channel, hlc908_i) =>
          hlc908_sum + Math.abs(hlc908_pixels[hlc908_i] - hlc908_channel), 0);
        return { product: hlc908_product, diff: hlc908_diff };
      }));
      const hlc908_items = hlc908_matches.filter((hlc908_m) => hlc908_m.status === 'fulfilled').map((hlc908_m) => hlc908_m.value)
        .sort((hlc908_a, hlc908_b) => hlc908_a.diff - hlc908_b.diff).slice(0, 3);
      hlc908_result.innerHTML = hlc908_items.map(({ product: hlc908_p }) => `
        <a href="./detail.html?id=${hlc908_p.id}"><img src="${hlc908_imgSrc(hlc908_p.image)}" alt="">${hlc908_escapeHtml(hlc908_p.title)} · ¥${hlc908_formatYuan(hlc908_p.price)}</a>`
      ).join('') || '暂无可匹配的商品';
    } catch {
      hlc908_result.textContent = '图片无法读取，请重新选择';
    } finally {
      hlc908_event.target.disabled = false;
    }
  });
}

async function hlc908_initHome() {
  hlc908_renderBottomNav('home');
  document.querySelector('.hlc908_bottom_active').addEventListener('click', (hlc908_event) => {
    hlc908_event.preventDefault();
    const hlc908_feed = document.querySelector('.hlc908_section_bar');
    const hlc908_search = document.querySelector('.hlc908_sticky_search');
    const hlc908_target = window.scrollY + hlc908_feed.getBoundingClientRect().top - hlc908_search.offsetHeight;
    window.scrollTo({ top: window.scrollY >= hlc908_target - 8 ? 0 : hlc908_target,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
  hlc908_initScrollHelpers();
  hlc908_renderPlace();
  hlc908_bindQuickAdd(document.querySelector('.hlc908_feed_grid'));

  document.querySelector('.hlc908_place_btn')?.addEventListener('click', hlc908_openPlaceModal);
  document.querySelector('.hlc908_scan_btn').addEventListener('click', hlc908_findProduct);
  document.querySelector('.hlc908_photo_btn').addEventListener('click', hlc908_openPhotoSearch);
  if (location.hash === '#place') hlc908_openPlaceModal();

  document.querySelector('.hlc908_search_form')?.addEventListener('submit', (hlc908_ev) => {
    hlc908_ev.preventDefault();
    const hlc908_kw = hlc908_ev.target.querySelector('input[name="kw"]')?.value.trim() || '';
    window.location.href = hlc908_kw ? `./list.html?kw=${encodeURIComponent(hlc908_kw)}` : './list.html';
  });

  document.querySelector('.hlc908_sort_bar')?.addEventListener('click', (hlc908_ev) => {
    const hlc908_btn = hlc908_ev.target.closest('[data-sort]');
    if (!hlc908_btn) return;
    hlc908_loadFeedBySort(hlc908_btn.dataset.sort).catch((hlc908_err) => hlc908_toast(hlc908_err.message));
  });

  try {
    const [hlc908_categories, hlc908_prodData] = await Promise.all([
      hlc908_api('/categories'),
      hlc908_api('/products?size=100&sort=default')
    ]);
    hlc908_homeState.categories = hlc908_categories || [];
    hlc908_homeState.products = hlc908_prodData.list || [];
    hlc908_renderCategories(hlc908_homeState.categories);
    hlc908_renderSpotlight(hlc908_homeState.products);
    if (hlc908_homeState.sort === 'default') hlc908_renderFeed(hlc908_homeState.products);
  } catch (hlc908_err) {
    const hlc908_feed = document.querySelector('.hlc908_feed_grid');
    if (hlc908_feed) {
      hlc908_feed.innerHTML = `<div class="hlc908_feed_message">${hlc908_renderEmptyState(`加载失败：${hlc908_err.message}`, '重新加载', './index.html')}</div>`;
    }
  }
}

document.addEventListener('DOMContentLoaded', hlc908_initHome);
