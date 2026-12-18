const hlc908_videoState = { products: [], channel: 'all', visible: [], index: 0 };

function hlc908_currentPost() {
  if (hlc908_videoState.channel === 'clip') {
    return { id: 1, likes: 'hlc908_pages_video_likes', saves: 'hlc908_pages_video_saves', path: './video.html?channel=clip' };
  }
  const hlc908_item = hlc908_videoState.visible[hlc908_videoState.index];
  if (!hlc908_item) return null;
  return {
    id: hlc908_item.id,
    likes: 'hlc908_pages_post_likes',
    saves: hlc908_storageKeys.favorites,
    path: `./detail.html?id=${hlc908_item.id}`
  };
}

function hlc908_syncReactions() {
  const hlc908_post = hlc908_currentPost();
  document.querySelector('.hlc908_video_reactions').hidden = !hlc908_post;
  if (!hlc908_post) return;
  const hlc908_liked = hlc908_getStorageList(hlc908_post.likes).includes(hlc908_post.id);
  const hlc908_saved = hlc908_getStorageList(hlc908_post.saves).includes(hlc908_post.id);
  document.querySelector('.hlc908_video_like_btn').setAttribute('aria-pressed', String(hlc908_liked));
  document.querySelector('.hlc908_video_save_btn').setAttribute('aria-pressed', String(hlc908_saved));
  document.querySelector('.hlc908_like_text').textContent = hlc908_liked ? '已赞' : '点赞';
  document.querySelector('.hlc908_save_text').textContent = hlc908_saved ? '已收藏' : '收藏';
}

function hlc908_renderPost(hlc908_item, hlc908_index) {
  return `
    <article class="hlc908_video_post">
      <img class="hlc908_post_cover" src="${hlc908_imgSrc(hlc908_item.image)}" alt="${hlc908_escapeHtml(hlc908_item.title)}" loading="lazy">
      <div class="hlc908_post_body">
        <span class="hlc908_post_label">${hlc908_escapeHtml(hlc908_item.category_name)} · 图文</span>
        <h2>${hlc908_escapeHtml(hlc908_item.title)}</h2>
        <p>${hlc908_escapeHtml(hlc908_item.description || hlc908_item.address)}</p>
        <p>★ ${Number(hlc908_item.rating).toFixed(1)}　已售 ${hlc908_item.sales}</p>
      </div>
      <a class="hlc908_video_promo_card" href="./detail.html?id=${hlc908_item.id}">
        <img src="${hlc908_imgSrc(hlc908_item.image)}" alt="" loading="lazy">
        <div class="hlc908_video_promo_body">
          <strong class="hlc908_video_promo_title">${hlc908_escapeHtml(hlc908_item.shop)}</strong>
          <strong class="hlc908_price_now">¥${hlc908_formatYuan(hlc908_item.price)}</strong>
        </div>
        <span class="hlc908_primary_btn">去购买</span>
      </a>
      ${hlc908_videoState.visible.length > 1 ? `<button type="button" class="hlc908_next_promo_btn" data-post="${hlc908_index}">${hlc908_index === hlc908_videoState.visible.length - 1 ? '回到第一条' : '上滑看下一家 ↑'}</button>` : ''}
    </article>`;
}

function hlc908_changeChannel(hlc908_channel) {
  const hlc908_feed = document.querySelector('.hlc908_video_feed');
  const hlc908_player = document.querySelector('.hlc908_video_player');
  const hlc908_clip = hlc908_channel === 'clip';
  hlc908_videoState.channel = hlc908_channel;
  hlc908_videoState.index = 0;
  document.querySelectorAll('.hlc908_video_tab').forEach((hlc908_tab) => {
    const hlc908_active = hlc908_tab.dataset.channel === hlc908_channel;
    hlc908_tab.classList.toggle('hlc908_video_tab_active', hlc908_active);
    hlc908_tab.setAttribute('aria-pressed', String(hlc908_active));
  });
  hlc908_player.hidden = !hlc908_clip;
  hlc908_feed.hidden = hlc908_clip;
  if (hlc908_clip) {
    hlc908_player.play().catch(() => hlc908_toast('点播放按钮观看短片'));
  } else {
    hlc908_player.pause();
    hlc908_videoState.visible = hlc908_videoState.products.filter((hlc908_item) => {
      if (hlc908_channel === 'all') return true;
      const hlc908_drink = /饮|咖啡|奶茶|果汁/.test(hlc908_item.category_name);
      return hlc908_channel === 'drink' ? hlc908_drink : !hlc908_drink && /餐|食|炒|聚|果|小馆/.test(hlc908_item.category_name);
    });
    hlc908_feed.innerHTML = hlc908_videoState.visible.map(hlc908_renderPost).join('')
      || hlc908_renderEmptyState('这个频道暂时没有在售商品', '去逛逛', './list.html');
    hlc908_feed.scrollTop = 0;
  }
  hlc908_syncReactions();
}

async function hlc908_initVideo() {
  hlc908_renderBottomNav('video');
  const hlc908_feed = document.querySelector('.hlc908_video_feed');
  const hlc908_channel = new URLSearchParams(location.search).get('channel');
  if (['food', 'drink', 'clip'].includes(hlc908_channel)) hlc908_changeChannel(hlc908_channel);
  else hlc908_syncReactions();

  document.querySelector('.hlc908_video_tabs').addEventListener('click', (hlc908_event) => {
    const hlc908_tab = hlc908_event.target.closest('[data-channel]');
    if (hlc908_tab) hlc908_changeChannel(hlc908_tab.dataset.channel);
  });

  hlc908_feed.addEventListener('scroll', () => {
    if (!hlc908_feed.clientHeight) return;
    const hlc908_index = Math.round(hlc908_feed.scrollTop / hlc908_feed.clientHeight);
    if (hlc908_videoState.index === hlc908_index) return;
    hlc908_videoState.index = hlc908_index;
    hlc908_syncReactions();
  }, { passive: true });
  hlc908_feed.addEventListener('click', (hlc908_event) => {
    const hlc908_btn = hlc908_event.target.closest('[data-post]');
    if (!hlc908_btn) return;
    const hlc908_next = (Number(hlc908_btn.dataset.post) + 1) % hlc908_videoState.visible.length;
    hlc908_feed.scrollTo({ top: hlc908_next * hlc908_feed.clientHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });

  document.querySelector('.hlc908_video_reactions').addEventListener('click', (hlc908_event) => {
    const hlc908_post = hlc908_currentPost();
    if (!hlc908_post) return;
    if (hlc908_event.target.closest('.hlc908_video_like_btn')) {
      hlc908_toggleStoredId(hlc908_post.likes, hlc908_post.id);
    } else if (hlc908_event.target.closest('.hlc908_video_save_btn')) {
      const hlc908_saved = hlc908_toggleStoredId(hlc908_post.saves, hlc908_post.id);
      hlc908_toast(hlc908_saved ? '已加入收藏' : '已取消收藏');
    } else if (hlc908_event.target.closest('.hlc908_video_share_btn')) {
      const hlc908_url = new URL(hlc908_post.path, location.href);
      hlc908_openModal('分享给同学', `<input class="hlc908_input_field" aria-label="分享链接" readonly value="${hlc908_escapeHtml(hlc908_url.href)}">`);
      document.querySelector('.hlc908_modal_body input').select();
    }
    hlc908_syncReactions();
  });
  window.addEventListener('pageshow', hlc908_syncReactions);

  try {
    const hlc908_data = await hlc908_api('/products?sort=rating&size=100');
    hlc908_videoState.products = hlc908_data.list;
    if (hlc908_videoState.channel !== 'clip') hlc908_changeChannel(hlc908_videoState.channel);
  } catch (hlc908_err) {
    hlc908_feed.innerHTML = hlc908_renderEmptyState(hlc908_err.message, '重新加载', './video.html');
  }
}

document.addEventListener('DOMContentLoaded', hlc908_initVideo);
