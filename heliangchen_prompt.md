# 提示词记录（何良辰 · 24001010908）

> 按项目规范采用追加写入（Append-Only），记录每次向 AI 发出的开发指令、使用的大模型及产出情况。

---

## 记录 #1：创建项目规范文件 AGENTS.md

- **时间**：2026-12-10 14:35
- **大模型**：Gemini
- **提示词全文**：
  ```text
  在当前项目根目录创建 AGENTS.md，写入以下规则。
  - 前端：frontend/ 目录，原生 HTML、CSS、JavaScript，禁止第三方库、框架、CDN 链接；frontend/ 下建 css/、js/、fonts/、images/ 子目录；共享样式使用 frontend/css/heliangchen.css。
  - 后端：backend/ 目录，Node.js + Express，RESTful+MVC 风格，所有接口以 /api/ 为前缀，端口固定为 8908（学号 24001010908 后三位），使用 express.static 托管 frontend/，通过 cors 开放跨域，依赖使用国内镜像源。
  - 数据库（路径 A）：SQLite（sql.js 驱动），凭据及密钥写入 backend/.env 并加入 .gitignore，后续建表每表不少于 8 条真实业务测试数据。
  - 命名与注释：CSS 类名、JS 变量名、JS 函数名、数据库表名一律以 he_ 开头；全英文文件名；每个代码文件头部包含姓名、学号、时间、大模型注释块。
  - 记录文件（追加写入）：heliangchen_prompt.md、backend/he_interface.md、backend/he_database.md；统一 JSON 响应格式 { code, msg, data }。
  ```
- **产出与人工核对**：生成 `AGENTS.md` 并核对学号 `24001010908`、端口 `8908`、前缀 `he_` 及 `.gitignore` 规则，确保无任何真实密码或密钥写入文档。

---

## 记录 #2：初始化项目骨架、后端基础服务、首页门户与启动脚本

- **时间**：2026-12-10 14:40
- **大模型**：Gemini
- **提示词全文**：
  ```text
  请初始化本项目（对应课堂全栈初始化第 2、3 步）：
  1、git init + .gitignore（排除 node_modules、.env、本地 sqlite 数据文件）+ 规范提交；
  2、按 AGENTS.md 规则创建前后端目录骨架（frontend/ 与 backend/ MVC 分层）、迁移本地英文静态素材、配置 npm 国内镜像并安装 express、cors、dotenv、sql.js；
  3、实现 GET /api/health 健康检查接口验证 Express 与 SQLite 运行状态；
  4、创建前端首页 frontend/index.html 与 frontend/css/heliangchen.css、frontend/js/he_index.js，展示姓名（何良辰）、学号（24001010908）、项目名称、项目类别、现有入口导航及响应式 Canvas 背景动画，并在控制台输出接口调试日志；
  5、创建 README.md、backend/he_interface.md、backend/he_database.md 与根目录一键启动脚本 start.bat（chcp 65001、切换至 backend 目录、执行 npm start 并附 pause）。
  ```
- **产出与人工核对**：完成目录搭建、64 个本地静态素材分类迁入、后端 MVC 骨架与 `GET /api/health` 验证、Canvas 动画首页与 `start.bat` 编写，确认全项目无汉字文件名且未提交 `.env` 与 `node_modules/`。

---

## 记录 #3：数据库建表、持久化与校园种子数据初始化

- **时间**：2026-12-10 15:16（北京时间）
- **大模型**：GPT-6
- **提示词全文**：

```text
请先完整阅读项目根目录的 AGENTS.md 和当前 backend/ 代码，严格遵守全部命名（he_ 前缀、全英文文件名）、文件头注释（大模型写你当前使用的模型名）和追加记录规则。

本步骤完成数据库建表与种子数据初始化：
1. 在 backend/config/he_db.js 中完善 sql.js 持久化封装，数据库文件读写路径从 backend/.env 的 DB_PATH（默认 ./data/he_meituan.sqlite）读取，提供查询、执行与自动落盘保存工具函数。
2. 设计并自动初始化以下 6 张 SQLite 数据表（表名一律 he_ 开头，含主键与关联外键）：
   - he_categories（分类表：id, name, icon, badge, sort_order, created_at）
   - he_products（商品表：id, category_id, title, shop, tags, image, price, original_price, sales, rating, address, description, status, created_at）
   - he_users（用户表：id, username, password_hash, salt, nickname, phone, email, role, coupon_claimed, created_at）
   - he_cart（购物车表：id, user_id, product_id, qty, selected, created_at）
   - he_orders（订单表：id, order_no, user_id, items_json, total_cents, status, remark, created_at）
   - he_comments（评价表：id, product_id, user_id, rating, content, created_at）
3. 为每张表写入至少 8 条真实的大连东软信息学院（软件园校区）美团校园生活业务测试数据（商品图片使用 frontend/images/ 下已有的真实本地文件名，如 pork.jpg、tea.jpg、mixuetea.jpg、lemon.jpg、triodrink.jpg、stirfry.jpg、pizza.jpg、hotpot.jpg、hotel.jpg、fruit.jpg、sushi.jpg、coffee.jpg）；he_users 中需包含至少 1 个管理员账号（role='admin'）和多个普通学生账号（密码使用 Node 内置 crypto.scrypt 加盐哈希，绝不明文存储）。
4. 将完整建表 DDL 与全部测试数据 INSERT SQL 按执行顺序追加写入 backend/he_database.md，同时导出独立重建脚本 backend/data/he_schema.sql（确保仅凭该 SQL 文件即可在新环境完整重建数据库）。
5. 将本次提示词追加写入根目录 heliangchen_prompt.md。
6. 编写并运行验证脚本确认 6 张表记录数均 ≥ 8 且服务启动无报错，最后用 Conventional Commits 提交（如 feat(db): add SQLite schema, persistence and seed data）并推送到 origin main（切勿提交 .env 和 *.sqlite）。
```

- **产出与验收说明**：完成 sql.js 持久化、首次启动初始化、独立 SQL 重建及验证脚本。分类 8、商品 12、用户 9（1 管理员与 8 学生）、购物车 8、订单 10、评价 8。逐表比对独立 SQL 重建结果与服务数据，校验图片、订单金额、外键、自动落盘和重启。默认端口 8908 已有监听，验证时使用 18908，首次启动及重启的健康检查均返回 HTTP 200。

---

## 记录 #4：登录注册、一次性验证码与权限中间件

- **时间**：2026-12-10 15:29（北京时间）
- **大模型**：GPT-6
- **提示词全文**：

```text
请先阅读 AGENTS.md、backend/config/he_db.js、backend/data/he_schema.sql 与 backend/app.js，严格遵守 he_ 命名、文件头署名注释（大模型写你当前使用的模型名）、统一响应格式 { code, msg, data } 和追加记录规则。

本步骤完成登录注册、验证码与 401 鉴权中间件：
1. 密码加密与演示账号对齐：
   - 沿用 he_schema.sql 中的约定：salt 为 16 字节随机十六进制字符串（长度 32），使用 Node 内置 crypto.scrypt 将密码与存储的 salt 字符串直接计算 64 字节十六进制哈希（长度 128），比对时使用 crypto.timingSafeEqual；
   - 确认并统一 he_users 种子账号中至少 1 个管理员账号（he_admin）和 1 个普通学生账号（he_student01）的已知测试密码（如原哈希无对应明文记录，请用固定演示密码重新生成 scrypt 哈希，同步更新 backend/data/he_schema.sql，并在 backend/he_database.md 追加对应 UPDATE SQL，同时把答辩演示账号与密码写入 README.md）。
2. 新增图形验证码接口 GET /api/user/captcha：
   - 后端生成 4 位易读验证码文本与唯一 captchaId（内存中保存，5 分钟过期，校验一次即失效）；
   - 返回 { captchaId, codeText, expiresIn }（便于前端用 Canvas 绘制带干扰线和扭曲字符的图形验证码），同时服务端保存真实验证码并在登录、注册时强制校验。
3. 新增注册接口 POST /api/user/register：
   - 校验字段：username（3-20 位字母数字下划线且唯一）、password（≥6 位）、nickname、phone（如传需符合 11 位手机号正则）、email（如传需符合邮箱正则）、captchaId 与 captchaCode；
   - 校验通过后按上述 scrypt 规则加密存储到 he_users（role 默认 'student'），通过 he_query / he_execute 落盘，返回脱敏用户信息（严禁返回 password_hash 与 salt）。
4. 新增登录接口 POST /api/user/login：
   - 校验 username、password、captchaId 与 captchaCode；
   - 校验通过后使用 backend/.env 中的 JWT_SECRET 签发带过期时间（如 24 小时）的 HMAC-SHA256 Token，返回 { token, user }（user 脱敏）。
5. 新增鉴权中间件 backend/middlewares/he_authMiddleware.js：
   - he_requireAuth：校验请求头 Authorization: Bearer <token>，无效或过期统一返回 HTTP 401 及 { code: 401, msg: "未登录或登录已过期", data: null }；校验通过后挂载 req.he_user；
   - he_requireAdmin：在 he_requireAuth 基础上校验 role === 'admin'，非管理员返回 HTTP 403 及 { code: 403, msg: "需要管理员权限", data: null }。
6. 新增受保护接口：
   - GET /api/user/profile（需 he_requireAuth）：返回当前登录用户的最新脱敏资料；
   - POST /api/user/coupon（需 he_requireAuth）：将当前用户 coupon_claimed 更新为 1 并持久化，返回最新状态。
7. 将本次新增接口完整追加写入 backend/he_interface.md；将本次提示词完整追加写入根目录 heliangchen_prompt.md。
8. 编写验证脚本（使用临时数据库和临时端口）自动实测：获取验证码 → 注册新用户 → 重复用户名拦截 → 验证码错误拦截 → 登录拿 Token → 无 Token 访问 /api/user/profile 返回 401 → 带 Token 访问 /api/user/profile 与 /api/user/coupon 返回 200 → 演示账号 he_admin / he_student01 登录成功。验证全部通过后按 Conventional Commits 提交（如 feat(auth): add captcha, scrypt auth and token middleware）并推送到 origin main（严禁提交 .env 和 *.sqlite）。
```

- **产出与验收说明**：新增 5 个用户接口、401/403 中间件、HS256 Token 及演示账号版本 2 迁移。临时库与系统分配端口的 HTTP 验证通过，覆盖验证码单次校验与超时、字段校验、重复账号、登录、Token 过期、资料脱敏、角色鉴权、重复领券、落盘及两个演示账号登录。旧版数据库迁移、历史 SQL 重建与原数据库回归脚本均通过。
