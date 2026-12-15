/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-11 | 大模型：gpt-6.2-sol
 */
'use strict';

const he_adminLogin = './login.html?redirect=%2Fadmin.html';
const he_adminStatus = { active: '上架', inactive: '下架', pending: '待支付',
  paid: '已支付', completed: '已完成', cancelled: '已取消' };
const he_adminNames = { products: '商品', categories: '分类', users: '用户', orders: '订单' };
const he_adminSearchTips = { products: '商品名称、店铺、标签', categories: '分类名称或徽标', users: '用户名、昵称或角色', orders: '订单号、用户名、状态或备注' };
const he_adminHeaders = {
  products: ['商品 / 店铺', '分类', '现价 / 原价', '销量', '评分', '状态'],
  categories: ['分类', '徽标', '排序'],
  users: ['账号 / 昵称', '角色', '联系方式', '领券'],
  orders: ['订单号 / 时间', '用户', '商品明细', '订单金额', '状态', '备注']
};
const he_adminImages = ['pork.jpg', 'tea.jpg', 'mixuetea.jpg', 'lemon.jpg', 'triodrink.jpg',
  'stirfry.jpg', 'pizza.jpg', 'hotpot.jpg', 'hotel.jpg', 'fruit.jpg', 'sushi.jpg', 'coffee.jpg', 'rice.png'];
const he_adminIconImages = [...he_adminImages, 'hotelicon.png', 'cutlery.png', 'ticket.png', 'waimai.png'];
const he_adminOrderStatuses = ['pending', 'paid', 'completed', 'cancelled'];
const he_adminTrends = ['.he_admin_category_chart', '.he_admin_trend_chart', '.he_admin_status_chart'];
const he_adminEl = (he_selector) => document.querySelector(he_selector);
const he_adminDialog = he_adminEl('.he_admin_dialog');
const he_adminForm = he_adminEl('.he_admin_form');
const he_adminState = {
  entity: 'products', page: 1, size: 10, kw: '', pageCount: 1, rows: [], user: null,
  allowed: false, redirected: false, listRequest: 0, statRequest: 0, editorRequest: 0, busy: false
};

function he_adminGate(he_message, he_action) {
  he_adminState.allowed = false;
  he_adminEl('.he_admin_gate').hidden = false;
  he_adminEl('.he_admin_workspace').hidden = true;
  he_adminEl('.he_admin_account').hidden = true;
  he_adminEl('.he_admin_gate_text').textContent = he_message;
  he_adminEl('.he_admin_switch').hidden = he_action !== 'switch';
  he_adminEl('.he_admin_retry').hidden = he_action !== 'retry';
  if (he_adminDialog.open) he_adminDialog.close();
}

function he_adminRedirect() {
  if (he_adminState.redirected) return;
  he_adminState.redirected = true;
  he_clearAuth();
  he_adminGate('登录已失效或尚未登录，正在跳转…');
  he_toast('请先登录管理员账号');
  window.setTimeout(() => window.location.replace(he_adminLogin), 400);
}

async function he_adminApi(he_route, he_options = {}) {
  console.log('[he_admin_request]', he_options.method || 'GET', '/api' + he_route);
  try {
    return await he_api(he_route, { ...he_options, redirectOn401: false });
  } catch (he_error) {
    if (he_error.he_status === 401) he_adminRedirect();
    if (he_error.he_status === 403) he_adminGate('需要管理员账号（he_admin）权限', 'switch');
    throw he_error;
  }
}

function he_adminMoney(he_cents) {
  const he_digits = String(he_cents).padStart(3, '0');
  return '¥' + he_digits.slice(0, -2) + '.' + he_digits.slice(-2);
}

function he_adminImage(he_name) {
  return he_imgSrc(/^[a-zA-Z0-9_.-]+\.(?:png|jpg|jpeg|svg|webp)$/i.test(he_name ?? '') ? he_name : 'rice.png');
}

async function he_adminStart() {
  if (!he_getToken()) return he_adminRedirect();
  he_adminGate('正在验证管理员身份…');
  try {
    const he_overview = await he_adminApi('/admin/stat/overview');
    const he_user = await he_adminApi('/user/profile');
    if (he_user.role !== 'admin') return he_adminGate('需要管理员账号（he_admin）权限', 'switch');
    he_adminState.user = he_user;
    he_adminState.allowed = true;
    he_adminEl('.he_admin_gate').hidden = true;
    he_adminEl('.he_admin_workspace').hidden = false;
    const he_account = he_adminEl('.he_admin_account');
    he_account.textContent = he_user.username;
    he_account.hidden = false;
    he_adminRenderStats(he_overview);
    await he_adminLoadList();
  } catch (he_error) {
    if (![401, 403].includes(he_error.he_status)) he_adminGate('暂时无法验证身份：' + he_error.message, 'retry');
  }
}

function he_adminRenderStats(he_data) {
  const he_summary = he_data.summary;
  const he_metrics = [
    ['在售 / 总商品', he_summary.activeProductCount + ' / ' + he_summary.productCount],
    ['分类数', he_summary.categoryCount], ['用户数', he_summary.userCount],
    ['订单总数', he_summary.orderCount], ['累计成交额', he_adminMoney(he_summary.totalRevenueCents)],
    ['评价总数', he_summary.commentCount]
  ];
  he_adminEl('.he_admin_metrics').innerHTML = he_metrics.map(([he_name, he_value]) =>
    `<div class="he_admin_metric"><dt class="he_admin_metric_label">${he_name}</dt><dd class="he_admin_metric_value">${he_escapeHtml(he_value)}</dd></div>`).join('');
  if (!window.echarts) {
    he_adminEl('.he_admin_feedback').textContent = '图表脚本未加载，概览指标仍可查看。';
    return;
  }
  const he_axes = { tooltip: { trigger: 'axis', renderMode: 'richText' }, legend: { bottom: 0 },
    grid: { containLabel: true, top: 18, right: 22, bottom: 46, left: 18 } };
  const he_axis = { type: 'category', axisLabel: { width: 60, overflow: 'truncate' } };
  const he_options = [
    { ...he_axes, color: ['#14766e', '#e0a52a'],
      xAxis: { ...he_axis, data: he_data.categoryStats.map((he_row) => he_row.name) },
      yAxis: [{ type: 'value', minInterval: 1 }, { type: 'value', minInterval: 1, splitLine: { show: false } }],
      series: [{ name: '商品数', type: 'bar', data: he_data.categoryStats.map((he_row) => he_row.productCount), barMaxWidth: 23 },
        { name: '销量', type: 'bar', yAxisIndex: 1, data: he_data.categoryStats.map((he_row) => he_row.totalSales), barMaxWidth: 23 }] },
    { ...he_axes, color: ['#14766e', '#d18329'],
      xAxis: { ...he_axis, data: he_data.dailyOrderTrend.map((he_row) => he_row.date.slice(5)) },
      yAxis: [{ type: 'value', minInterval: 1 }, { type: 'value', splitLine: { show: false } }],
      series: [{ name: '订单数', type: 'line', data: he_data.dailyOrderTrend.map((he_row) => he_row.orderCount), smooth: true },
        { name: '成交额（元）', type: 'line', yAxisIndex: 1,
          data: he_data.dailyOrderTrend.map((he_row) => he_row.revenueCents / 100), smooth: true }] },
    { color: ['#a3aebe', '#14766e', '#e7ae35', '#5576a3'], tooltip: { trigger: 'item', renderMode: 'richText' },
      legend: { bottom: 0 }, series: [{ type: 'pie', radius: ['48%', '72%'], center: ['50%', '43%'],
        label: { show: false }, stillShowZeroSum: false,
        data: he_data.orderStatusStats.map((he_row) => ({ name: he_adminStatus[he_row.status], value: he_row.count })) }] }
  ];
  he_adminTrends.forEach((he_sel, he_index) => {
    const he_chartEl = he_adminEl(he_sel);
    const he_chart = window.echarts.getInstanceByDom(he_chartEl) || window.echarts.init(he_chartEl);
    he_chart.setOption({ ...he_options[he_index], aria: { enabled: true },
      animation: !matchMedia('(prefers-reduced-motion: reduce)').matches }, true);
  });
}

function he_adminResize() {
  for (const he_selector of he_adminTrends) window.echarts?.getInstanceByDom(he_adminEl(he_selector))?.resize();
}

async function he_adminLoadStats() {
  const he_request = ++he_adminState.statRequest;
  const he_data = await he_adminApi('/admin/stat/overview');
  if (he_adminState.allowed && he_request === he_adminState.statRequest) he_adminRenderStats(he_data);
}

const he_adminBadge = (he_status) => {
  const he_class = Object.hasOwn(he_adminStatus, he_status) ? 'he_admin_badge_' + he_status : '';
  return `<span class="he_admin_badge ${he_class}">${he_escapeHtml(he_adminStatus[he_status] || he_status)}</span>`;
};

function he_adminRow(he_entity, he_row) {
  const he_value = (he_key) => he_escapeHtml(he_row[he_key] ?? '—');
  const he_thumb = (he_key) => `<img class="he_admin_thumb" src="${he_adminImage(he_row[he_key])}" alt="" loading="lazy" width="48" height="48">`;
  const he_pair = (he_main, he_sub) => `<strong>${he_main}</strong><small class="he_admin_cell_sub">${he_sub}</small>`;
  switch (he_entity) {
    case 'products':
      return [`<div class="he_admin_product">${he_thumb('image')}<div>${he_pair(he_value('title'), he_value('shop'))}</div></div>`,
        he_value('category_name'), he_pair(he_adminMoney(Math.round(he_row.price * 100)),
          `<s>${he_adminMoney(Math.round(he_row.original_price * 100))}</s>`), he_value('sales'),
        Number(he_row.rating).toFixed(1), he_adminBadge(he_row.status)];
    case 'categories':
      return [`<div class="he_admin_product">${he_thumb('icon')}<strong>${he_value('name')}</strong></div>`, he_value('badge') || '—', he_value('sort_order')];
    case 'users':
      return [he_pair(he_value('username'), he_value('nickname')), he_row.role === 'admin' ? '管理员' : '学生',
        he_pair(he_value('phone'), he_value('email')), he_row.coupon_claimed ? '已领取' : '未领取'];
    default:
      return [he_pair(he_value('order_no'), he_value('created_at') + ' UTC'), he_value('username'),
        `<ul class="he_admin_items">${he_row.items.map((he_item) =>
          `<li>${he_escapeHtml(he_item.title)} × ${he_escapeHtml(he_item.qty)} <small class="he_admin_item_price">${he_adminMoney(he_item.unit_cents)}</small></li>`).join('')}</ul>`,
        he_adminMoney(he_row.total_cents), he_adminBadge(he_row.status), he_value('remark') || '—'];
  }
}

function he_adminRenderRows(he_data) {
  const { entity: he_entity, rows: he_rows } = he_adminState;
  const he_headers = [...he_adminHeaders[he_entity], '操作'];
  he_adminEl('.he_admin_thead').innerHTML = `<tr>${he_headers.map((he_label) => `<th class="he_admin_th" scope="col">${he_label}</th>`).join('')}</tr>`;
  he_adminEl('.he_admin_tbody').innerHTML = he_rows.map((he_row) => {
    const he_self = he_entity === 'users' && he_row.id === he_adminState.user.id;
    const he_toggle = he_entity === 'products' ? `<button class="he_admin_btn he_admin_row_btn" type="button" data-he-action="toggle">${he_row.status === 'active' ? '下架' : '上架'}</button>` : '';
    return `<tr data-he-id="${he_row.id}">${he_adminRow(he_entity, he_row).map((he_cell) => `<td class="he_admin_td">${he_cell}</td>`).join('')}
      <td class="he_admin_td"><div class="he_admin_controls">${he_toggle}
      <button class="he_admin_btn he_admin_row_btn" type="button" data-he-action="edit">编辑</button>
      <button class="he_admin_btn he_admin_row_btn he_admin_danger" type="button" data-he-action="delete"${he_self ? ' disabled title="不能删除当前管理员" aria-label="不能删除当前管理员"' : ''}>删除</button></div></td></tr>`;
  }).join('');
  he_adminEl('.he_admin_list_message').textContent = he_rows.length ? '' : '没有符合条件的记录。';
  he_adminEl('.he_admin_page_info').textContent = `共 ${he_data.total} 条 · 第 ${he_data.page} / ${he_adminState.pageCount} 页`;
  he_adminEl('.he_admin_prev').disabled = he_data.page <= 1;
  he_adminEl('.he_admin_next').disabled = he_data.page >= he_adminState.pageCount;
}

async function he_adminLoadList() {
  if (!he_adminState.allowed) return;
  const he_request = ++he_adminState.listRequest;
  const { entity: he_entity, page: he_page, size: he_size, kw: he_kw } = he_adminState;
  const he_params = new URLSearchParams({ page: he_page, size: he_size, kw: he_kw });
  try {
    const he_data = await he_adminApi(`/admin/${he_entity}?${he_params}`);
    if (!he_adminState.allowed || he_request !== he_adminState.listRequest) return;
    he_adminState.pageCount = Math.max(1, Math.ceil(he_data.total / he_size));
    if (he_page > he_adminState.pageCount) {
      he_adminState.page = he_adminState.pageCount;
      return he_adminLoadList();
    }
    he_adminState.rows = he_data.list;
    he_adminRenderRows(he_data);
  } catch (he_error) {
    if (he_adminState.allowed && he_request === he_adminState.listRequest) {
      he_adminEl('.he_admin_list_message').textContent = '列表加载失败：' + he_error.message;
    }
  }
}

// 表单字段只提交接口接受的业务字段；现有联系方式以掩码提示，留空保留。
const he_adminLabel = (he_text, he_html) => `<label class="he_admin_field"><span>${he_text}</span>${he_html}</label>`;
const he_adminInput = (he_name, he_label, he_value = '', he_attrs = '') =>
  he_adminLabel(he_label, `<input class="he_admin_input" name="${he_name}" value="${he_escapeHtml(he_value)}" ${he_attrs}>`);
const he_adminArea = (he_name, he_label, he_value = '') =>
  `<label class="he_admin_field he_admin_full"><span>${he_label}</span>
    <textarea class="he_admin_input he_admin_textarea" name="${he_name}" rows="3">${he_escapeHtml(he_value)}</textarea></label>`;
function he_adminSelect(he_name, he_label, he_options, he_value, he_attrs = '') {
  const he_html = he_options.map(([he_key, he_text]) =>
    `<option value="${he_escapeHtml(he_key)}"${String(he_value) === String(he_key) ? ' selected' : ''}>${he_escapeHtml(he_text)}</option>`).join('');
  return he_adminLabel(he_label, `<select class="he_admin_input" name="${he_name}" ${he_attrs}>${he_html}</select>`);
}

function he_adminImageField(he_key, he_title, he_images, he_value = 'rice.png') {
  const he_choices = [...new Set([...he_images, he_value])].map((he_img) =>
    [he_img, he_img.startsWith('he_upload_') ? '当前商品照片' : he_img]);
  if (he_key === 'image') {
    return `<div class="he_admin_image_field he_admin_photo he_admin_full">
      <img class="he_admin_preview" src="${he_adminImage(he_value)}" alt="商品图片预览" width="86" height="86">
      <div class="he_admin_photo_body">
        <div class="he_admin_photo_tools">
          ${he_adminSelect(he_key, he_title, he_choices, he_value, 'data-he-preview')}
          <label class="he_admin_btn he_admin_pick">上传图片
            <input type="file" accept="image/jpeg,image/png,image/webp" class="he_admin_file" aria-label="上传商品图片">
          </label>
        </div>
        <span class="he_admin_photo_hint" role="status">可选内置图或上传 JPG、PNG、WebP，最大 12 MB</span>
      </div>
    </div>`;
  }
  return `<div class="he_admin_image_field">
    ${he_adminSelect(he_key, he_title, he_choices, he_value, 'data-he-preview')}
    <img class="he_admin_preview" src="${he_adminImage(he_value)}" alt="本地图片预览" width="58" height="58">
  </div>`;
}

// 图片在保存商品时才随表单一起提交。取消弹窗不会产生上传文件。
async function he_adminCompress(he_file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(he_file.type)) throw new Error('请选择 JPG、PNG 或 WebP 图片');
  if (he_file.size > 12 * 1024 * 1024) throw new Error('图片超过 12 MB，请选择较小的图片');
  const he_image = new Image();
  const he_url = URL.createObjectURL(he_file);
  try {
    he_image.src = he_url;
    await he_image.decode().catch(() => { throw new Error('无法读取图片，请重新选择'); });
    const he_canvas = document.createElement('canvas');
    const he_ctx = he_canvas.getContext('2d');
    const he_prefix = 'data:image/jpeg;base64,';
    const he_maxEncoded = 240 * 1024 / 3 * 4;
    for (const he_edge of [960, 768, 576, 384]) {
      const he_scale = Math.min(1, he_edge / Math.max(he_image.naturalWidth, he_image.naturalHeight));
      he_canvas.width = Math.max(1, Math.round(he_image.naturalWidth * he_scale));
      he_canvas.height = Math.max(1, Math.round(he_image.naturalHeight * he_scale));
      he_ctx.fillStyle = '#fff';
      he_ctx.fillRect(0, 0, he_canvas.width, he_canvas.height);
      he_ctx.drawImage(he_image, 0, 0, he_canvas.width, he_canvas.height);
      const he_data = he_canvas.toDataURL('image/jpeg', 0.86);
      if (he_data.startsWith(he_prefix) && he_data.length - he_prefix.length <= he_maxEncoded) return he_data;
    }
    throw new Error('图片压缩失败，请更换图片');
  } finally {
    URL.revokeObjectURL(he_url);
  }
}

async function he_adminPickPhoto(he_input) {
  const he_file = he_input.files[0];
  if (!he_file || he_adminState.busy) return;
  he_input.value = '';
  const he_field = he_input.closest('.he_admin_photo');
  const he_select = he_field.querySelector('select');
  const he_hint = he_field.querySelector('.he_admin_photo_hint');
  const he_submit = he_adminEl('.he_admin_submit');
  he_submit.disabled = he_select.disabled = he_input.disabled = true;
  he_hint.textContent = '正在压缩图片…';
  he_adminEl('.he_admin_form_error').textContent = '';
  try {
    const he_data = await he_adminCompress(he_file);
    he_select.querySelector('[value=""]')?.remove();
    he_select.add(new Option('新上传的照片', '', false, true));
    he_field.querySelector('img').src = he_data;
    he_hint.textContent = he_file.name + ' · 保存后生效，切换选项可取消上传';
  } catch (he_error) {
    he_hint.textContent = he_error.message + '，当前图片未更改';
  } finally {
    he_select.disabled = he_input.disabled = false;
    if (he_input.isConnected) he_submit.disabled = false;
  }
}

async function he_adminOptions(he_entity) {
  const he_rows = [];
  for (let he_page = 1; ; he_page++) {
    const he_result = await he_adminApi(`/admin/${he_entity}?size=100&page=${he_page}`);
    he_rows.push(...he_result.list);
    if (he_page * he_result.size >= he_result.total) return he_rows;
  }
}

function he_adminOrderLine(he_products) {
  return `<div class="he_admin_order_line">
    ${he_adminSelect('product_id', '在售商品', [['', '请选择商品'], ...he_products.map((he_product) =>
      [he_product.id, `${he_product.title} · ${he_adminMoney(Math.round(he_product.price * 100))}`])], '', 'required')}
    ${he_adminInput('qty', '数量', 1, 'type="number" min="1" step="1" required')}
    <button class="he_admin_btn he_admin_item_remove" type="button">移除</button></div>`;
}

async function he_adminEditorFields(he_entity, he_row) {
  const he_value = he_row || {};
  if (he_entity === 'products') {
    const he_cats = await he_adminApi('/categories');
    if (!he_cats.length) throw new Error('请先新增商品分类');
    const he_moneyAttrs = 'required inputmode="decimal" pattern="[0-9]+([.][0-9]{1,2})?"';
    return [
      he_adminInput('title', '商品名称', he_value.title, 'required'),
      he_adminInput('shop', '店铺名', he_value.shop, 'required'),
      he_adminImageField('image', '商品图片', he_adminImages, he_value.image),
      he_adminSelect('category_id', '分类', he_cats.map((he_cat) => [he_cat.id, he_cat.name]), he_value.category_id),
      he_adminSelect('status', '商品状态', [['active', '上架'], ['inactive', '下架']], he_value.status),
      he_adminInput('price', '现价（元）', he_value.price, he_moneyAttrs),
      he_adminInput('original_price', '原价（元）', he_value.original_price, he_moneyAttrs),
      he_adminInput('address', '地址', he_value.address),
      he_adminInput('tags', '标签（逗号分隔）', he_value.tags?.join('，')),
      he_adminArea('description', '商品描述', he_value.description)
    ].join('');
  }
  if (he_entity === 'categories') return [
    he_adminInput('name', '分类名称', he_value.name, 'required'),
    he_adminImageField('icon', '分类图标', he_adminIconImages, he_value.icon),
    he_adminInput('badge', '徽标文字', he_value.badge),
    he_adminInput('sort_order', '排序值（从小到大）', he_value.sort_order ?? 0, 'type="number" step="1" required')
  ].join('');
  if (he_entity === 'users') return [
    he_adminInput('username', '用户名', he_value.username, 'required pattern="[A-Za-z0-9_]{3,20}"'),
    he_adminInput('nickname', '昵称', he_value.nickname, 'required'),
    he_adminSelect('role', '角色', [['student', '学生'], ['admin', '管理员']], he_value.role),
    he_adminSelect('coupon_claimed', '领券状态', [[0, '未领取'], [1, '已领取']], he_value.coupon_claimed),
    he_adminInput('phone', '手机号', '', `type="tel" pattern="1[3-9][0-9]{9}" placeholder="${he_escapeHtml(he_value.phone || '选填')}"`),
    he_adminInput('email', '邮箱', '', `type="email" placeholder="${he_escapeHtml(he_value.email || '选填')}"`),
    he_row ? `<div class="he_admin_full"><p class="he_admin_help">留空保留原联系方式。需要清空时勾选对应选项。</p>
      <label><input type="checkbox" name="clear_phone"> 清空手机号</label>
      <label><input type="checkbox" name="clear_email"> 清空邮箱</label></div>` : '',
    he_adminInput('password', he_row ? '新密码（留空保留）' : '密码（至少 6 位）', '',
      `type="password" minlength="6" autocomplete="new-password" ${he_row ? '' : 'required'}`)
  ].join('');
  const he_order = [
    he_adminSelect('status', '订单状态', he_adminOrderStatuses.map((he_status) => [he_status, he_adminStatus[he_status]]), he_value.status),
    he_adminArea('remark', '备注', he_value.remark)
  ];
  if (he_row) return he_order.join('');

  const [he_users, he_catalog] = await Promise.all([he_adminOptions('users'), he_adminOptions('products')]);
  const he_products = he_catalog.filter((he_product) => he_product.status === 'active');
  if (!he_products.length || !he_users.length) throw new Error('补单需要至少一个用户和一件在售商品');
  const he_fields = he_adminSelect('user_id', '下单用户', [['', '请选择用户'], ...he_users.map((he_user) =>
    [he_user.id, `${he_user.username} · ${he_user.nickname}`])], '', 'required');
  const he_lines = `<div class="he_admin_full"><div class="he_admin_order_lines">${he_adminOrderLine(he_products)}</div>
    <button class="he_admin_btn he_admin_item_add" type="button">添加商品明细</button></div>`;
  return he_fields + he_order.join('') + he_lines;
}

function he_adminPayload(he_entity, he_edit) {
  const he_values = Object.fromEntries(new FormData(he_adminForm));
  if (he_entity === 'products') {
    if (he_values.image === '') {
      he_values.imageData = he_adminForm.querySelector('.he_admin_preview').src;
      delete he_values.image;
    }
    he_values.price = Number(he_values.price);
    he_values.original_price = Number(he_values.original_price);
    if (![he_values.price, he_values.original_price].every((he_price) => Number.isSafeInteger(Math.round(he_price * 100)))) {
      throw new Error('金额超出可保存范围');
    }
    if (he_values.original_price < he_values.price) throw new Error('原价不能低于现价，请提高原价后保存。');
    he_values.category_id = Number(he_values.category_id);
    he_values.tags = he_values.tags.split(/[,，]/).map((he_tag) => he_tag.trim()).filter(Boolean);
  }
  if (he_entity === 'categories') he_values.sort_order = Number(he_values.sort_order);
  if (he_entity === 'users') {
    for (const he_key of ['phone', 'email']) {
      if (he_values['clear_' + he_key]) he_values[he_key] = null;
      else if (!he_values[he_key]) delete he_values[he_key];
      delete he_values['clear_' + he_key];
    }
    if (!he_values.password) delete he_values.password;
    he_values.coupon_claimed = Number(he_values.coupon_claimed);
  }
  if (he_entity === 'orders' && !he_edit) {
    he_values.user_id = Number(he_values.user_id);
    he_values.items = Array.from(he_adminForm.querySelectorAll('.he_admin_order_line'), (he_line) =>
      ({ product_id: Number(he_line.querySelector('[name="product_id"]').value), qty: Number(he_line.querySelector('[name="qty"]').value) }));
    delete he_values.product_id;
    delete he_values.qty;
  }
  return he_values;
}

async function he_adminWrite(he_entity, he_path, he_method, he_body) {
  await he_adminApi('/admin/' + he_path, { method: he_method, body: he_body });
  if (he_adminDialog.open) he_adminDialog.close();
  he_toast('操作成功');
  const he_reloads = [he_adminLoadStats()];
  if (he_entity === he_adminState.entity) he_reloads.push(he_adminLoadList());
  try {
    await Promise.all(he_reloads);
    he_adminEl('.he_admin_feedback').textContent = '';
  } catch (he_error) {
    if (he_adminState.allowed) he_adminEl('.he_admin_feedback').textContent = '操作已保存，统计刷新失败：' + he_error.message;
  }
}

async function he_adminOpen(he_entity, he_row, he_delete = false) {
  const he_ticket = ++he_adminState.editorRequest;
  const he_fields = he_adminEl('.he_admin_fields');
  const he_name = he_adminNames[he_entity];
  const he_title = he_delete ? '删除' + he_name : he_row ? '编辑' + he_name : he_entity === 'orders' ? '手动补单' : '新增' + he_name;
  const he_submit = he_adminEl('.he_admin_submit');
  try {
    const he_markup = he_delete ? `<p class="he_admin_full">确认删除${he_name}「${he_escapeHtml(he_row.title ||
      he_row.name || he_row.username || he_row.order_no)}」？</p>` : await he_adminEditorFields(he_entity, he_row);
    if (!he_adminState.allowed || he_ticket !== he_adminState.editorRequest) return;
    he_fields.innerHTML = he_markup;
    he_adminEl('.he_admin_dialog_title').textContent = he_title;
    he_adminDialog.setAttribute('aria-label', he_title);
    he_adminEl('.he_admin_form_error').textContent = '';
    he_submit.textContent = he_delete ? '确认删除' : '保存';
    he_submit.classList.toggle('he_admin_danger_fill', he_delete);
    he_submit.disabled = false;
    he_adminForm.dataset.heEntity = he_entity;
    he_adminForm.dataset.heMethod = he_delete ? 'DELETE' : he_row ? 'PUT' : 'POST';
    he_adminForm.dataset.heId = he_row?.id ?? '';
    if (!he_adminDialog.open) he_adminDialog.showModal();
  } catch (he_error) {
    if (he_adminState.allowed) he_toast(he_error.message);
  }
}

he_adminForm.addEventListener('submit', async (he_event) => {
  he_event.preventDefault();
  if (he_adminState.busy || he_adminEl('.he_admin_submit').disabled) return;
  const { heEntity: he_entity, heMethod: he_method, heId: he_id } = he_adminForm.dataset;
  const he_submit = he_adminEl('.he_admin_submit');
  he_adminState.busy = true;
  he_submit.disabled = true;
  he_adminEl('.he_admin_form_error').textContent = '';
  try {
    const he_body = he_method === 'DELETE' ? undefined : he_adminPayload(he_entity, Boolean(he_id));
    await he_adminWrite(he_entity, he_id ? he_entity + '/' + he_id : he_entity, he_method, he_body);
  } catch (he_error) {
    he_adminEl('.he_admin_form_error').textContent = he_error.message;
  } finally {
    he_adminState.busy = false;
    he_submit.disabled = false;
  }
});

he_adminForm.addEventListener('change', (he_event) => {
  if (he_event.target.matches('.he_admin_file')) return he_adminPickPhoto(he_event.target);
  const he_select = he_event.target.closest('[data-he-preview]');
  if (!he_select) return;
  const he_field = he_select.closest('.he_admin_image_field');
  he_field.querySelector('.he_admin_preview').src = he_adminImage(he_select.value);
  if (he_select.name === 'image') {
    he_select.querySelector('[value=""]')?.remove();
    he_field.querySelector('.he_admin_photo_hint').textContent = '已选择图片，点击保存后生效';
  }
});

he_adminForm.addEventListener('click', (he_event) => {
  if (he_event.target.closest('.he_admin_dismiss') && !he_adminState.busy) he_adminDialog.close();
  const he_lines = he_adminEl('.he_admin_order_lines');
  if (!he_lines) return;
  if (he_event.target.closest('.he_admin_item_add')) {
    const he_clone = he_lines.firstElementChild.cloneNode(true);
    he_clone.querySelector('select').selectedIndex = 0;
    he_clone.querySelector('input').value = 1;
    he_lines.appendChild(he_clone);
  }
  const he_remove = he_event.target.closest('.he_admin_item_remove');
  if (he_remove && he_lines.children.length > 1) he_remove.closest('.he_admin_order_line').remove();
});
he_adminDialog.addEventListener('cancel', (he_event) => {
  if (he_adminState.busy) he_event.preventDefault();
});
he_adminDialog.addEventListener('close', () => {
  // 关闭时释放照片预览，避免下次打开表单时保留旧的选择。
  if (!he_adminDialog.open) he_adminEl('.he_admin_fields').replaceChildren();
});

he_adminEl('.he_admin_tbody').addEventListener('click', async (he_event) => {
  const he_button = he_event.target.closest('[data-he-action]');
  if (!he_button || he_adminState.busy) return;
  const he_id = Number(he_button.closest('tr').dataset.heId);
  const he_entity = he_adminState.entity;
  const he_row = he_adminState.rows.find((he_item) => he_item.id === he_id);
  if (!he_row) return;
  const he_action = he_button.dataset.heAction;
  if (he_action !== 'toggle') return he_adminOpen(he_entity, he_row, he_action === 'delete');
  he_adminState.busy = true;
  he_button.disabled = true;
  try {
    await he_adminWrite(he_entity, he_entity + '/' + he_id, 'PUT', { status: he_row.status === 'active' ? 'inactive' : 'active' });
  } catch (he_error) {
    if (he_adminState.allowed) he_toast(he_error.message);
  } finally {
    he_adminState.busy = false;
    he_button.disabled = false;
  }
});

he_adminEl('.he_admin_tabs').addEventListener('click', (he_event) => {
  const he_tab = he_event.target.closest('.he_admin_tab');
  if (!he_tab || he_tab.dataset.heEntity === he_adminState.entity) return;
  const he_entity = he_tab.dataset.heEntity;
  Object.assign(he_adminState, { entity: he_entity, rows: [], kw: '', page: 1 });
  ++he_adminState.editorRequest;
  for (const he_other of document.querySelectorAll('.he_admin_tab')) he_other.setAttribute('aria-pressed', he_other === he_tab);
  const he_kw = he_adminEl('.he_admin_keyword');
  he_kw.value = '';
  he_kw.placeholder = '搜索' + he_adminSearchTips[he_entity];
  he_adminEl('.he_admin_add').textContent = he_entity === 'orders' ? '手动补单' : '新增' + he_adminNames[he_entity];
  he_adminEl('.he_admin_thead').textContent = '';
  he_adminEl('.he_admin_tbody').textContent = '';
  he_adminEl('.he_admin_list_message').textContent = '正在加载…';
  he_adminLoadList();
});

he_adminEl('.he_admin_search').addEventListener('submit', (he_event) => {
  he_event.preventDefault();
  he_adminState.kw = he_adminEl('.he_admin_keyword').value.trim();
  he_adminState.page = 1;
  he_adminLoadList();
});
he_adminEl('.he_admin_size').addEventListener('change', (he_event) => {
  he_adminState.size = Number(he_event.target.value);
  he_adminState.page = 1;
  he_adminLoadList();
});
for (const [he_selector, he_step] of [['.he_admin_prev', -1], ['.he_admin_next', 1]]) {
  he_adminEl(he_selector).addEventListener('click', () => {
    he_adminState.page = Math.max(1, Math.min(he_adminState.pageCount, he_adminState.page + he_step));
    he_adminLoadList();
  });
}
he_adminEl('.he_admin_add').addEventListener('click', () => he_adminOpen(he_adminState.entity));
he_adminEl('.he_admin_reload').addEventListener('click', he_adminLoadList);
he_adminEl('.he_admin_refresh').addEventListener('click', async (he_event) => {
  const he_button = he_event.currentTarget;
  he_button.disabled = true;
  try {
    await he_adminLoadStats();
    if (he_adminState.allowed) he_adminEl('.he_admin_feedback').textContent = '统计已刷新';
  } catch (he_error) {
    if (he_adminState.allowed) he_adminEl('.he_admin_feedback').textContent = '统计刷新失败：' + he_error.message;
  } finally { he_button.disabled = false; }
});
he_adminEl('.he_admin_switch').addEventListener('click', () => {
  he_clearAuth();
  window.location.assign(he_adminLogin);
});
he_adminEl('.he_admin_retry').addEventListener('click', he_adminStart);
window.addEventListener('resize', he_adminResize);
function he_adminSyncOrders() {
  if (he_adminState.allowed && he_adminState.entity === 'orders' && !document.hidden) he_adminLoadList();
}
window.addEventListener('focus', he_adminSyncOrders);
window.setInterval(he_adminSyncOrders, 15000);
he_adminStart();
