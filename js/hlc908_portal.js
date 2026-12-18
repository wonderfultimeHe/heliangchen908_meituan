function hlc908_initCanvas() {
  const hlc908_canvas = document.querySelector('.hlc908_canvas');
  if (!hlc908_canvas) return;
  const hlc908_ctx = hlc908_canvas.getContext('2d');
  if (!hlc908_ctx) return;

  const hlc908_reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hlc908_particles = [];
  let hlc908_width = 0;
  let hlc908_height = 0;
  let hlc908_rafId = 0;

  function hlc908_resizeCanvas() {
    const hlc908_dpr = Math.min(window.devicePixelRatio || 1, 2);
    hlc908_width = window.innerWidth;
    hlc908_height = window.innerHeight;
    hlc908_canvas.width = Math.floor(hlc908_width * hlc908_dpr);
    hlc908_canvas.height = Math.floor(hlc908_height * hlc908_dpr);
    hlc908_ctx.setTransform(hlc908_dpr, 0, 0, hlc908_dpr, 0, 0);
  }

  function hlc908_seedParticles() {
    hlc908_particles.length = 0;
    const hlc908_count = Math.min(36, Math.max(16, Math.floor((hlc908_width * hlc908_height) / 36000)));
    for (let hlc908_i = 0; hlc908_i < hlc908_count; hlc908_i += 1) {
      hlc908_particles.push({
        x: Math.random() * hlc908_width,
        y: Math.random() * hlc908_height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 2 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.45
      });
    }
  }

  function hlc908_drawFrame() {
    hlc908_ctx.clearRect(0, 0, hlc908_width, hlc908_height);

    for (let hlc908_i = 0; hlc908_i < hlc908_particles.length; hlc908_i += 1) {
      const hlc908_p = hlc908_particles[hlc908_i];
      if (!hlc908_reduceMotion) {
        hlc908_p.x += hlc908_p.vx;
        hlc908_p.y += hlc908_p.vy;
        if (hlc908_p.x < 0 || hlc908_p.x > hlc908_width) hlc908_p.vx *= -1;
        if (hlc908_p.y < 0 || hlc908_p.y > hlc908_height) hlc908_p.vy *= -1;
      }

      hlc908_ctx.beginPath();
      hlc908_ctx.arc(hlc908_p.x, hlc908_p.y, hlc908_p.r, 0, Math.PI * 2);
      hlc908_ctx.fillStyle = `rgba(245, 180, 0, ${hlc908_p.alpha})`;
      hlc908_ctx.fill();

      for (let hlc908_j = hlc908_i + 1; hlc908_j < hlc908_particles.length; hlc908_j += 1) {
        const hlc908_q = hlc908_particles[hlc908_j];
        const hlc908_dx = hlc908_p.x - hlc908_q.x;
        const hlc908_dy = hlc908_p.y - hlc908_q.y;
        const hlc908_dist = Math.hypot(hlc908_dx, hlc908_dy);
        if (hlc908_dist < 135) {
          const hlc908_lineAlpha = (1 - hlc908_dist / 135) * 0.2;
          hlc908_ctx.beginPath();
          hlc908_ctx.moveTo(hlc908_p.x, hlc908_p.y);
          hlc908_ctx.lineTo(hlc908_q.x, hlc908_q.y);
          hlc908_ctx.strokeStyle = `rgba(234, 154, 0, ${hlc908_lineAlpha})`;
          hlc908_ctx.lineWidth = 1;
          hlc908_ctx.stroke();
        }
      }
    }

    if (!hlc908_reduceMotion) {
      hlc908_rafId = window.requestAnimationFrame(hlc908_drawFrame);
    }
  }

  hlc908_resizeCanvas();
  hlc908_seedParticles();
  hlc908_drawFrame();

  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(hlc908_rafId);
    hlc908_resizeCanvas();
    hlc908_seedParticles();
    hlc908_drawFrame();
  });
}

document.addEventListener('DOMContentLoaded', hlc908_initCanvas);
