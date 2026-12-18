const hlc908_storageKeys = {
  token: 'hlc908_pages_token',
  user: 'hlc908_pages_user',
  place: 'hlc908_pages_place',
  favorites: 'hlc908_pages_favorites',
  history: 'hlc908_pages_history',
  listLayout: 'hlc908_pages_list_layout',
  searchHistory: 'hlc908_pages_search_history'
};

let hlc908_toastTimer = 0;

function hlc908_escapeHtml(hlc908_value) {
  return String(hlc908_value ?? '').replace(/[&<>"']/g, (hlc908_ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[hlc908_ch]));
}

function hlc908_formatYuan(hlc908_yuan) {
  const hlc908_num = Number(hlc908_yuan || 0);
  return Number.isInteger(hlc908_num) ? String(hlc908_num) : Number(hlc908_num.toFixed(2)).toString();
}

function hlc908_formatCents(hlc908_cents) {
  return hlc908_formatYuan(Number(hlc908_cents || 0) / 100);
}

function hlc908_imgSrc(hlc908_filename) {
  const hlc908_file = String(hlc908_filename || '').replace(/^\/images\//, '');
  return /^[a-zA-Z0-9_.-]+\.(?:png|jpe?g|svg|webp)$/i.test(hlc908_file)
    ? `./images/${hlc908_file}` : './images/rice.png';
}

function hlc908_getToken() {
  return localStorage.getItem(hlc908_storageKeys.token) || '';
}

function hlc908_getUser() {
  try {
    const hlc908_raw = localStorage.getItem(hlc908_storageKeys.user);
    return hlc908_raw ? JSON.parse(hlc908_raw) : null;
  } catch (hlc908_err) {
    console.error('[hlc908_storage_error]', hlc908_err);
    return null;
  }
}

function hlc908_setAuth(hlc908_token, hlc908_user) {
  localStorage.setItem(hlc908_storageKeys.token, hlc908_token || '');
  localStorage.setItem(hlc908_storageKeys.user, JSON.stringify(hlc908_user || null));
}

function hlc908_clearAuth() {
  localStorage.removeItem(hlc908_storageKeys.token);
  localStorage.removeItem(hlc908_storageKeys.user);
}

function hlc908_getStorageList(hlc908_key) {
  try {
    const hlc908_raw = localStorage.getItem(hlc908_key);
    const hlc908_parsed = hlc908_raw ? JSON.parse(hlc908_raw) : [];
    return Array.isArray(hlc908_parsed) ? hlc908_parsed : [];
  } catch (hlc908_err) {
    console.error('[hlc908_storage_error]', hlc908_err);
    return [];
  }
}

function hlc908_saveStorageList(hlc908_key, hlc908_list) {
  localStorage.setItem(hlc908_key, JSON.stringify(hlc908_list));
}

function hlc908_toggleStoredId(hlc908_key, hlc908_id) {
  const hlc908_ids = hlc908_getStorageList(hlc908_key).map(Number);
  const hlc908_exists = hlc908_ids.includes(hlc908_id);
  hlc908_saveStorageList(hlc908_key, hlc908_exists ? hlc908_ids.filter((hlc908_x) => hlc908_x !== hlc908_id) : [hlc908_id, ...hlc908_ids]);
  return !hlc908_exists;
}

function hlc908_getPlace() {
  return localStorage.getItem(hlc908_storageKeys.place) || '大连东软信息学院(软件园校区)';
}

function hlc908_setPlace(hlc908_place) {
  localStorage.setItem(hlc908_storageKeys.place, String(hlc908_place || '').trim() || '大连东软信息学院(软件园校区)');
}

function hlc908_ensureToastEl() {
  let hlc908_el = document.querySelector('.hlc908_toast');
  if (!hlc908_el) {
    hlc908_el = document.createElement('aside');
    hlc908_el.className = 'hlc908_toast';
    hlc908_el.setAttribute('role', 'status');
    document.body.appendChild(hlc908_el);
  }
  return hlc908_el;
}

function hlc908_toast(hlc908_message) {
  const hlc908_el = hlc908_ensureToastEl();
  const hlc908_container = document.querySelector('.hlc908_modal_backdrop[open]') || document.body;
  if (hlc908_el.parentElement !== hlc908_container) hlc908_container.appendChild(hlc908_el);
  hlc908_el.textContent = hlc908_message;
  hlc908_el.classList.add('hlc908_toast_show');
  window.clearTimeout(hlc908_toastTimer);
  hlc908_toastTimer = window.setTimeout(() => {
    hlc908_el.classList.remove('hlc908_toast_show');
  }, 2200);
}


const hlc908_seed = {"categories":[{"id":1,"name":"校园简餐","icon":"rice.png","badge":"午市","product_count":2},{"id":2,"name":"茶饮果饮","icon":"tea.jpg","badge":"人气","product_count":4},{"id":3,"name":"现炒小馆","icon":"stirfry.jpg","badge":"","product_count":1},{"id":4,"name":"西式快餐","icon":"pizza.jpg","badge":"拼单","product_count":1},{"id":5,"name":"周末聚餐","icon":"hotpot.jpg","badge":"","product_count":1},{"id":6,"name":"周边住宿","icon":"hotelicon.png","badge":"预约","product_count":1},{"id":7,"name":"鲜果零食","icon":"fruit.jpg","badge":"当日","product_count":1},{"id":8,"name":"咖啡烘焙","icon":"coffee.jpg","badge":"早八","product_count":1}],"products":[{"id":1,"category_id":1,"category_name":"校园简餐","title":"锅包肉配米饭","shop":"园区家常饭堂","tags":["午餐","酸甜"],"image":"pork.jpg","price":16.8,"original_price":21.0,"sales":217,"rating":4.8,"address":"软件园校区食堂取餐区","description":"一份锅包肉配东北大米饭和当日小菜。","status":"active"},{"id":2,"category_id":2,"category_name":"茶饮果饮","title":"茉莉鲜奶茶","shop":"软件园茶铺","tags":["少冰","可选糖度"],"image":"tea.jpg","price":9.9,"original_price":13.0,"sales":152,"rating":4.7,"address":"软件园路校园步行区","description":"茉莉茶底加鲜奶，可备注三分糖。","status":"active"},{"id":3,"category_id":2,"category_name":"茶饮果饮","title":"蜜雪冰城冰鲜柠檬水","shop":"蜜雪冰城（软件园商圈）","tags":["冰饮","到店自取"],"image":"mixuetea.jpg","price":4.0,"original_price":5.0,"sales":308,"rating":4.8,"address":"软件园路沿街自取点","description":"现捣柠檬搭配冰水，适合课间自取。","status":"active"},{"id":4,"category_id":2,"category_name":"茶饮果饮","title":"手打香水柠檬茶","shop":"园区柠檬站","tags":["清爽","现打"],"image":"lemon.jpg","price":8.5,"original_price":11.0,"sales":129,"rating":4.6,"address":"软件园校区周边饮品区","description":"香水柠檬配红茶，可选去冰。","status":"active"},{"id":5,"category_id":2,"category_name":"茶饮果饮","title":"社团活动三杯果饮","shop":"课后饮品社","tags":["三杯装","社团拼单"],"image":"triodrink.jpg","price":24.0,"original_price":30.0,"sales":86,"rating":4.7,"address":"软件园路校园步行区","description":"三种口味各一杯，提供提袋方便带回活动室。","status":"active"},{"id":6,"category_id":3,"category_name":"现炒小馆","title":"青椒肉丝双拼饭","shop":"园区现炒档","tags":["现炒","配汤"],"image":"stirfry.jpg","price":18.0,"original_price":22.0,"sales":143,"rating":4.8,"address":"软件园校区食堂取餐区","description":"青椒肉丝搭配时蔬和米饭，附一碗例汤。","status":"active"},{"id":7,"category_id":4,"category_name":"西式快餐","title":"芝士披萨双人餐","shop":"软件园披萨工坊","tags":["双人餐","烤制"],"image":"pizza.jpg","price":39.9,"original_price":49.0,"sales":73,"rating":4.7,"address":"软件园路沿街餐饮区","description":"九寸芝士披萨，切成六块便于分食。","status":"active"},{"id":8,"category_id":5,"category_name":"周末聚餐","title":"番茄小火锅双人套餐","shop":"园区小火锅","tags":["到店","双人"],"image":"hotpot.jpg","price":68.0,"original_price":88.0,"sales":94,"rating":4.9,"address":"软件园校区周边餐饮区","description":"番茄锅底配双人菜盘，适合周末同学聚餐。","status":"active"},{"id":9,"category_id":6,"category_name":"周边住宿","title":"校园访客标准间一晚","shop":"软件园商旅客栈","tags":["提前预约","双床"],"image":"hotel.jpg","price":189.0,"original_price":229.0,"sales":27,"rating":4.6,"address":"大连软件园路商圈","description":"双床房一晚，供来校参访或考试的旅客预约。","status":"active"},{"id":10,"category_id":7,"category_name":"鲜果零食","title":"当季鲜切水果盒","shop":"园区鲜果铺","tags":["当日切配","拼盘"],"image":"fruit.jpg","price":12.5,"original_price":16.0,"sales":112,"rating":4.8,"address":"软件园校区生活服务区","description":"苹果、橙子与时令水果拼盒，附独立果叉。","status":"active"},{"id":11,"category_id":1,"category_name":"校园简餐","title":"紫菜寿司便当","shop":"软件园手作便当","tags":["便当","自取"],"image":"sushi.jpg","price":15.0,"original_price":19.0,"sales":65,"rating":4.7,"address":"软件园路沿街餐饮区","description":"八枚紫菜卷配玉子烧，适合午间自取。","status":"active"},{"id":12,"category_id":8,"category_name":"咖啡烘焙","title":"早八热拿铁","shop":"研习咖啡","tags":["热饮","早餐"],"image":"coffee.jpg","price":12.0,"original_price":16.0,"sales":188,"rating":4.9,"address":"软件园校区周边咖啡区","description":"双份浓缩加热牛奶，提供外带杯套。","status":"active"}],"orders":[{"id":9,"total_cents":5690,"status":"paid","created_at":"2026-12-09 03:00:00","items":[{"product_id":7,"title":"芝士披萨双人餐","unit_cents":3990,"qty":1},{"product_id":4,"title":"手打香水柠檬茶","unit_cents":850,"qty":2}],"order_no":"DEMO0009","remark":""},{"id":1,"total_cents":2450,"status":"completed","created_at":"2026-12-01 03:00:00","items":[{"product_id":12,"title":"早八热拿铁","unit_cents":1200,"qty":1},{"product_id":10,"title":"当季鲜切水果盒","unit_cents":1250,"qty":1}],"order_no":"DEMO0001","remark":""}],"comments":[{"id":8,"product_id":11,"user_id":9,"rating":5,"content":"紫菜卷装得整齐，午休拿回宿舍刚好。","created_at":"2026-12-08 09:35:00","nickname":"校园同学"},{"id":7,"product_id":8,"user_id":8,"rating":5,"content":"番茄锅底味道好，两个人的菜量够。","created_at":"2026-12-07 09:35:00","nickname":"校园同学"},{"id":6,"product_id":5,"user_id":7,"rating":5,"content":"三杯有口味标记，社团成员取饮品时很好分。","created_at":"2026-12-06 09:35:00","nickname":"校园同学"},{"id":5,"product_id":6,"user_id":6,"rating":4,"content":"中午排队等了几分钟，青椒肉丝是现炒的。","created_at":"2026-12-05 09:35:00","nickname":"校园同学"},{"id":4,"product_id":2,"user_id":5,"rating":5,"content":"店家看了三分糖备注，茉莉茶香清楚。","created_at":"2026-12-04 09:35:00","nickname":"校园同学"},{"id":3,"product_id":3,"user_id":4,"rating":5,"content":"跑团结束过来取，柠檬水酸甜刚好。","created_at":"2026-12-03 09:35:00","nickname":"校园同学"},{"id":2,"product_id":1,"user_id":3,"rating":5,"content":"两份饭单独打包，和室友分着吃很方便。","created_at":"2026-12-02 09:35:00","nickname":"校园同学"},{"id":1,"product_id":12,"user_id":2,"rating":5,"content":"课前顺路取了拿铁，到教室时还是热的。","created_at":"2026-12-01 09:35:00","nickname":"校园同学"}],"docs":[{"id":1,"name":"campus_canteen_hours.txt","text":"大连东软信息学院（软件园校区）食堂取餐区营业时间为周一至周日 07:00 至 21:30。早餐 07:00-09:30，午市高峰 11:20-12:40，晚市 16:40-20:30。园区家常饭堂锅包肉配米饭与园区现炒档青椒肉丝双拼饭支持到店扫码或提前下单到架自取。","parts":1,"size":301,"vector_mode":"本地示例"},{"id":2,"name":"campus_delivery_zone.txt","text":"软件园校区美团校园配送覆盖范围包括：软件园校区食堂取餐区、A座与B座教学楼一楼外卖架、学生宿舍区东门及南门指定取餐点、软件园路沿街步行区。骑手通常 20 至 30 分钟送达，早八课前建议选择到店自取免配送费。","parts":1,"size":292,"vector_mode":"本地示例"},{"id":3,"name":"refund_and_aftersales.txt","text":"校园订单退换与售后规则：未出餐前可在个人中心申请随时取消；若遇餐品错送、洒漏、包装破损或超过预计送达时间 25 分钟以上，请在收货 30 分钟内拍照联系校园在线客服，核实后支持极速原路退款或补发同款。","parts":1,"size":284,"vector_mode":"本地示例"},{"id":4,"name":"campus_drinks_guide.txt","text":"软件园校区人气茶饮与咖啡指南：蜜雪冰城（软件园商圈）冰鲜柠檬水仅 4 元，位于软件园路沿街自取点；软件园茶铺茉莉鲜奶茶 9.9 元支持三分糖少冰备注；课后饮品社三杯装果饮 24 元适合社团拼单；研习咖啡早八热拿铁 12 元提供保温杯套。","parts":1,"size":322,"vector_mode":"本地示例"},{"id":5,"name":"group_dining_recommendations.txt","text":"软件园校区聚餐拼单精选：园区小火锅番茄双人套餐 68 元（原价 88 元，评分 4.9），周一至周日免预约到店享用；软件园披萨工坊九寸芝士披萨双人餐 39.9 元切成六块方便宿舍或社团分享。","parts":1,"size":249,"vector_mode":"本地示例"},{"id":6,"name":"coupon_and_vip_rules.txt","text":"美团校园黄金会员与神券说明：注册登录后在购物车页或个人中心页面每日可免费领取一次校园神券（每位账号限领记录保存于数据库）；神券与特价团商品均可在软件园校区入驻商户核销，演示订单不产生真实扣款。","parts":1,"size":288,"vector_mode":"本地示例"},{"id":7,"name":"visitor_hotel_notice.txt","text":"大连软件园路商圈周边住宿须知：软件园商旅客栈校园访客标准间一晚 189 元（原价 229 元，双床房），适合家长探访、竞赛或考试考生入住。下单后请按页面备注时间到店核销并提前确认房型，当日 14:00 后办理入住。","parts":1,"size":287,"vector_mode":"本地示例"},{"id":8,"name":"food_safety_standards.txt","text":"校园商户食品安全与包装规范：所有入驻软件园校区的餐饮商户均执行当日鲜切、热锅现炒与食安封签制度。鲜切水果盒采用独立密封盒与果叉，热饮配备防洒杯盖与加厚杯套，如有异物或变质可立即全额赔付。","parts":1,"size":279,"vector_mode":"本地示例"}]};
const hlc908_demoKey = 'hlc908_pages_store_v1';
const hlc908_demoUser = { id: 2, role: 'student', nickname: '校园体验生', username: 'campus_demo', coupon_claimed: 0 };
const hlc908_sessions = [];
if (!hlc908_getToken() || !hlc908_getUser()) hlc908_setAuth('preview', hlc908_demoUser);

function hlc908_loadDemo() {
  const hlc908_saved = localStorage.getItem(hlc908_demoKey);
  if (hlc908_saved) return JSON.parse(hlc908_saved);
  return { cart: [{ id: 12, product_id: 12, qty: 1, selected: 1 }], orders: [], comments: [] };
}

function hlc908_demoPage(hlc908_rows, hlc908_params) {
  const hlc908_page = Math.max(1, Number(hlc908_params.get('page')) || 1);
  const hlc908_size = Math.max(1, Number(hlc908_params.get('size')) || 10);
  return { page: hlc908_page, size: hlc908_size, total: hlc908_rows.length,
    list: hlc908_rows.slice((hlc908_page - 1) * hlc908_size, hlc908_page * hlc908_size) };
}

function hlc908_demoList(hlc908_params) {
  const hlc908_kw = (hlc908_params.get('kw') || '').toLowerCase().trim();
  const hlc908_cat = Number(hlc908_params.get('category_id'));
  const hlc908_rows = hlc908_seed.products.filter(hlc908_p =>
    (!hlc908_cat || hlc908_cat === hlc908_p.category_id) &&
    [hlc908_p.title, hlc908_p.shop, ...hlc908_p.tags, hlc908_p.category_name, hlc908_p.description]
      .some(hlc908_v => hlc908_v.toLowerCase().includes(hlc908_kw)));
  const hlc908_sort = hlc908_params.get('sort');
  if (hlc908_sort === 'price_asc') hlc908_rows.sort((hlc908_a, hlc908_b) => hlc908_a.price - hlc908_b.price);
  if (hlc908_sort === 'price_desc') hlc908_rows.sort((hlc908_a, hlc908_b) => hlc908_b.price - hlc908_a.price);
  if (['rating','sales'].includes(hlc908_sort)) hlc908_rows.sort((hlc908_a, hlc908_b) => hlc908_b[hlc908_sort] - hlc908_a[hlc908_sort]);
  return hlc908_demoPage(hlc908_rows, hlc908_params);
}

function hlc908_demoProduct(hlc908_id) {
  const hlc908_item = hlc908_seed.products.find(hlc908_p => hlc908_p.id === Number(hlc908_id));
  if (!hlc908_item) throw new Error('未找到这件商品');
  return hlc908_item;
}

function hlc908_demoOrder(hlc908_state, hlc908_body) {
  const hlc908_ids = hlc908_body.cartIds;
  const hlc908_rows = hlc908_ids ? hlc908_state.cart.filter(hlc908_i => hlc908_ids.includes(hlc908_i.id)) : [hlc908_body];
  const hlc908_items = hlc908_rows.map(hlc908_i => {
    const hlc908_p = hlc908_demoProduct(hlc908_i.product_id);
    return { product_id: hlc908_p.id, title: hlc908_p.title, unit_cents: Math.round(hlc908_p.price * 100), qty: hlc908_i.qty };
  });
  const hlc908_total = hlc908_items.reduce((hlc908_sum, hlc908_i) => hlc908_sum + hlc908_i.qty * hlc908_i.unit_cents, 0);
  if (!hlc908_total || hlc908_total !== hlc908_body.expected_total_cents) throw new Error('请刷新页面后重试');
  const hlc908_order = { id: Date.now(), order_no: 'DEMO' + Date.now(), items: hlc908_items, total_cents: hlc908_total,
    status: 'pending', remark: hlc908_body.remark || '', created_at: new Date().toISOString() };
  if (hlc908_ids) hlc908_state.cart = hlc908_state.cart.filter(hlc908_i => !hlc908_ids.includes(hlc908_i.id));
  hlc908_state.orders.unshift(hlc908_order);
  return hlc908_order;
}

async function hlc908_api(hlc908_endpoint, hlc908_options = {}) {
  const { pathname: hlc908_path, searchParams: hlc908_params } = new URL(hlc908_endpoint, location.href);
  const hlc908_body = hlc908_options.body || {};
  const hlc908_method = hlc908_options.method || 'GET';
  if (hlc908_path.startsWith('/ai/')) return hlc908_demoAssistant(hlc908_path, hlc908_method, hlc908_body);
  if (hlc908_path === '/categories') return hlc908_seed.categories;
  if (hlc908_path === '/products' || hlc908_path === '/products/search') return hlc908_demoList(hlc908_params);
  if (hlc908_path === '/user/profile') return hlc908_getUser();
  if (hlc908_path === '/user/coupon') {
    const hlc908_user = { ...hlc908_getUser(), coupon_claimed: 1 };
    hlc908_setAuth('preview', hlc908_user);
    return hlc908_user;
  }
  const hlc908_state = hlc908_loadDemo();
  const hlc908_save = () => localStorage.setItem(hlc908_demoKey, JSON.stringify(hlc908_state));
  if (hlc908_path === '/products/detail') {
    const hlc908_product = hlc908_demoProduct(hlc908_params.get('id'));
    const hlc908_rank = hlc908_p => Number(hlc908_p.category_id === hlc908_product.category_id) * 10 + hlc908_p.rating;
    return { ...hlc908_product,
      comments: hlc908_state.comments.concat(hlc908_seed.comments).filter(hlc908_c => hlc908_c.product_id === hlc908_product.id),
      recommendations: hlc908_seed.products.filter(hlc908_p => hlc908_p.id !== hlc908_product.id)
        .sort((hlc908_a, hlc908_b) => hlc908_rank(hlc908_b) - hlc908_rank(hlc908_a)).slice(0,4) };
  }
  if (/^\/products\/\d+\/comments$/.test(hlc908_path)) {
    const hlc908_comment = { id: Date.now(), user_id: 2, nickname: hlc908_demoUser.nickname,
      product_id: Number(hlc908_path.split('/')[2]), rating: hlc908_body.rating, content: hlc908_body.content, created_at: new Date().toISOString() };
    hlc908_state.comments.unshift(hlc908_comment);
    hlc908_save();
    return hlc908_comment;
  }
  if (hlc908_path === '/orders') {
    if (hlc908_method === 'GET') return hlc908_demoPage(hlc908_state.orders.concat(hlc908_seed.orders), hlc908_params);
    const hlc908_new = hlc908_demoOrder(hlc908_state, hlc908_body);
    hlc908_save();
    return hlc908_new;
  }
  if (hlc908_path === '/cart' || hlc908_path.startsWith('/cart/')) {
    const hlc908_id = Number(hlc908_body.product_id || hlc908_path.split('/')[2]);
    const hlc908_item = hlc908_state.cart.find(hlc908_i => hlc908_i.id === hlc908_id);
    if (hlc908_method === 'POST') {
      hlc908_demoProduct(hlc908_id);
      if (hlc908_item) { hlc908_item.qty += hlc908_body.qty; hlc908_item.selected = 1; }
      else hlc908_state.cart.push({ id: hlc908_id, product_id: hlc908_id, qty: hlc908_body.qty, selected: 1 });
    } else if (hlc908_method === 'DELETE') {
      hlc908_state.cart = hlc908_state.cart.filter(hlc908_i => hlc908_i.id !== hlc908_id);
    } else if (hlc908_path === '/cart/select-all') {
      hlc908_state.cart.forEach(hlc908_i => { hlc908_i.selected = Number(hlc908_body.selected); });
    } else if (hlc908_method === 'PUT' && hlc908_item) {
      if ('qty' in hlc908_body) hlc908_item.qty = hlc908_body.qty;
      if ('selected' in hlc908_body) hlc908_item.selected = Number(hlc908_body.selected);
    }
    if (hlc908_method !== 'GET') hlc908_save();
    return { list: hlc908_state.cart.map(hlc908_i => ({ ...hlc908_demoProduct(hlc908_i.id), ...hlc908_i })) };
  }
  throw new Error('此功能仅在完整版提供');
}

function hlc908_renderBottomNav(hlc908_activeKey) {
  const hlc908_nav = document.querySelector('.hlc908_bottom_nav');
  if (!hlc908_nav) return;

  const hlc908_tabs = [
    { key: 'home', href: './index.html', label: '首页', img: 'hlc908_home.svg' },
    { key: 'video', href: './video.html', label: '视频', img: 'hlc908_video.svg' },
    { key: 'ai', href: './ai.html', label: '小团', img: 'xiaotuan.png' },
    { key: 'cart', href: './cart.html', label: '购物车', img: 'hlc908_cart.svg' },
    { key: 'profile', href: './profile.html', label: '我的', img: 'hlc908_smile.svg' }
  ];

  hlc908_nav.innerHTML = hlc908_tabs.map((hlc908_tab) => {
    const hlc908_isActive = hlc908_tab.key === hlc908_activeKey;
    const hlc908_homeActive = hlc908_isActive && hlc908_tab.key === 'home' && document.querySelector('.hlc908_home_shell');
    const hlc908_wrap = hlc908_homeActive ? 'hlc908_home_indicator' : hlc908_tab.key === 'ai' ? 'hlc908_bottom_ai_wrap' : 'hlc908_bottom_icon_wrap';
    const hlc908_icon = hlc908_homeActive ? 'hlc908_down.svg' : hlc908_tab.img;
    const hlc908_graphic = `<span class="${hlc908_wrap}"><img src="${hlc908_imgSrc(hlc908_icon)}" alt=""></span>`;
    const hlc908_badge = hlc908_tab.key === 'cart' ? '<span class="hlc908_cart_badge" hidden></span>' : '';
    return `<a class="hlc908_bottom_link${hlc908_isActive ? ' hlc908_bottom_active' : ''}" href="${hlc908_tab.href}"${hlc908_isActive ? ' aria-current="page"' : ''}>${hlc908_graphic}${hlc908_badge}<span>${hlc908_homeActive ? '推荐' : hlc908_tab.label}</span></a>`;
  }).join('');
  if (hlc908_activeKey !== 'cart') hlc908_refreshCartBadge();
}

// 未接入第三方交易的服务仅保存本机备忘，不收集证件或支付信息。
function hlc908_openNotebook(hlc908_key, hlc908_title, hlc908_hint, hlc908_dated = false) {
  const hlc908_storage = `hlc908_pages_notes_${hlc908_getUser()?.id || 'guest'}_${hlc908_key}`;
  const hlc908_notes = hlc908_getStorageList(hlc908_storage);
  hlc908_openModal(hlc908_title, `<form class="hlc908_note_form">
      <p>仅保存在本机，不会发起预约、交易或申请。请勿填写个人敏感信息。</p>
      <input class="hlc908_input_field" maxlength="65" required name="memo" aria-label="备忘内容" placeholder="${hlc908_escapeHtml(hlc908_hint)}">
      ${hlc908_dated ? '<input class="hlc908_input_field" type="datetime-local" name="when" aria-label="计划时间" required>' : ''}
      <button class="hlc908_primary_btn" type="submit">保存备忘</button>
    </form><ul class="hlc908_note_list" aria-live="polite"></ul>`);
  const hlc908_form = document.querySelector('.hlc908_note_form');
  const hlc908_list = document.querySelector('.hlc908_note_list');
  function hlc908_drawNotes() {
    hlc908_list.innerHTML = hlc908_notes.map((hlc908_note, hlc908_index) =>
      `<li><span>${hlc908_escapeHtml(hlc908_note)}</span><button type="button" data-note="${hlc908_index}">删除</button></li>`).join('');
  }
  hlc908_drawNotes();
  hlc908_form.addEventListener('submit', (hlc908_event) => {
    hlc908_event.preventDefault();
    const hlc908_data = new FormData(hlc908_form);
    const hlc908_memo = hlc908_data.get('memo').trim();
    if (!hlc908_memo) return hlc908_toast('请填写备忘内容');
    const hlc908_when = hlc908_data.get('when');
    hlc908_notes.unshift((hlc908_when ? hlc908_when.replace('T', ' ') + '　' : '') + hlc908_memo);
    hlc908_saveStorageList(hlc908_storage, hlc908_notes);
    hlc908_form.reset();
    hlc908_drawNotes();
  });
  hlc908_list.addEventListener('click', (hlc908_event) => {
    const hlc908_button = hlc908_event.target.closest('[data-note]');
    if (!hlc908_button) return;
    hlc908_notes.splice(Number(hlc908_button.dataset.note), 1);
    hlc908_saveStorageList(hlc908_storage, hlc908_notes);
    hlc908_drawNotes();
  });
}

function hlc908_showCartCount(hlc908_items) {
  const hlc908_badge = document.querySelector('.hlc908_cart_badge');
  if (!hlc908_badge) return;
  const hlc908_count = hlc908_items.reduce((hlc908_sum, hlc908_item) => hlc908_sum + hlc908_item.qty, 0);
  hlc908_badge.hidden = !hlc908_count;
  hlc908_badge.textContent = hlc908_count > 99 ? '99+' : String(hlc908_count);
}

async function hlc908_refreshCartBadge() {
  if (!hlc908_getToken()) return hlc908_showCartCount([]);
  try {
    const hlc908_cart = await hlc908_api('/cart', { redirectOn401: false });
    hlc908_showCartCount(hlc908_cart.list);
  } catch {
    hlc908_showCartCount([]);
  }
}

function hlc908_productGridHtml(hlc908_products, hlc908_showCategory = false) {
  return hlc908_products.map((hlc908_p) => `
    <article class="hlc908_prod_card">
      <a class="hlc908_prod_link" href="./detail.html?id=${hlc908_p.id}">
        <img class="hlc908_prod_cover" loading="lazy" src="${hlc908_imgSrc(hlc908_p.image)}" alt="">
        ${hlc908_showCategory ? `<span class="hlc908_product_ribbon">${hlc908_escapeHtml(hlc908_p.category_name)}</span>` : ''}
        <div class="hlc908_prod_body">
          <h3 class="hlc908_prod_title">${hlc908_escapeHtml(hlc908_p.title)}</h3>
          <div class="hlc908_prod_shop">${hlc908_escapeHtml(hlc908_p.shop)}</div>
          <div class="hlc908_prod_stats">
            <strong>★ ${Number(hlc908_p.rating).toFixed(1)}</strong>
            <span>已售 ${hlc908_p.sales}</span>
          </div>
        </div>
      </a>
      <div class="hlc908_prod_price_row">
        <div class="hlc908_price_group">
          <strong class="hlc908_price_now"><small>¥</small>${hlc908_formatYuan(hlc908_p.price)}</strong>
          ${hlc908_p.original_price > hlc908_p.price ? `<del class="hlc908_price_old">¥${hlc908_formatYuan(hlc908_p.original_price)}</del>` : ''}
        </div>
        <button type="button" class="hlc908_quick_add_btn" data-add-id="${hlc908_p.id}" aria-label="加购${hlc908_escapeHtml(hlc908_p.title)}">+</button>
      </div>
    </article>
  `).join('');
}

function hlc908_productListHtml(hlc908_list) {
  return hlc908_list.map((hlc908_p) => `
    <article class="hlc908_list_card">
      <a href="./detail.html?id=${hlc908_p.id}">
        <img class="hlc908_list_thumb" src="${hlc908_imgSrc(hlc908_p.image)}" alt="${hlc908_escapeHtml(hlc908_p.title)}">
      </a>
      <div class="hlc908_list_info">
        <a class="hlc908_list_title" href="./detail.html?id=${hlc908_p.id}">${hlc908_escapeHtml(hlc908_p.title)}</a>
        <div class="hlc908_prod_stats">
          <strong>★ ${Number(hlc908_p.rating).toFixed(1)}</strong>
          <span>已售 ${hlc908_p.sales}</span>
          <span>${hlc908_escapeHtml(hlc908_p.category_name)}</span>
        </div>
        <div class="hlc908_list_meta">${hlc908_escapeHtml(hlc908_p.shop)} · ${hlc908_escapeHtml(hlc908_p.address)}</div>
        <div class="hlc908_list_footer">
          <div class="hlc908_price_group">
            <strong class="hlc908_price_now"><small>¥</small>${hlc908_formatYuan(hlc908_p.price)}</strong>
            ${hlc908_p.original_price > hlc908_p.price ? `<del class="hlc908_price_old">¥${hlc908_formatYuan(hlc908_p.original_price)}</del>` : ''}
          </div>
          <button type="button" class="hlc908_quick_add_btn" data-add-id="${hlc908_p.id}" aria-label="加购${hlc908_escapeHtml(hlc908_p.title)}">+</button>
        </div>
      </div>
    </article>
  `).join('');
}

function hlc908_bindQuickAdd(hlc908_container, hlc908_onAdd = hlc908_refreshCartBadge) {
  hlc908_container.addEventListener('click', async (hlc908_event) => {
    const hlc908_addBtn = hlc908_event.target.closest('[data-add-id]');
    if (!hlc908_addBtn) return;
    hlc908_addBtn.disabled = true;
    try {
      await hlc908_api('/cart', { method: 'POST', body: { product_id: Number(hlc908_addBtn.dataset.addId), qty: 1 } });
      hlc908_toast('已加入购物车');
      await hlc908_onAdd();
    } catch (hlc908_error) {
      hlc908_toast(hlc908_error.message);
    } finally {
      hlc908_addBtn.disabled = false;
    }
  });
}

window.addEventListener('pageshow', (hlc908_event) => {
  if (hlc908_event.persisted && document.querySelector('.hlc908_cart_badge') && !document.querySelector('.hlc908_cart_main')) {
    hlc908_refreshCartBadge();
  }
});

function hlc908_initScrollHelpers() {
  const hlc908_sticky = document.querySelector('.hlc908_sticky_search');
  const hlc908_backtop = document.querySelector('.hlc908_backtop_btn');

  function hlc908_onScroll() {
    const hlc908_y = window.scrollY || document.documentElement.scrollTop || 0;
    if (hlc908_sticky) {
      hlc908_sticky.classList.toggle('hlc908_sticky_active', hlc908_y > 56);
    }
    if (hlc908_backtop) {
      hlc908_backtop.classList.toggle('hlc908_backtop_show', hlc908_y > 220);
    }
  }

  window.addEventListener('scroll', hlc908_onScroll, { passive: true });
  hlc908_onScroll();

  if (hlc908_backtop) {
    hlc908_backtop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

function hlc908_ensureModal() {
  let hlc908_backdrop = document.querySelector('.hlc908_action_sheet');
  if (!hlc908_backdrop) {
    hlc908_backdrop = document.createElement('dialog');
    hlc908_backdrop.className = 'hlc908_modal_backdrop hlc908_action_sheet';
    hlc908_backdrop.innerHTML = [
      '<div class="hlc908_modal_box">',
      '  <div class="hlc908_modal_head">',
      '    <h3 class="hlc908_modal_title"></h3>',
      '    <button type="button" class="hlc908_modal_close" aria-label="关闭弹窗">×</button>',
      '  </div>',
      '  <div class="hlc908_modal_body"></div>',
      '</div>'
    ].join('');
    document.body.appendChild(hlc908_backdrop);

    hlc908_backdrop.addEventListener('click', (hlc908_ev) => {
      if (hlc908_ev.target === hlc908_backdrop || hlc908_ev.target.closest('.hlc908_modal_close')) {
        hlc908_closeModal();
      }
    });
  }
  return hlc908_backdrop;
}

function hlc908_openModal(hlc908_title, hlc908_bodyHtml) {
  const hlc908_backdrop = hlc908_ensureModal();
  const hlc908_titleEl = hlc908_backdrop.querySelector('.hlc908_modal_title');
  const hlc908_bodyEl = hlc908_backdrop.querySelector('.hlc908_modal_body');
  if (hlc908_titleEl) hlc908_titleEl.textContent = hlc908_title;
  if (hlc908_bodyEl) hlc908_bodyEl.innerHTML = hlc908_bodyHtml;
  hlc908_backdrop.setAttribute('aria-label', hlc908_title);
  if (!hlc908_backdrop.open) hlc908_backdrop.showModal();
}

function hlc908_closeModal() {
  const hlc908_backdrop = document.querySelector('.hlc908_action_sheet');
  if (hlc908_backdrop) {
    hlc908_backdrop.close();
  }
}

function hlc908_orderTotals(hlc908_items) {
  let hlc908_cents = 0;
  let hlc908_original = 0;
  let hlc908_quantity = 0;
  for (const hlc908_item of hlc908_items) {
    hlc908_cents += Math.round(hlc908_item.price * 100) * hlc908_item.qty;
    hlc908_original += Math.round((hlc908_item.original_price ?? hlc908_item.price) * 100) * hlc908_item.qty;
    hlc908_quantity += hlc908_item.qty;
  }
  return { cents: hlc908_cents, saved: hlc908_original - hlc908_cents, qty: hlc908_quantity };
}

function hlc908_confirmOrder(hlc908_items, hlc908_payload, hlc908_afterOrder) {
  const hlc908_sum = hlc908_orderTotals(hlc908_items);
  const hlc908_direct = hlc908_payload.product_id !== undefined;
  const hlc908_lines = hlc908_items.map((hlc908_item) => `
    <div class="hlc908_confirm_row">
      <img src="${hlc908_imgSrc(hlc908_item.image)}" alt="">
      <div><strong>${hlc908_escapeHtml(hlc908_item.title)}</strong>
        <small>${hlc908_escapeHtml(hlc908_item.shop)}</small><small>${hlc908_escapeHtml(hlc908_item.address)}</small>
      </div>
      <div><strong>¥${hlc908_formatCents(Math.round(hlc908_item.price * 100) * hlc908_item.qty)}</strong><small>× ${hlc908_item.qty}</small></div>
    </div>`).join('');
  hlc908_openModal('模拟结算 · 不会产生真实订单', `
    <form class="hlc908_order_sheet ${hlc908_direct ? 'hlc908_quick_order_form' : 'hlc908_cart_checkout_form'}">
      <div class="hlc908_confirm_items">${hlc908_lines}</div>
      <label>订单备注<input class="hlc908_input_field" name="remark" maxlength="80" placeholder="口味、取餐时间等（选填）"></label>
      <div class="hlc908_confirm_summary">
        <span>共 ${hlc908_sum.qty} 件${hlc908_sum.saved > 0 ? ` · 已省 ¥${hlc908_formatCents(hlc908_sum.saved)}` : ''}</span>
        <span>应付 <strong>¥${hlc908_formatCents(hlc908_sum.cents)}</strong></span>
      </div>
      <p role="alert" class="hlc908_order_error" hidden></p>
      <button type="submit" class="hlc908_primary_btn">模拟提交</button>
    </form>`);
  const hlc908_form = document.querySelector('.hlc908_order_sheet');
  hlc908_form.addEventListener('submit', async (hlc908_event) => {
    hlc908_event.preventDefault();
    const hlc908_btn = hlc908_form.querySelector('[type="submit"]');
    if (hlc908_btn.disabled) return;
    const hlc908_alert = hlc908_form.querySelector('.hlc908_order_error');
    hlc908_alert.hidden = true;
    hlc908_btn.disabled = true;
    try {
      const hlc908_order = await hlc908_api('/orders', {
        method: 'POST',
        body: { ...hlc908_payload, expected_total_cents: hlc908_sum.cents, remark: hlc908_form.elements.remark.value.trim() }
      });
      hlc908_openModal('演示订单已保存', `<div class="hlc908_order_sheet">
        <div class="hlc908_confirm_summary">模拟金额 <strong>¥${hlc908_formatCents(hlc908_order.total_cents)}</strong></div>
        <small>订单号　${hlc908_escapeHtml(hlc908_order.order_no)}</small>
        <a class="hlc908_primary_btn" href="./profile.html#orders">查看我的订单</a>
        <a class="hlc908_secondary_btn" href="./index.html">继续逛逛</a>
      </div>`);
      if (hlc908_afterOrder) await hlc908_afterOrder();
    } catch (hlc908_error) {
      if ([400, 404, 409].includes(hlc908_error.hlc908_status)) {
        hlc908_openModal('请重新确认订单', `<div class="hlc908_order_sheet">
          <p role="alert" class="hlc908_order_error">${hlc908_escapeHtml(hlc908_error.message)}</p>
          <button type="button" class="hlc908_primary_btn hlc908_reload_order">刷新当前页面</button>
        </div>`);
        document.querySelector('.hlc908_reload_order').addEventListener('click', () => location.reload());
        return;
      }
      hlc908_btn.disabled = false;
      hlc908_alert.textContent = hlc908_error.message;
      hlc908_alert.hidden = false;
    }
  });
}

function hlc908_renderEmptyState(hlc908_message, hlc908_actionText = '查看全部商品', hlc908_actionHref = './list.html') {
  return `<div class="hlc908_empty_box"><p>${hlc908_escapeHtml(hlc908_message)}</p><a class="hlc908_primary_btn" href="${hlc908_escapeHtml(hlc908_actionHref)}">${hlc908_escapeHtml(hlc908_actionText)}</a></div>`;
}
