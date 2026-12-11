# 数据库建表与测试数据记录（何良辰 · 24001010908）

> 按项目规范采用追加写入（Append-Only），禁止覆盖已有历史语句。
> - **数据库路径**：路径 A —— SQLite（`sql.js` 驱动，持久化文件 `backend/data/he_meituan.sqlite`）。
> - **命名规范**：所有业务表名一律以 `he_` 开头。
> - **阶段说明**：阶段 1（项目初始化）通过 `sql.js` 验证引擎可用与版本查询（`SELECT sqlite_version()`）；阶段 2 将按执行顺序在此追加全部业务表 `CREATE TABLE` 与 `INSERT INTO` 测试数据 SQL 语句，确保仅凭本文件即可在新环境完整重建数据库。

---

## [阶段 1 · 2026-12-10] 引擎连通性校验 SQL

```sql
-- 用于 /api/health 接口核对 SQLite 引擎可用性
SELECT sqlite_version() AS he_sqlite_version;
```

---

## [阶段 2 · 2026-12-10] 校园生活业务建表与测试数据

以下完整 SQL 与 `data/he_schema.sql` 相同，在新数据库上执行一次。示例商品、订单和账号为软件园校区场景测试数据。sql.js 服务以单进程写入配置的数据库文件。

```sql
-- 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
-- 在空库执行。金额 price / original_price 单位为元，订单快照及 total_cents 单位为分。
-- 时间统一使用 UTC。tags 为字符串 JSON 数组，items_json 保存下单时的商品与单价。
PRAGMA foreign_keys = ON;
BEGIN TRANSACTION;

CREATE TABLE he_categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE he_products (
  id INTEGER PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES he_categories(id),
  title TEXT NOT NULL,
  shop TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]' CHECK (json_type(tags) = 'array'),
  image TEXT NOT NULL,
  price REAL NOT NULL CHECK (price >= 0),
  original_price REAL NOT NULL CHECK (original_price >= price),
  sales INTEGER NOT NULL DEFAULT 0 CHECK (sales >= 0),
  rating REAL NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  address TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- password_hash 为 Node crypto.scrypt 的 64 字节结果（hex）；salt 为独立的 16 字节
-- 随机值（hex）。计算时直接使用存储的 salt 字符串作为 scrypt 的 salt 参数。
CREATE TABLE he_users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL CHECK (length(password_hash) = 128),
  salt TEXT NOT NULL CHECK (length(salt) = 32),
  nickname TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  coupon_claimed INTEGER NOT NULL DEFAULT 0 CHECK (coupon_claimed IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE he_cart (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES he_users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES he_products(id) ON DELETE CASCADE,
  qty INTEGER NOT NULL CHECK (qty > 0),
  selected INTEGER NOT NULL DEFAULT 1 CHECK (selected IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, product_id)
);

CREATE TABLE he_orders (
  id INTEGER PRIMARY KEY,
  order_no TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES he_users(id),
  items_json TEXT NOT NULL CHECK (json_type(items_json) = 'array' AND json_array_length(items_json) > 0),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'completed', 'cancelled')),
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE he_comments (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES he_products(id),
  user_id INTEGER NOT NULL REFERENCES he_users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content TEXT NOT NULL CHECK (length(trim(content)) > 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO he_categories (id, name, icon, badge, sort_order, created_at) VALUES
  (1, '校园简餐', 'rice.png', '午市', 10, '2026-11-25 00:00:00'),
  (2, '茶饮果饮', 'tea.jpg', '人气', 20, '2026-11-25 00:00:00'),
  (3, '现炒小馆', 'stirfry.jpg', '', 30, '2026-11-25 00:00:00'),
  (4, '西式快餐', 'pizza.jpg', '拼单', 40, '2026-11-25 00:00:00'),
  (5, '周末聚餐', 'hotpot.jpg', '', 50, '2026-11-25 00:00:00'),
  (6, '周边住宿', 'hotelicon.png', '预约', 60, '2026-11-25 00:00:00'),
  (7, '鲜果零食', 'fruit.jpg', '当日', 70, '2026-11-25 00:00:00'),
  (8, '咖啡烘焙', 'coffee.jpg', '早八', 80, '2026-11-25 00:00:00');

INSERT INTO he_products (id, category_id, title, shop, tags, image, price, original_price, sales, rating, address, description, status, created_at) VALUES
  (1, 1, '锅包肉配米饭', '园区家常饭堂', '["午餐","酸甜"]', 'pork.jpg', 16.8, 21, 217, 4.8, '软件园校区食堂取餐区', '一份锅包肉配东北大米饭和当日小菜。', 'active', '2026-11-26 01:00:00'),
  (2, 2, '茉莉鲜奶茶', '软件园茶铺', '["少冰","可选糖度"]', 'tea.jpg', 9.9, 13, 152, 4.7, '软件园路校园步行区', '茉莉茶底加鲜奶，可备注三分糖。', 'active', '2026-11-26 01:00:00'),
  (3, 2, '蜜雪冰城冰鲜柠檬水', '蜜雪冰城（软件园商圈）', '["冰饮","到店自取"]', 'mixuetea.jpg', 4, 5, 308, 4.8, '软件园路沿街自取点', '现捣柠檬搭配冰水，适合课间自取。', 'active', '2026-11-26 01:00:00'),
  (4, 2, '手打香水柠檬茶', '园区柠檬站', '["清爽","现打"]', 'lemon.jpg', 8.5, 11, 129, 4.6, '软件园校区周边饮品区', '香水柠檬配红茶，可选去冰。', 'active', '2026-11-26 01:00:00'),
  (5, 2, '社团活动三杯果饮', '课后饮品社', '["三杯装","社团拼单"]', 'triodrink.jpg', 24, 30, 86, 4.7, '软件园路校园步行区', '三种口味各一杯，提供提袋方便带回活动室。', 'active', '2026-11-26 01:00:00'),
  (6, 3, '青椒肉丝双拼饭', '园区现炒档', '["现炒","配汤"]', 'stirfry.jpg', 18, 22, 143, 4.8, '软件园校区食堂取餐区', '青椒肉丝搭配时蔬和米饭，附一碗例汤。', 'active', '2026-11-26 01:00:00'),
  (7, 4, '芝士披萨双人餐', '软件园披萨工坊', '["双人餐","烤制"]', 'pizza.jpg', 39.9, 49, 73, 4.7, '软件园路沿街餐饮区', '九寸芝士披萨，切成六块便于分食。', 'active', '2026-11-26 01:00:00'),
  (8, 5, '番茄小火锅双人套餐', '园区小火锅', '["到店","双人"]', 'hotpot.jpg', 68, 88, 94, 4.9, '软件园校区周边餐饮区', '番茄锅底配双人菜盘，适合周末同学聚餐。', 'active', '2026-11-26 01:00:00'),
  (9, 6, '校园访客标准间一晚', '软件园商旅客栈', '["提前预约","双床"]', 'hotel.jpg', 189, 229, 27, 4.6, '大连软件园路商圈', '双床房一晚，供来校参访或考试的旅客预约。', 'active', '2026-11-26 01:00:00'),
  (10, 7, '当季鲜切水果盒', '园区鲜果铺', '["当日切配","拼盘"]', 'fruit.jpg', 12.5, 16, 112, 4.8, '软件园校区生活服务区', '苹果、橙子与时令水果拼盒，附独立果叉。', 'active', '2026-11-26 01:00:00'),
  (11, 1, '紫菜寿司便当', '软件园手作便当', '["便当","自取"]', 'sushi.jpg', 15, 19, 65, 4.7, '软件园路沿街餐饮区', '八枚紫菜卷配玉子烧，适合午间自取。', 'active', '2026-11-26 01:00:00'),
  (12, 8, '早八热拿铁', '研习咖啡', '["热饮","早餐"]', 'coffee.jpg', 12, 16, 188, 4.9, '软件园校区周边咖啡区', '双份浓缩加热牛奶，提供外带杯套。', 'active', '2026-11-26 01:00:00');

INSERT INTO he_users (id, username, password_hash, salt, nickname, phone, email, role, coupon_claimed, created_at) VALUES
  (1, 'he_admin', 'a634d871f088915ec75b2f4b6ce51c203ce03f989d9c0cc313bea3148848828ced0bd8f529e3ba02f22ddc4ad21ec54e16ee5f009f449ed9754b6a1aaa984ae6', '1bdf4eab711c2a01fef4c9066aa202b5', '园区值班管理员', NULL, 'he_admin@example.test', 'admin', 0, '2026-11-27 02:10:00'),
  (2, 'he_student01', '2a38d11ce3dffb426b22dbe63aeb318a05a2f5554345e8a16c3d392dcd125cfa23809214ef183182a6acb36f9bd3b129c2df36776be75f57fb7be9d9fd99f81a', 'e209e7712484a79c91304a8409a48845', '早八拿铁', NULL, 'he_student01@example.test', 'student', 1, '2026-11-27 02:10:00'),
  (3, 'he_student02', '8aec5bc19542e75f93b5bd5729e121c7e1951ced4badf9dbb6192d60e8f4c7c9b337517c1fa0f9d5f89681a292f2530b1c630eefae3bb24dd733a4553e8a8b19', 'de9056f47586b879b9114ec58cfc3eca', '图书馆常客', NULL, 'he_student02@example.test', 'student', 0, '2026-11-27 02:10:00'),
  (4, 'he_student03', '2c24aeb7b5a285b5f235848c6ed647137ab0fb63b352500656d1b886fefbb70bfef6d462232a9b571085f80490edd2c10be6a6233e8921fdc40b4877223e4c85', '169d45b5798f52720e09a7050412b68d', '跑团小林', NULL, 'he_student03@example.test', 'student', 1, '2026-11-27 02:10:00'),
  (5, 'he_student04', '58c00b1db95dffa9502d7298bb4982882b0b2f56fc6f9a1f57e9af455158a6ed9310872bdc3fab1351202ffa1a313e2e85178876b2bcd1b83547756c83b8406f', '041cc6cad7beed925f2dc94d99d5996f', '手作社阿宁', NULL, 'he_student04@example.test', 'student', 0, '2026-11-27 02:10:00'),
  (6, 'he_student05', 'a50ba68ab271c128208459d071eae0bd3f856193b307d208a29ee338192537828a69ff45407c4bcdcec68aeeb19070eee035ce3ef417740753788dc456403613', 'e9007151206a0490b5fbe4dc4e8052db', '软件园小周', NULL, 'he_student05@example.test', 'student', 1, '2026-11-27 02:10:00'),
  (7, 'he_student06', 'a80e51771ae648f0dad0487a6f17dca643734eb601821ff90249cd4ccb8504c6f80a3d6590845319fdddbe59b21bda0cab4462458c3b5d571391c4ce5ff268e5', 'ba0ec51e44fb6bc1aed946d4a9f9003e', '社团摄影师', NULL, 'he_student06@example.test', 'student', 0, '2026-11-27 02:10:00'),
  (8, 'he_student07', '2fa5cdf7042c81b759d9dfa3f004f299800098b9dbd45fdc4c3f76c460a613fb16e5431e750a0b16168a72efdf60fb6ad885e869c510d49fca5fc31ef89db37a', '492cce6d21d840216c295717f13ce8d1', '周末探店员', NULL, 'he_student07@example.test', 'student', 1, '2026-11-27 02:10:00'),
  (9, 'he_student08', 'ef0e489c47a430f55cb97bf5a3d2a06cd53786301373ceb230a59adb00b8cb043d9f958bf10df2bdcd56e8baf53cdbcaf53caa689750a268883d5a8397ec8081', '2ad8d18597555119ffdf9d657862822e', '自习室小禾', NULL, 'he_student08@example.test', 'student', 0, '2026-11-27 02:10:00');

INSERT INTO he_cart (id, user_id, product_id, qty, selected, created_at) VALUES
  (1, 2, 12, 1, 1, '2026-12-09 05:30:00'),
  (2, 3, 1, 2, 1, '2026-12-09 05:30:00'),
  (3, 4, 4, 1, 0, '2026-12-09 05:30:00'),
  (4, 5, 10, 2, 1, '2026-12-09 05:30:00'),
  (5, 6, 7, 1, 1, '2026-12-09 05:30:00'),
  (6, 7, 5, 1, 1, '2026-12-09 05:30:00'),
  (7, 8, 9, 1, 0, '2026-12-09 05:30:00'),
  (8, 9, 11, 1, 1, '2026-12-09 05:30:00');

INSERT INTO he_orders (id, order_no, user_id, items_json, total_cents, status, remark, created_at) VALUES
  (1, 'HE202612010001', 2, '[{"product_id":12,"title":"早八热拿铁","unit_cents":1200,"qty":1},{"product_id":10,"title":"当季鲜切水果盒","unit_cents":1250,"qty":1}]', 2450, 'completed', '早课前自取', '2026-12-01 03:00:00'),
  (2, 'HE202612020001', 3, '[{"product_id":1,"title":"锅包肉配米饭","unit_cents":1680,"qty":2}]', 3360, 'completed', '两份分开打包', '2026-12-02 03:00:00'),
  (3, 'HE202612030001', 4, '[{"product_id":3,"title":"蜜雪冰城冰鲜柠檬水","unit_cents":400,"qty":2}]', 800, 'completed', '社团训练后取', '2026-12-03 03:00:00'),
  (4, 'HE202612040001', 5, '[{"product_id":2,"title":"茉莉鲜奶茶","unit_cents":990,"qty":1}]', 990, 'completed', '三分糖少冰', '2026-12-04 03:00:00'),
  (5, 'HE202612050001', 6, '[{"product_id":6,"title":"青椒肉丝双拼饭","unit_cents":1800,"qty":1}]', 1800, 'completed', '米饭单装', '2026-12-05 03:00:00'),
  (6, 'HE202612060001', 7, '[{"product_id":5,"title":"社团活动三杯果饮","unit_cents":2400,"qty":1}]', 2400, 'completed', '活动室拼单', '2026-12-06 03:00:00'),
  (7, 'HE202612070001', 8, '[{"product_id":8,"title":"番茄小火锅双人套餐","unit_cents":6800,"qty":1}]', 6800, 'completed', '周末两人到店', '2026-12-07 03:00:00'),
  (8, 'HE202612080001', 9, '[{"product_id":11,"title":"紫菜寿司便当","unit_cents":1500,"qty":1}]', 1500, 'completed', '午休时取', '2026-12-08 03:00:00'),
  (9, 'HE202612090001', 2, '[{"product_id":7,"title":"芝士披萨双人餐","unit_cents":3990,"qty":1},{"product_id":4,"title":"手打香水柠檬茶","unit_cents":850,"qty":2}]', 5690, 'paid', '披萨请切好', '2026-12-09 03:00:00'),
  (10, 'HE202612100001', 3, '[{"product_id":9,"title":"校园访客标准间一晚","unit_cents":18900,"qty":1}]', 18900, 'pending', '到店前确认房型', '2026-12-10 03:00:00');

INSERT INTO he_comments (id, product_id, user_id, rating, content, created_at) VALUES
  (1, 12, 2, 5, '课前顺路取了拿铁，到教室时还是热的。', '2026-12-01 09:35:00'),
  (2, 1, 3, 5, '两份饭单独打包，和室友分着吃很方便。', '2026-12-02 09:35:00'),
  (3, 3, 4, 5, '跑团结束过来取，柠檬水酸甜刚好。', '2026-12-03 09:35:00'),
  (4, 2, 5, 5, '店家看了三分糖备注，茉莉茶香清楚。', '2026-12-04 09:35:00'),
  (5, 6, 6, 4, '中午排队等了几分钟，青椒肉丝是现炒的。', '2026-12-05 09:35:00'),
  (6, 5, 7, 5, '三杯有口味标记，社团成员取饮品时很好分。', '2026-12-06 09:35:00'),
  (7, 8, 8, 5, '番茄锅底味道好，两个人的菜量够。', '2026-12-07 09:35:00'),
  (8, 11, 9, 5, '紫菜卷装得整齐，午休拿回宿舍刚好。', '2026-12-08 09:35:00');

PRAGMA user_version = 1;
COMMIT;
```

---

## [阶段 2 · 2026-12-10] 演示账号凭据更新（版本 1 → 2）

新库的 `he_schema.sql` 已包含新版种子。已有版本 1 库启动时执行以下事务，只更新两条仍使用原始种子凭据的记录；账号角色、领券状态和其他业务数据均沿用原值。按本文档的历史 SQL 顺序重建时，在版本 1 的 COMMIT 后继续执行此段。

```sql
-- 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
BEGIN TRANSACTION;

UPDATE he_users
SET password_hash = 'b4be63fe89f5c73e3430e9807e22720d0955a746e3e9e5f7e50a9a848a9c5fd88ad854da2be859a8e6a5eb0614ef79334e365d83ddda811cffbb838f2913da56',
    salt = '895635e6d726400511e0a2b778c497cf'
WHERE username = 'he_admin'
  AND password_hash = 'a634d871f088915ec75b2f4b6ce51c203ce03f989d9c0cc313bea3148848828ced0bd8f529e3ba02f22ddc4ad21ec54e16ee5f009f449ed9754b6a1aaa984ae6'
  AND salt = '1bdf4eab711c2a01fef4c9066aa202b5';

UPDATE he_users
SET password_hash = '3befaa978d89180e1c99c3e4ef88942e0766188aa3cd47d086aa3413673c553946870d2ebcb64ed8e6df781ad90d35fec862559697485e1120441f5f5fa6232b',
    salt = '70fe1ecdce5a4bdf7562b4a03ccc84da'
WHERE username = 'he_student01'
  AND password_hash = '2a38d11ce3dffb426b22dbe63aeb318a05a2f5554345e8a16c3d392dcd125cfa23809214ef183182a6acb36f9bd3b129c2df36776be75f57fb7be9d9fd99f81a'
  AND salt = 'e209e7712484a79c91304a8409a48845';

PRAGMA user_version = 2;
COMMIT;
```


---

## [阶段 5 · 2026-12-11] LLM 对话会话、知识库文档与结构化分析表（版本 2 → 3）

新增 `he_ai_sessions`、`he_ai_messages`、`he_ai_documents`、`he_ai_runs` 四张表并写入各至少 8 条校园业务测试数据。按本文档历史顺序执行完版本 2 后继续执行本段，即可升级至版本 3；新空库直接执行 `backend/data/he_schema.sql` 即可一步建至版本 3。

``sql
-- 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-11 | 大模型：Gemini
PRAGMA foreign_keys = ON;
BEGIN TRANSACTION;

CREATE TABLE IF NOT EXISTS he_ai_sessions (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  persona TEXT NOT NULL DEFAULT 'assistant' CHECK (persona IN ('assistant', 'support')),
  summary TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL DEFAULT 'siliconflow',
  model TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS he_ai_messages (
  id INTEGER PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES he_ai_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS he_ai_documents (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  chunks_json TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'parsed',
  vector_mode TEXT NOT NULL DEFAULT 'sparse',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS he_ai_runs (
  id INTEGER PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('rag', 'review')),
  input_text TEXT NOT NULL,
  result_json TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT '',
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO he_ai_sessions (id, title, persona, summary, provider, model, created_at, updated_at) VALUES
  (1, '软件园食堂午餐推荐', 'assistant', '', 'siliconflow', 'deepseek-ai/DeepSeek-V4-Flash', '2026-12-03 04:00:00', '2026-12-03 04:00:00'),
  (2, '早八热咖啡与自习饮品', 'assistant', '', 'siliconflow', 'deepseek-ai/DeepSeek-V4-Flash', '2026-12-04 01:10:00', '2026-12-04 01:10:00'),
  (3, '退换货与配送范围咨询', 'support', '', 'qiniu', 'qiniu/conatus-free', '2026-12-05 06:20:00', '2026-12-05 06:20:00'),
  (4, '社团拼单果饮方案', 'assistant', '', 'siliconflow', 'THUDM/GLM-4-9B-0414', '2026-12-06 08:00:00', '2026-12-06 08:00:00'),
  (5, '校园神券领取规则咨询', 'support', '', 'qiniu', 'qiniu/conatus-free', '2026-12-07 03:30:00', '2026-12-07 03:30:00'),
  (6, '周末双人火锅聚餐建议', 'assistant', '', 'siliconflow', 'deepseek-ai/DeepSeek-V4-Flash', '2026-12-08 10:00:00', '2026-12-08 10:00:00'),
  (7, '食堂营业时间与取餐点', 'support', '', 'siliconflow', 'deepseek-ai/DeepSeek-V4-Flash', '2026-12-09 05:15:00', '2026-12-09 05:15:00'),
  (8, '访客住宿预订指引', 'support', '', 'qiniu', 'qiniu/conatus-free', '2026-12-10 02:45:00', '2026-12-10 02:45:00');

INSERT OR IGNORE INTO he_ai_messages (id, session_id, role, content, prompt_tokens, completion_tokens, total_tokens, created_at) VALUES
  (1, 1, 'user', '在东软软件园校区中午想吃热乎的米饭套餐，有什么推荐？', 0, 0, 0, '2026-12-03 04:00:00'),
  (2, 1, 'assistant', '推荐 **园区家常饭堂** 的「锅包肉配米饭」（¥16.8）和 **园区现炒档** 的「青椒肉丝双拼饭」（¥18），都在软件园校区食堂取餐区，热锅现做且支持课间快速自取。', 85, 76, 161, '2026-12-03 04:00:05'),
  (3, 2, 'user', '早上八点上课前能买到热咖啡吗？', 0, 0, 0, '2026-12-04 01:10:00'),
  (4, 2, 'assistant', '可以尝试 **研习咖啡** 的「早八热拿铁」（¥12，原价 ¥16），位于软件园校区周边咖啡区，双份浓缩配外带杯套，适合课前顺路自取。', 78, 65, 143, '2026-12-04 01:10:04'),
  (5, 3, 'user', '如果奶茶送到宿舍包装撒了怎么申请售后？', 0, 0, 0, '2026-12-05 06:20:00'),
  (6, 3, 'assistant', '请在收餐后 30 分钟内保留餐品照片，在「我的订单」页面提交退款售后申请，或说明订单号与破损情况留言给校园客服，核实后支持全额或部分退款。', 92, 68, 160, '2026-12-05 06:20:04'),
  (7, 4, 'user', '晚上社团开会想点三杯果茶拼单，预算 25 元左右。', 0, 0, 0, '2026-12-06 08:00:00'),
  (8, 4, 'assistant', '推荐 **课后饮品社** 的「社团活动三杯果饮」（¥24），三种口味各一杯还配提袋，正好符合预算，带回活动室很方便。', 81, 58, 139, '2026-12-06 08:00:04'),
  (9, 5, 'user', '校园每日神券在哪里领？', 0, 0, 0, '2026-12-07 03:30:00'),
  (10, 5, 'assistant', '登录后可在「购物车」顶部优惠栏或「个人中心（我的）」黄金会员卡右侧点击「每日领券」，领取后全校精选餐饮与饮品下单可用。', 74, 62, 136, '2026-12-07 03:30:04'),
  (11, 6, 'user', '周末和室友两个人聚餐吃什么比较实惠？', 0, 0, 0, '2026-12-08 10:00:00'),
  (12, 6, 'assistant', '两人聚餐首推 **园区小火锅**「番茄小火锅双人套餐」（¥68，原价 ¥88，评分 4.9）或 **软件园披萨工坊**「芝士披萨双人餐」（¥39.9）。', 88, 64, 152, '2026-12-08 10:00:04'),
  (13, 7, 'user', '食堂取餐区几点关门？', 0, 0, 0, '2026-12-09 05:15:00'),
  (14, 7, 'assistant', '软件园校区食堂取餐区日常营业时间为周一至周日 07:00–21:30，午市高峰 11:20–12:40，建议提前 10 分钟下单避开排队。', 70, 59, 129, '2026-12-09 05:15:04'),
  (15, 8, 'user', '家长周末来学校参观，附近能订房吗？', 0, 0, 0, '2026-12-10 02:45:00'),
  (16, 8, 'assistant', '可以选择 **软件园商旅客栈**「校园访客标准间一晚」（¥189，原价 ¥229），位于大连软件园路商圈，需提前预约，可点击商品详情页下单。', 80, 61, 141, '2026-12-10 02:45:04');

INSERT OR IGNORE INTO he_ai_documents (id, name, chunks_json, size, status, vector_mode, created_at) VALUES
  (1, 'campus_canteen_hours.txt', '[{"text":"大连东软信息学院（软件园校区）食堂取餐区营业时间为周一至周日 07:00 至 21:30。早餐 07:00-09:30，午市高峰 11:20-12:40，晚市 16:40-20:30。园区家常饭堂锅包肉配米饭与园区现炒档青椒肉丝双拼饭支持到店扫码或提前下单到架自取。","vector":{"11":1,"12":1,"16":1,"20":2,"21":1,"30":3,"40":2,"大连":1,"连东":1,"东软":1,"软信":1,"信息":1,"息学":1,"学院":1,"软件":1,"件园":1,"园校":1,"校区":1,"食堂":1,"堂取":1,"取餐":1,"餐区":1,"区营":1,"营业":1,"业时":1,"时间":1,"间为":1,"为周":1,"周一":1,"一至":1,"至周":1,"周日":1,"07":2,"00":2,"至":1,"早餐":1,"09":1,"午市":1,"市高":1,"高峰":1,"晚市":1,"园区":2,"区家":1,"家常":1,"常饭":1,"饭堂":1,"堂锅":1,"锅包":1,"包肉":1,"肉配":1,"配米":1,"米饭":1,"饭与":1,"与园":1,"区现":1,"现炒":1,"炒档":1,"档青":1,"青椒":1,"椒肉":1,"肉丝":1,"丝双":1,"双拼":1,"拼饭":1,"饭支":1,"支持":1,"持到":1,"到店":1,"店扫":1,"扫码":1,"码或":1,"或提":1,"提前":1,"前下":1,"下单":1,"单到":1,"到架":1,"架自":1,"自取":1}}]', 301, 'parsed', 'sparse', '2026-12-10 04:00:00'),
  (2, 'campus_delivery_zone.txt', '[{"text":"软件园校区美团校园配送覆盖范围包括：软件园校区食堂取餐区、A座与B座教学楼一楼外卖架、学生宿舍区东门及南门指定取餐点、软件园路沿街步行区。骑手通常 20 至 30 分钟送达，早八课前建议选择到店自取免配送费。","vector":{"20":1,"30":1,"软件":3,"件园":3,"园校":2,"校区":2,"区美":1,"美团":1,"团校":1,"校园":1,"园配":1,"配送":2,"送覆":1,"覆盖":1,"盖范":1,"范围":1,"围包":1,"包括":1,"区食":1,"食堂":1,"堂取":1,"取餐":2,"餐区":1,"a":1,"座与":1,"b":1,"座教":1,"教学":1,"学楼":1,"楼一":1,"一楼":1,"楼外":1,"外卖":1,"卖架":1,"学生":1,"生宿":1,"宿舍":1,"舍区":1,"区东":1,"东门":1,"门及":1,"及南":1,"南门":1,"门指":1,"指定":1,"定取":1,"餐点":1,"园路":1,"路沿":1,"沿街":1,"街步":1,"步行":1,"行区":1,"骑手":1,"手通":1,"通常":1,"至":1,"分钟":1,"钟送":1,"送达":1,"早八":1,"八课":1,"课前":1,"前建":1,"建议":1,"议选":1,"选择":1,"择到":1,"到店":1,"店自":1,"自取":1,"取免":1,"免配":1,"送费":1}}]', 292, 'parsed', 'sparse', '2026-12-10 04:00:00'),
  (3, 'refund_and_aftersales.txt', '[{"text":"校园订单退换与售后规则：未出餐前可在个人中心申请随时取消；若遇餐品错送、洒漏、包装破损或超过预计送达时间 25 分钟以上，请在收货 30 分钟内拍照联系校园在线客服，核实后支持极速原路退款或补发同款。","vector":{"25":1,"30":1,"校园":2,"园订":1,"订单":1,"单退":1,"退换":1,"换与":1,"与售":1,"售后":1,"后规":1,"规则":1,"未出":1,"出餐":1,"餐前":1,"前可":1,"可在":1,"在个":1,"个人":1,"人中":1,"中心":1,"心申":1,"申请":1,"请随":1,"随时":1,"时取":1,"取消":1,"若遇":1,"遇餐":1,"餐品":1,"品错":1,"错送":1,"洒漏":1,"包装":1,"装破":1,"破损":1,"损或":1,"或超":1,"超过":1,"过预":1,"预计":1,"计送":1,"送达":1,"达时":1,"时间":1,"分钟":2,"钟以":1,"以上":1,"请在":1,"在收":1,"收货":1,"钟内":1,"内拍":1,"拍照":1,"照联":1,"联系":1,"系校":1,"园在":1,"在线":1,"线客":1,"客服":1,"核实":1,"实后":1,"后支":1,"支持":1,"持极":1,"极速":1,"速原":1,"原路":1,"路退":1,"退款":1,"款或":1,"或补":1,"补发":1,"发同":1,"同款":1}}]', 284, 'parsed', 'sparse', '2026-12-10 04:00:00'),
  (4, 'campus_drinks_guide.txt', '[{"text":"软件园校区人气茶饮与咖啡指南：蜜雪冰城（软件园商圈）冰鲜柠檬水仅 4 元，位于软件园路沿街自取点；软件园茶铺茉莉鲜奶茶 9.9 元支持三分糖少冰备注；课后饮品社三杯装果饮 24 元适合社团拼单；研习咖啡早八热拿铁 12 元提供保温杯套。","vector":{"4":1,"9":2,"12":1,"24":1,"软件":4,"件园":4,"园校":1,"校区":1,"区人":1,"人气":1,"气茶":1,"茶饮":1,"饮与":1,"与咖":1,"咖啡":2,"啡指":1,"指南":1,"蜜雪":1,"雪冰":1,"冰城":1,"园商":1,"商圈":1,"冰鲜":1,"鲜柠":1,"柠檬":1,"檬水":1,"水仅":1,"元":1,"位于":1,"于软":1,"园路":1,"路沿":1,"沿街":1,"街自":1,"自取":1,"取点":1,"园茶":1,"茶铺":1,"铺茉":1,"茉莉":1,"莉鲜":1,"鲜奶":1,"奶茶":1,"元支":1,"支持":1,"持三":1,"三分":1,"分糖":1,"糖少":1,"少冰":1,"冰备":1,"备注":1,"课后":1,"后饮":1,"饮品":1,"品社":1,"社三":1,"三杯":1,"杯装":1,"装果":1,"果饮":1,"元适":1,"适合":1,"合社":1,"社团":1,"团拼":1,"拼单":1,"研习":1,"习咖":1,"啡早":1,"早八":1,"八热":1,"热拿":1,"拿铁":1,"元提":1,"提供":1,"供保":1,"保温":1,"温杯":1,"杯套":1}}]', 322, 'parsed', 'sparse', '2026-12-10 04:00:00'),
  (5, 'group_dining_recommendations.txt', '[{"text":"软件园校区聚餐拼单精选：园区小火锅番茄双人套餐 68 元（原价 88 元，评分 4.9），周一至周日免预约到店享用；软件园披萨工坊九寸芝士披萨双人餐 39.9 元切成六块方便宿舍或社团分享。","vector":{"4":1,"9":2,"39":1,"68":1,"88":1,"软件":2,"件园":2,"园校":1,"校区":1,"区聚":1,"聚餐":1,"餐拼":1,"拼单":1,"单精":1,"精选":1,"园区":1,"区小":1,"小火":1,"火锅":1,"锅番":1,"番茄":1,"茄双":1,"双人":2,"人套":1,"套餐":1,"元":2,"原价":1,"评分":1,"周一":1,"一至":1,"至周":1,"周日":1,"日免":1,"免预":1,"预约":1,"约到":1,"到店":1,"店享":1,"享用":1,"园披":1,"披萨":2,"萨工":1,"工坊":1,"坊九":1,"九寸":1,"寸芝":1,"芝士":1,"士披":1,"萨双":1,"人餐":1,"元切":1,"切成":1,"成六":1,"六块":1,"块方":1,"方便":1,"便宿":1,"宿舍":1,"舍或":1,"或社":1,"社团":1,"团分":1,"分享":1}}]', 249, 'parsed', 'sparse', '2026-12-10 04:00:00'),
  (6, 'coupon_and_vip_rules.txt', '[{"text":"美团校园黄金会员与神券说明：注册登录后在购物车页或个人中心页面每日可免费领取一次校园神券（每位账号限领记录保存于数据库）；神券与特价团商品均可在软件园校区入驻商户核销，演示订单不产生真实扣款。","vector":{"美团":1,"团校":1,"校园":2,"园黄":1,"黄金":1,"金会":1,"会员":1,"员与":1,"与神":1,"神券":3,"券说":1,"说明":1,"注册":1,"册登":1,"登录":1,"录后":1,"后在":1,"在购":1,"购物":1,"物车":1,"车页":1,"页或":1,"或个":1,"个人":1,"人中":1,"中心":1,"心页":1,"页面":1,"面每":1,"每日":1,"日可":1,"可免":1,"免费":1,"费领":1,"领取":1,"取一":1,"一次":1,"次校":1,"园神":1,"每位":1,"位账":1,"账号":1,"号限":1,"限领":1,"领记":1,"记录":1,"录保":1,"保存":1,"存于":1,"于数":1,"数据":1,"据库":1,"券与":1,"与特":1,"特价":1,"价团":1,"团商":1,"商品":1,"品均":1,"均可":1,"可在":1,"在软":1,"软件":1,"件园":1,"园校":1,"校区":1,"区入":1,"入驻":1,"驻商":1,"商户":1,"户核":1,"核销":1,"演示":1,"示订":1,"订单":1,"单不":1,"不产":1,"产生":1,"生真":1,"真实":1,"实扣":1,"扣款":1}}]', 288, 'parsed', 'sparse', '2026-12-10 04:00:00'),
  (7, 'visitor_hotel_notice.txt', '[{"text":"大连软件园路商圈周边住宿须知：软件园商旅客栈校园访客标准间一晚 189 元（原价 229 元，双床房），适合家长探访、竞赛或考试考生入住。下单后请按页面备注时间到店核销并提前确认房型，当日 14:00 后办理入住。","vector":{"14":1,"189":1,"229":1,"大连":1,"连软":1,"软件":2,"件园":2,"园路":1,"路商":1,"商圈":1,"圈周":1,"周边":1,"边住":1,"住宿":1,"宿须":1,"须知":1,"园商":1,"商旅":1,"旅客":1,"客栈":1,"栈校":1,"校园":1,"园访":1,"访客":1,"客标":1,"标准":1,"准间":1,"间一":1,"一晚":1,"元":2,"原价":1,"双床":1,"床房":1,"适合":1,"合家":1,"家长":1,"长探":1,"探访":1,"竞赛":1,"赛或":1,"或考":1,"考试":1,"试考":1,"考生":1,"生入":1,"入住":2,"下单":1,"单后":1,"后请":1,"请按":1,"按页":1,"页面":1,"面备":1,"备注":1,"注时":1,"时间":1,"间到":1,"到店":1,"店核":1,"核销":1,"销并":1,"并提":1,"提前":1,"前确":1,"确认":1,"认房":1,"房型":1,"当日":1,"00":1,"后办":1,"办理":1,"理入":1}}]', 287, 'parsed', 'sparse', '2026-12-10 04:00:00'),
  (8, 'food_safety_standards.txt', '[{"text":"校园商户食品安全与包装规范：所有入驻软件园校区的餐饮商户均执行当日鲜切、热锅现炒与食安封签制度。鲜切水果盒采用独立密封盒与果叉，热饮配备防洒杯盖与加厚杯套，如有异物或变质可立即全额赔付。","vector":{"校园":1,"园商":1,"商户":2,"户食":1,"食品":1,"品安":1,"安全":1,"全与":1,"与包":1,"包装":1,"装规":1,"规范":1,"所有":1,"有入":1,"入驻":1,"驻软":1,"软件":1,"件园":1,"园校":1,"校区":1,"区的":1,"的餐":1,"餐饮":1,"饮商":1,"户均":1,"均执":1,"执行":1,"行当":1,"当日":1,"日鲜":1,"鲜切":2,"热锅":1,"锅现":1,"现炒":1,"炒与":1,"与食":1,"食安":1,"安封":1,"封签":1,"签制":1,"制度":1,"切水":1,"水果":1,"果盒":1,"盒采":1,"采用":1,"用独":1,"独立":1,"立密":1,"密封":1,"封盒":1,"盒与":1,"与果":1,"果叉":1,"热饮":1,"饮配":1,"配备":1,"备防":1,"防洒":1,"洒杯":1,"杯盖":1,"盖与":1,"与加":1,"加厚":1,"厚杯":1,"杯套":1,"如有":1,"有异":1,"异物":1,"物或":1,"或变":1,"变质":1,"质可":1,"可立":1,"立即":1,"即全":1,"全额":1,"额赔":1,"赔付":1}}]', 279, 'parsed', 'sparse', '2026-12-10 04:00:00');

INSERT OR IGNORE INTO he_ai_runs (id, mode, input_text, result_json, model, prompt_tokens, completion_tokens, total_tokens, created_at) VALUES
  (1, 'review', '锅包肉送到宿舍还是脆的，分量很足，就是米饭稍微硬了点。', '{"sentiment":"mixed","confidence":0.84,"aspects":["口味口感","配送效率","包装"],"entities":[{"name":"锅包肉","type":"商品"}],"summary":"评价同时提及亮点与待改进之处（口味口感、配送效率、包装）。","need_review":false}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00'),
  (2, 'review', '蜜雪冰城冰鲜柠檬水超解渴，软件园自取点出餐很快，4块钱太划算了！', '{"sentiment":"positive","confidence":0.91,"aspects":["口味口感","配送效率","性价比"],"entities":[{"name":"柠檬水","type":"商品"},{"name":"蜜雪冰城","type":"店铺"}],"summary":"整体反馈积极正面（口味口感、配送效率、性价比）。","need_review":false}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00'),
  (3, 'review', '青椒肉丝现炒很香，但中午高峰期配送稍微等了二十分钟。', '{"sentiment":"positive","confidence":0.91,"aspects":["口味口感","配送效率"],"entities":[],"summary":"整体反馈积极正面（口味口感、配送效率）。","need_review":false}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00'),
  (4, 'review', '早八热拿铁送到教室还烫手，双份浓缩提神，就是纸杯套有点松。', '{"sentiment":"neutral","confidence":0.58,"aspects":["口味口感","配送效率","包装"],"entities":[{"name":"拿铁","type":"商品"}],"summary":"评价表述较为中性或简略，建议人工复核（口味口感、配送效率、包装）。","need_review":true}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00'),
  (5, 'review', '番茄小火锅双人套餐菜量很足，服务员态度好，周末聚餐首选！', '{"sentiment":"positive","confidence":0.91,"aspects":["口味口感"],"entities":[{"name":"火锅","type":"商品"}],"summary":"整体反馈积极正面（口味口感）。","need_review":false}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00'),
  (6, 'review', '外卖包装漏了一点汤，不过客服处理退款态度挺好的。', '{"sentiment":"mixed","confidence":0.84,"aspects":["口味口感","包装"],"entities":[],"summary":"评价同时提及亮点与待改进之处（口味口感、包装）。","need_review":false}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00'),
  (7, 'review', '一般般吧，说不上好也说不上差。', '{"sentiment":"mixed","confidence":0.84,"aspects":["口味口感"],"entities":[],"summary":"评价同时提及亮点与待改进之处（口味口感）。","need_review":false}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00'),
  (8, 'review', '水果盒很新鲜，苹果和橙子都很甜，还配了独立叉子。', '{"sentiment":"positive","confidence":0.91,"aspects":["口味口感","包装"],"entities":[{"name":"水果盒","type":"商品"}],"summary":"整体反馈积极正面（口味口感、包装）。","need_review":false}', 'local-rule-seed', 45, 38, 83, '2026-12-10 08:00:00');

PRAGMA user_version = 3;
COMMIT;
``
