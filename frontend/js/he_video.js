/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-12 | 大模型：GPT-6
 */

const he_videoState = { products: [], channel: 'all', visible: [], index: 0 };

function he_currentPost() {
  if (he_videoState.channel === 'clip') {
    return { id: 1, likes: 'he_mt_video_likes', saves: 'he_mt_video_saves', path: './video.html?channel=clip' };
  }
  const he_item = he_videoState.visible[he_videoState.index];
  if (!he_item) return null;
  return {
    id: he_item.id,
    likes: 'he_mt_post_likes',
    saves: he_storageKeys.favorites,
    path: `./detail.html?id=${he_item.id}`
  };
}

function he_syncReactions() {
  const he_post = he_currentPost();
  document.querySelector('.he_video_reactions').hidden = !he_post;
  if (!he_post) return;
  const he_liked = he_getStorageList(he_post.likes).includes(he_post.id);
  const he_saved = he_getStorageList(he_post.saves).includes(he_post.id);
  document.querySelector('.he_video_like_btn').setAttribute('aria-pressed', String(he_liked));
  document.querySelector('.he_video_save_btn').setAttribute('aria-pressed', String(he_saved));
  document.querySelector('.he_like_text').textContent = he_liked ? '已赞' : '点赞';
  document.querySelector('.he_save_text').textContent = he_saved ? '已收藏' : '收藏';
}

function he_renderPost(he_item, he_index) {
  return `
    <article class="he_video_post">
      <img class="he_post_cover" src="${he_imgSrc(he_item.image)}" alt="${he_escapeHtml(he_item.title)}" loading="lazy">
      <div class="he_post_body">
        <span class="he_post_label">${he_escapeHtml(he_item.category_name)} · 图文</span>
        <h2>${he_escapeHtml(he_item.title)}</h2>
        <p>${he_escapeHtml(he_item.description || he_item.address)}</p>
        <p>★ ${Number(he_item.rating).toFixed(1)}　已售 ${he_item.sales}</p>
      </div>
      <a class="he_video_promo_card" href="./detail.html?id=${he_item.id}">
        <img src="${he_imgSrc(he_item.image)}" alt="" loading="lazy">
        <div class="he_video_promo_body">
          <strong class="he_video_promo_title">${he_escapeHtml(he_item.shop)}</strong>
          <strong class="he_price_now">¥${he_formatYuan(he_item.price)}</strong>
        </div>
        <span class="he_primary_btn">去购买</span>
      </a>
      ${he_videoState.visible.length > 1 ? `<button type="button" class="he_next_promo_btn" data-post="${he_index}">${he_index === he_videoState.visible.length - 1 ? '回到第一条' : '上滑看下一家 ↑'}</button>` : ''}
    </article>`;
}

function he_changeChannel(he_channel) {
  const he_feed = document.querySelector('.he_video_feed');
  const he_player = document.querySelector('.he_video_player');
  const he_clip = he_channel === 'clip';
  he_videoState.channel = he_channel;
  he_videoState.index = 0;
  document.querySelectorAll('.he_video_tab').forEach((he_tab) => {
    const he_active = he_tab.dataset.channel === he_channel;
    he_tab.classList.toggle('he_video_tab_active', he_active);
    he_tab.setAttribute('aria-pressed', String(he_active));
  });
  he_player.hidden = !he_clip;
  he_feed.hidden = he_clip;
  if (he_clip) {
    he_player.play().catch(() => he_toast('点播放按钮观看短片'));
  } else {
    he_player.pause();
    he_videoState.visible = he_videoState.products.filter((he_item) => {
      if (he_channel === 'all') return true;
      const he_drink = /饮|咖啡|奶茶|果汁/.test(he_item.category_name);
      return he_channel === 'drink' ? he_drink : !he_drink && /餐|食|炒|聚|果|小馆/.test(he_item.category_name);
    });
    he_feed.innerHTML = he_videoState.visible.map(he_renderPost).join('')
      || he_renderEmptyState('这个频道暂时没有在售商品', '去逛逛', './list.html');
    he_feed.scrollTop = 0;
  }
  he_syncReactions();
}

async function he_initVideo() {
  he_renderBottomNav('video');
  const he_feed = document.querySelector('.he_video_feed');
  const he_channel = new URLSearchParams(location.search).get('channel');
  if (['food', 'drink', 'clip'].includes(he_channel)) he_changeChannel(he_channel);
  else he_syncReactions();

  document.querySelector('.he_video_tabs').addEventListener('click', (he_event) => {
    const he_tab = he_event.target.closest('[data-channel]');
    if (he_tab) he_changeChannel(he_tab.dataset.channel);
  });

  he_feed.addEventListener('scroll', () => {
    if (!he_feed.clientHeight) return;
    const he_index = Math.round(he_feed.scrollTop / he_feed.clientHeight);
    if (he_videoState.index === he_index) return;
    he_videoState.index = he_index;
    he_syncReactions();
  }, { passive: true });
  he_feed.addEventListener('click', (he_event) => {
    const he_btn = he_event.target.closest('[data-post]');
    if (!he_btn) return;
    const he_next = (Number(he_btn.dataset.post) + 1) % he_videoState.visible.length;
    he_feed.scrollTo({ top: he_next * he_feed.clientHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });

  document.querySelector('.he_video_reactions').addEventListener('click', (he_event) => {
    const he_post = he_currentPost();
    if (!he_post) return;
    if (he_event.target.closest('.he_video_like_btn')) {
      he_toggleStoredId(he_post.likes, he_post.id);
    } else if (he_event.target.closest('.he_video_save_btn')) {
      const he_saved = he_toggleStoredId(he_post.saves, he_post.id);
      he_toast(he_saved ? '已加入收藏' : '已取消收藏');
    } else if (he_event.target.closest('.he_video_share_btn')) {
      const he_url = new URL(he_post.path, location.href);
      he_openModal('分享给同学', `<input class="he_input_field" aria-label="分享链接" readonly value="${he_escapeHtml(he_url.href)}">`);
      document.querySelector('.he_modal_body input').select();
    }
    he_syncReactions();
  });
  window.addEventListener('pageshow', he_syncReactions);

  try {
    const he_data = await he_api('/products?sort=rating&size=100');
    he_videoState.products = he_data.list;
    if (he_videoState.channel !== 'clip') he_changeChannel(he_videoState.channel);
  } catch (he_err) {
    he_feed.innerHTML = he_renderEmptyState(he_err.message, '重新加载', './video.html');
  }
}

document.addEventListener('DOMContentLoaded', he_initVideo);
