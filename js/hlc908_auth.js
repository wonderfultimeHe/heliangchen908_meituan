function hlc908_drawCaptchaCanvas(hlc908_text) {
  const hlc908_canvas = document.querySelector('.hlc908_captcha_canvas');
  if (!hlc908_canvas) return;
  const hlc908_ctx = hlc908_canvas.getContext('2d');
  if (!hlc908_ctx) return;

  const hlc908_w = hlc908_canvas.width;
  const hlc908_h = hlc908_canvas.height;
  hlc908_ctx.clearRect(0, 0, hlc908_w, hlc908_h);

  const hlc908_bg = hlc908_ctx.createLinearGradient(0, 0, hlc908_w, hlc908_h);
  hlc908_bg.addColorStop(0, '#fffbeb');
  hlc908_bg.addColorStop(1, '#fef3c7');
  hlc908_ctx.fillStyle = hlc908_bg;
  hlc908_ctx.fillRect(0, 0, hlc908_w, hlc908_h);

  const hlc908_palette = ['#b45309', '#d97706', '#dc2626', '#1d4ed8', '#047857'];

  for (let hlc908_i = 0; hlc908_i < 5; hlc908_i += 1) {
    hlc908_ctx.beginPath();
    hlc908_ctx.moveTo(Math.random() * hlc908_w, Math.random() * hlc908_h);
    hlc908_ctx.bezierCurveTo(
      Math.random() * hlc908_w,
      Math.random() * hlc908_h,
      Math.random() * hlc908_w,
      Math.random() * hlc908_h,
      Math.random() * hlc908_w,
      Math.random() * hlc908_h
    );
    hlc908_ctx.strokeStyle = hlc908_palette[hlc908_i % hlc908_palette.length];
    hlc908_ctx.globalAlpha = 0.28;
    hlc908_ctx.lineWidth = 1.3;
    hlc908_ctx.stroke();
  }

  for (let hlc908_d = 0; hlc908_d < 28; hlc908_d += 1) {
    hlc908_ctx.beginPath();
    hlc908_ctx.arc(Math.random() * hlc908_w, Math.random() * hlc908_h, 1.1, 0, Math.PI * 2);
    hlc908_ctx.fillStyle = hlc908_palette[hlc908_d % hlc908_palette.length];
    hlc908_ctx.globalAlpha = 0.35;
    hlc908_ctx.fill();
  }

  hlc908_ctx.globalAlpha = 1;
  const hlc908_chars = String(hlc908_text || '').split('');
  const hlc908_step = (hlc908_w - 20) / Math.max(1, hlc908_chars.length);

  hlc908_chars.forEach((hlc908_ch, hlc908_idx) => {
    const hlc908_x = 14 + hlc908_idx * hlc908_step + hlc908_step * 0.35;
    const hlc908_y = hlc908_h * 0.56 + (Math.random() - 0.5) * 6;
    const hlc908_angle = (Math.random() - 0.5) * 0.42;
    hlc908_ctx.save();
    hlc908_ctx.translate(hlc908_x, hlc908_y);
    hlc908_ctx.rotate(hlc908_angle);
    hlc908_ctx.font = 'bold 22px "Segoe UI", Roboto, sans-serif';
    hlc908_ctx.fillStyle = hlc908_palette[(hlc908_idx + 1) % hlc908_palette.length];
    hlc908_ctx.textAlign = 'center';
    hlc908_ctx.textBaseline = 'middle';
    hlc908_ctx.fillText(hlc908_ch, 0, 0);
    hlc908_ctx.restore();
  });
}


function hlc908_exampleCaptcha() {
  const hlc908_sample = Math.floor(1000 + Math.random() * 9000).toString();
  document.querySelector('[name=captchaCode]').value = hlc908_sample;
  hlc908_drawCaptchaCanvas(hlc908_sample);
}
hlc908_exampleCaptcha();
document.querySelectorAll('.hlc908_captcha_canvas,.hlc908_captcha_refresh').forEach(hlc908_el => hlc908_el.addEventListener('click', hlc908_exampleCaptcha));
document.querySelector('.hlc908_auth_submit').addEventListener('click', () => location.assign('./profile.html'));
