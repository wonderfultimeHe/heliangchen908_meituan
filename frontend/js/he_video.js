/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

const he_videoState = {
  products: [],
  promoIndex: 0
};

function he_syncReactions() {
  const he_liked = he_getStorageList('he_mt_video_likes').length > 0;
  const he_saved = he_getStorageList('he_mt_video_saves').length > 0;
  const he_likeBtn = document.querySelector('.he_video_like_btn');
  const he_likeCount = document.querySelector('.he_like_count');
  const he_saveText = document.querySelector('.he_save_text');

  if (he_likeBtn) he_likeBtn.classList.toggle('he_reaction_liked', he_liked);
  if (he_likeCount) he_likeCount.textContent = he_liked ? '1262' : '1261';
  if (he_saveText) he_saveText.textContent = he_saved ? '已收藏' : '收藏';
}

function he_renderPromoCard() {
  const he_card = document.querySelector('.he_video_promo_card');
  if (!he_card) return;
  if (!he_videoState.products.length) {
    he_card.style.display = 'none';
    return;
  }

  he_card.style.display = 'flex';
  const he_p = he_videoState.products[he_videoState.promoIndex % he_videoState.products.length];
  he_card.innerHTML = `
    <img src="${he_imgSrc(he_p.image)}" alt="${he_escapeHtml(he_p.title)}">
    <div class="he_video_promo_body">
      <div class="he_video_promo_title">${he_escapeHtml(he_p.title)}</div>
      <div class="he_video_promo_shop">${he_escapeHtml(he_p.shop)} · ¥${he_formatYuan(he_p.price)}</div>
    </div>
    <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0;">
      <a class="he_primary_btn" href="./detail.html?id=${he_p.id}" style="padding:5px 10px;font-size:12px;">去购买</a>
      <button type="button" class="he_secondary_btn he_next_promo_btn" style="padding:3px 8px;font-size:11px;">换一个</button>
    </div>
  `;
}

async function he_initVideo() {
  he_renderBottomNav('home');
  he_syncReactions();

  document.querySelector('.he_video_tabs')?.addEventListener('click', (he_ev) => {
    const he_tab = he_ev.target.closest('[data-channel]');
    if (!he_tab) return;
    document.querySelectorAll('.he_video_tab').forEach((he_el) => {
      he_el.classList.toggle('he_video_tab_active', he_el === he_tab);
    });
    he_videoState.promoIndex = Number(he_tab.dataset.channel) || 0;
    he_renderPromoCard();
    const he_video = document.querySelector('.he_video_player');
    if (he_video && he_video.paused) {
      he_video.play().catch(() => {});
    }
  });

  document.querySelector('.he_video_like_btn')?.addEventListener('click', () => {
    const he_next = he_getStorageList('he_mt_video_likes').length ? [] : [1];
    he_saveStorageList('he_mt_video_likes', he_next);
    he_syncReactions();
  });

  document.querySelector('.he_video_save_btn')?.addEventListener('click', () => {
    const he_next = he_getStorageList('he_mt_video_saves').length ? [] : [1];
    he_saveStorageList('he_mt_video_saves', he_next);
    he_syncReactions();
    he_toast(he_next.length ? '视频已收藏' : '已取消收藏');
  });

  document.querySelector('.he_video_share_btn')?.addEventListener('click', () => {
    he_openModal(
      '分享校园探店视频',
      `<p style="font-size:13px;color:#4b5563;">复制当前页面地址分享给同学：</p>
       <input class="he_input_field" readonly value="${he_escapeHtml(window.location.href)}">`
    );
  });

  document.querySelector('.he_video_promo_card')?.addEventListener('click', (he_ev) => {
    if (!he_ev.target.closest('.he_next_promo_btn')) return;
    he_videoState.promoIndex += 1;
    he_renderPromoCard();
  });

  try {
    const he_data = await he_api('/products?sort=sales&size=12');
    he_videoState.products = he_data.list || [];
    he_renderPromoCard();
  } catch (he_err) {
    console.error('[he_video_products_error]', he_err);
  }
}

document.addEventListener('DOMContentLoaded', he_initVideo);
