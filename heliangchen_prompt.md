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
