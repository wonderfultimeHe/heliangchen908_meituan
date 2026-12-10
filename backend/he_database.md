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
