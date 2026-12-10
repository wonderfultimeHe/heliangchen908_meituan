/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

function he_initCanvas() {
  const he_canvas = document.querySelector('.he_canvas');
  if (!he_canvas) return;
  const he_ctx = he_canvas.getContext('2d');
  if (!he_ctx) return;

  const he_reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const he_particles = [];
  let he_width = 0;
  let he_height = 0;
  let he_rafId = 0;

  function he_resizeCanvas() {
    const he_dpr = Math.min(window.devicePixelRatio || 1, 2);
    he_width = window.innerWidth;
    he_height = window.innerHeight;
    he_canvas.width = Math.floor(he_width * he_dpr);
    he_canvas.height = Math.floor(he_height * he_dpr);
    he_ctx.setTransform(he_dpr, 0, 0, he_dpr, 0, 0);
  }

  function he_seedParticles() {
    he_particles.length = 0;
    const he_count = Math.min(36, Math.max(16, Math.floor((he_width * he_height) / 36000)));
    for (let he_i = 0; he_i < he_count; he_i += 1) {
      he_particles.push({
        x: Math.random() * he_width,
        y: Math.random() * he_height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 2 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.45
      });
    }
  }

  function he_drawFrame() {
    he_ctx.clearRect(0, 0, he_width, he_height);

    for (let he_i = 0; he_i < he_particles.length; he_i += 1) {
      const he_p = he_particles[he_i];
      if (!he_reduceMotion) {
        he_p.x += he_p.vx;
        he_p.y += he_p.vy;
        if (he_p.x < 0 || he_p.x > he_width) he_p.vx *= -1;
        if (he_p.y < 0 || he_p.y > he_height) he_p.vy *= -1;
      }

      he_ctx.beginPath();
      he_ctx.arc(he_p.x, he_p.y, he_p.r, 0, Math.PI * 2);
      he_ctx.fillStyle = `rgba(245, 180, 0, ${he_p.alpha})`;
      he_ctx.fill();

      for (let he_j = he_i + 1; he_j < he_particles.length; he_j += 1) {
        const he_q = he_particles[he_j];
        const he_dx = he_p.x - he_q.x;
        const he_dy = he_p.y - he_q.y;
        const he_dist = Math.hypot(he_dx, he_dy);
        if (he_dist < 135) {
          const he_lineAlpha = (1 - he_dist / 135) * 0.2;
          he_ctx.beginPath();
          he_ctx.moveTo(he_p.x, he_p.y);
          he_ctx.lineTo(he_q.x, he_q.y);
          he_ctx.strokeStyle = `rgba(234, 154, 0, ${he_lineAlpha})`;
          he_ctx.lineWidth = 1;
          he_ctx.stroke();
        }
      }
    }

    if (!he_reduceMotion) {
      he_rafId = window.requestAnimationFrame(he_drawFrame);
    }
  }

  he_resizeCanvas();
  he_seedParticles();
  he_drawFrame();

  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(he_rafId);
    he_resizeCanvas();
    he_seedParticles();
    he_drawFrame();
  });
}

async function he_checkHealth() {
  const he_dot = document.querySelector('.he_status_dot');
  const he_text = document.querySelector('.he_status_text');
  const he_meta = document.querySelector('.he_status_meta');

  try {
    const he_response = await fetch('/api/health');
    const he_payload = await he_response.json();
    console.log('[he_api] GET /api/health 响应:', he_payload);

    if (!he_response.ok || he_payload.code !== 0) {
      throw new Error(he_payload.msg || `HTTP ${he_response.status}`);
    }

    const he_data = he_payload.data || {};
    if (he_dot) he_dot.classList.add('he_status_dot_ok');
    if (he_text) he_text.textContent = `后端运行正常 · 端口 ${he_data.port || 8908}`;
    if (he_meta) {
      he_meta.textContent = `${he_data.engine || 'SQLite'} v${he_data.sqliteVersion || '-'} · 状态 ${he_data.status || 'running'}`;
    }
  } catch (he_error) {
    console.error('[he_api] GET /api/health 错误:', he_error);
    if (he_dot) he_dot.classList.add('he_status_dot_err');
    if (he_text) he_text.textContent = '后端服务连接失败';
    if (he_meta) he_meta.textContent = he_error.message || '请检查 Express 服务是否已启动';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  he_initCanvas();
  he_checkHealth();
});
