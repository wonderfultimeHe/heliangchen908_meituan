/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：Gemini
 */

const he_authState = {
  captchaId: '',
  codeText: ''
};

function he_safeRedirect(he_raw) {
  if (!he_raw || typeof he_raw !== 'string') return './profile.html';
  if (he_raw.startsWith('/') && !he_raw.startsWith('//')) return he_raw;
  return './profile.html';
}

function he_drawCaptchaCanvas(he_text) {
  const he_canvas = document.querySelector('.he_captcha_canvas');
  if (!he_canvas) return;
  const he_ctx = he_canvas.getContext('2d');
  if (!he_ctx) return;

  const he_w = he_canvas.width;
  const he_h = he_canvas.height;
  he_ctx.clearRect(0, 0, he_w, he_h);

  const he_bg = he_ctx.createLinearGradient(0, 0, he_w, he_h);
  he_bg.addColorStop(0, '#fffbeb');
  he_bg.addColorStop(1, '#fef3c7');
  he_ctx.fillStyle = he_bg;
  he_ctx.fillRect(0, 0, he_w, he_h);

  const he_palette = ['#b45309', '#d97706', '#dc2626', '#1d4ed8', '#047857'];

  for (let he_i = 0; he_i < 5; he_i += 1) {
    he_ctx.beginPath();
    he_ctx.moveTo(Math.random() * he_w, Math.random() * he_h);
    he_ctx.bezierCurveTo(
      Math.random() * he_w,
      Math.random() * he_h,
      Math.random() * he_w,
      Math.random() * he_h,
      Math.random() * he_w,
      Math.random() * he_h
    );
    he_ctx.strokeStyle = he_palette[he_i % he_palette.length];
    he_ctx.globalAlpha = 0.28;
    he_ctx.lineWidth = 1.3;
    he_ctx.stroke();
  }

  for (let he_d = 0; he_d < 28; he_d += 1) {
    he_ctx.beginPath();
    he_ctx.arc(Math.random() * he_w, Math.random() * he_h, 1.1, 0, Math.PI * 2);
    he_ctx.fillStyle = he_palette[he_d % he_palette.length];
    he_ctx.globalAlpha = 0.35;
    he_ctx.fill();
  }

  he_ctx.globalAlpha = 1;
  const he_chars = String(he_text || '').split('');
  const he_step = (he_w - 20) / Math.max(1, he_chars.length);

  he_chars.forEach((he_ch, he_idx) => {
    const he_x = 14 + he_idx * he_step + he_step * 0.35;
    const he_y = he_h * 0.56 + (Math.random() - 0.5) * 6;
    const he_angle = (Math.random() - 0.5) * 0.42;
    he_ctx.save();
    he_ctx.translate(he_x, he_y);
    he_ctx.rotate(he_angle);
    he_ctx.font = 'bold 22px "Segoe UI", Roboto, sans-serif';
    he_ctx.fillStyle = he_palette[(he_idx + 1) % he_palette.length];
    he_ctx.textAlign = 'center';
    he_ctx.textBaseline = 'middle';
    he_ctx.fillText(he_ch, 0, 0);
    he_ctx.restore();
  });
}

async function he_refreshCaptcha() {
  try {
    const he_data = await he_api('/user/captcha', { redirectOn401: false });
    he_authState.captchaId = he_data.captchaId;
    he_authState.codeText = he_data.codeText;
    he_drawCaptchaCanvas(he_data.codeText);
  } catch (he_err) {
    he_toast(`验证码加载失败：${he_err.message}`);
  }
}

function he_setFieldMessage(he_form, he_name, he_msg, he_ok) {
  const he_box = he_form.querySelector(`[data-msg-for="${he_name}"]`);
  if (!he_box) return;
  he_box.textContent = he_msg;
  he_box.classList.remove('he_field_err', 'he_field_ok');
  if (he_msg) {
    he_box.classList.add(he_ok ? 'he_field_ok' : 'he_field_err');
  }
}

function he_validateField(he_form, he_name, he_isRegister) {
  const he_el = he_form.querySelector(`[name="${he_name}"]`);
  if (!he_el) return true;
  const he_val = he_el.value.trim();

  if (he_name === 'username') {
    const he_pass = /^[A-Za-z0-9_]{3,20}$/.test(he_val);
    he_setFieldMessage(he_form, he_name, he_pass ? '用户名格式正确' : '需 3-20 位字母、数字或下划线', he_pass);
    return he_pass;
  }

  if (he_name === 'nickname') {
    const he_pass = he_val.length > 0 && he_val.length <= 24;
    he_setFieldMessage(he_form, he_name, he_pass ? '昵称可用' : '请输入 1-24 字昵称', he_pass);
    return he_pass;
  }

  if (he_name === 'password') {
    const he_raw = he_el.value;
    const he_pass = Array.from(he_raw).length >= 6;
    he_setFieldMessage(he_form, he_name, he_pass ? '密码长度符合要求' : '密码至少需要 6 个字符', he_pass);
    if (he_isRegister) {
      const he_confirmEl = he_form.querySelector('[name="confirmPassword"]');
      if (he_confirmEl && he_confirmEl.value) {
        he_validateField(he_form, 'confirmPassword', true);
      }
    }
    return he_pass;
  }

  if (he_name === 'confirmPassword') {
    const he_pwd = he_form.querySelector('[name="password"]')?.value || '';
    const he_pass = Boolean(he_el.value) && he_el.value === he_pwd;
    he_setFieldMessage(he_form, he_name, he_pass ? '两次密码一致' : '两次输入的密码不一致', he_pass);
    return he_pass;
  }

  if (he_name === 'phone') {
    if (!he_val) {
      he_setFieldMessage(he_form, he_name, '选填：11 位中国大陆手机号', true);
      return true;
    }
    const he_pass = /^1[3-9]\d{9}$/.test(he_val);
    he_setFieldMessage(he_form, he_name, he_pass ? '手机号格式正确' : '请输入正确的 11 位手机号', he_pass);
    return he_pass;
  }

  if (he_name === 'email') {
    if (!he_val) {
      he_setFieldMessage(he_form, he_name, '选填：用于接收校园账单提醒', true);
      return true;
    }
    const he_pass = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(he_val);
    he_setFieldMessage(he_form, he_name, he_pass ? '邮箱格式正确' : '请输入有效的邮箱地址', he_pass);
    return he_pass;
  }

  if (he_name === 'captchaCode') {
    const he_pass = /^[A-Za-z0-9]{4}$/.test(he_val);
    he_setFieldMessage(he_form, he_name, he_pass ? '' : '请输入 4 位图形验证码', he_pass);
    return he_pass;
  }

  return true;
}

function he_triggerShake(he_el) {
  if (!he_el) return;
  he_el.classList.remove('he_shake');
  void he_el.offsetWidth;
  he_el.classList.add('he_shake');
}

function he_initAuth() {
  const he_page = document.body.dataset.hePage;
  const he_isRegister = he_page === 'register';
  const he_form = document.querySelector('.he_auth_form');
  const he_card = document.querySelector('.he_auth_card');
  if (!he_form) return;

  he_refreshCaptcha();

  if (!he_isRegister) {
    const he_prefillUser = new URLSearchParams(window.location.search).get('username');
    if (he_prefillUser) {
      const he_userInput = he_form.querySelector('[name="username"]');
      if (he_userInput) he_userInput.value = he_prefillUser;
    }
  }

  document.querySelector('.he_captcha_canvas')?.addEventListener('click', he_refreshCaptcha);
  document.querySelector('.he_captcha_refresh')?.addEventListener('click', he_refreshCaptcha);

  he_form.querySelectorAll('.he_eye_btn').forEach((he_btn) => {
    he_btn.addEventListener('click', () => {
      const he_input = he_btn.closest('.he_auth_input_wrap')?.querySelector('input');
      if (!he_input) return;
      const he_nextShow = he_input.type === 'password';
      he_input.type = he_nextShow ? 'text' : 'password';
      he_btn.textContent = he_nextShow ? '隐藏' : '显示';
    });
  });

  const he_fieldNames = he_isRegister
    ? ['username', 'nickname', 'password', 'confirmPassword', 'phone', 'email', 'captchaCode']
    : ['username', 'password', 'captchaCode'];

  he_fieldNames.forEach((he_name) => {
    const he_input = he_form.querySelector(`[name="${he_name}"]`);
    he_input?.addEventListener('input', () => he_validateField(he_form, he_name, he_isRegister));
    he_input?.addEventListener('blur', () => he_validateField(he_form, he_name, he_isRegister));
  });

  document.querySelectorAll('[data-demo]').forEach((he_btn) => {
    he_btn.addEventListener('click', () => {
      const he_isAdmin = he_btn.dataset.demo === 'admin';
      const he_uInput = he_form.querySelector('[name="username"]');
      const he_pInput = he_form.querySelector('[name="password"]');
      const he_cInput = he_form.querySelector('[name="captchaCode"]');
      const he_agree = he_form.querySelector('[name="agree"]');
      if (he_uInput) he_uInput.value = he_isAdmin ? 'he_admin' : 'he_student01';
      if (he_pInput) he_pInput.value = he_isAdmin ? 'CampusAdmin-908' : 'CampusStudent-908';
      if (he_agree) he_agree.checked = true;
      he_validateField(he_form, 'username', false);
      he_validateField(he_form, 'password', false);
      if (he_cInput) he_cInput.focus();
      he_toast(`已填入${he_isAdmin ? '管理员' : '校园学生'}演示账号，请输入图形验证码`);
    });
  });

  he_form.addEventListener('submit', async (he_ev) => {
    he_ev.preventDefault();
    const he_allValid = he_fieldNames.every((he_name) => he_validateField(he_form, he_name, he_isRegister));
    const he_agree = he_form.querySelector('[name="agree"]');
    if (he_agree && !he_agree.checked) {
      he_triggerShake(he_card);
      he_toast('请先勾选同意美团校园演示服务条款');
      return;
    }
    if (!he_allValid) {
      he_triggerShake(he_card);
      he_toast('请检查标红的输入项');
      return;
    }

    const he_submit = he_form.querySelector('.he_auth_submit');
    if (he_submit) he_submit.disabled = true;

    const he_username = he_form.querySelector('[name="username"]').value.trim();
    const he_password = he_form.querySelector('[name="password"]').value;
    const he_captchaCode = he_form.querySelector('[name="captchaCode"]').value.trim();

    try {
      if (he_isRegister) {
        const he_payload = {
          username: he_username,
          password: he_password,
          nickname: he_form.querySelector('[name="nickname"]').value.trim(),
          captchaId: he_authState.captchaId,
          captchaCode: he_captchaCode
        };
        const he_phone = he_form.querySelector('[name="phone"]').value.trim();
        const he_email = he_form.querySelector('[name="email"]').value.trim();
        if (he_phone) he_payload.phone = he_phone;
        if (he_email) he_payload.email = he_email;

        await he_api('/user/register', { method: 'POST', body: he_payload, redirectOn401: false });
        he_toast('注册成功，请登录');
        window.setTimeout(() => {
          window.location.href = `./login.html?username=${encodeURIComponent(he_username)}`;
        }, 700);
      } else {
        const he_res = await he_api('/user/login', {
          method: 'POST',
          body: {
            username: he_username,
            password: he_password,
            captchaId: he_authState.captchaId,
            captchaCode: he_captchaCode
          },
          redirectOn401: false
        });
        he_setAuth(he_res.token, he_res.user);
        he_toast('登录成功');
        const he_redirect = he_safeRedirect(new URLSearchParams(window.location.search).get('redirect'));
        window.setTimeout(() => {
          window.location.href = he_redirect;
        }, 550);
      }
    } catch (he_err) {
      he_triggerShake(he_card);
      he_toast(he_err.message);
      const he_capInput = he_form.querySelector('[name="captchaCode"]');
      if (he_capInput) he_capInput.value = '';
      await he_refreshCaptcha();
      if (he_submit) he_submit.disabled = false;
    }
  });
}

document.addEventListener('DOMContentLoaded', he_initAuth);
