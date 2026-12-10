# AGENTS.md — 项目开发规范与约束

> 本文件为《高级网页设计I》三级项目工程规范，所有 AI 辅助开发与代码生成必须严格遵守以下规则。

## 1. 项目基本信息
- **项目名称**：美团手机端校园生活服务网站（大连东软信息学院 · 软件园校区）
- **项目类别**：模仿（结合校园生活服务、后台管理与大模型推荐扩展）
- **作者姓名**：何良辰
- **学号**：24001010908
- **班级**：24009
- **服务端口**：`8908`（`8` + 学号末三位 `908`）

## 2. 项目结构与技术栈
- **前端**：`frontend/` 目录
  - 原生 HTML5、CSS3、JavaScript（ES6+），**禁止**使用 Vue、React、jQuery、Bootstrap、任何 UI 组件库或第三方框架，**禁止**引入一切 CDN 在线链接。
  - 目录结构：`frontend/` 下划分 `css/`、`js/`、`fonts/`、`images/`、`media/` 子目录。
    - `css/`：共享全局样式文件固定命名为 `frontend/css/heliangchen.css`（原则上**禁止使用 CSS ID 选择器**）。
    - `fonts/`：存放本地字体图标文件（如 `lucide-nav.woff2` 及许可）。
    - `images/`：存放全部本地图片与 SVG 图标。
    - `media/`：存放本地音视频资源。
  - 允许本地下载引入的第三方可视化库仅限本课程允许列表（如本地 `echarts.min.js`）。
  - 禁止使用带文字的截图充当页面图片，所有界面文字由 HTML 与 CSS 渲染。
- **后端**：`backend/` 目录
  - **Node.js (v24+) + Express**，采用 RESTful + MVC 分层架构（`config/`、`controllers/`、`routes/`、`middlewares/`、`utils/`、`data/`）。
  - 所有接口统一以 `/api/` 为前缀，服务端口固定为 `8908`。
  - 使用 `express.static` 托管 `frontend/` 静态资源目录。
  - 后端通过 `cors` 中间件开放跨域访问（本配置仅用于课程作业调试）。
  - 依赖管理：预先将 npm 源切换为国内镜像：
    `npm config set registry https://registry.npmmirror.com`
  - 依赖安装命令：`npm i 包名`
- **数据库（路径 A）**：
  - 采用 **SQLite**（使用纯 JS/WASM 驱动 `sql.js`，无需本机编译工具，持久化文件位于 `backend/data/he_meituan.sqlite`）。
  - 数据库及应用敏感配置统一写入 `backend/.env`（环境变量名：`PORT`、`DB_TYPE`、`DB_PATH`、`JWT_SECRET`、`LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL`），真实凭据与密钥**严禁**出现在源码或 `AGENTS.md` 中；`.env` 必须加入 `.gitignore`。
  - 后续阶段建立每张业务数据库表后，必须插入至少 **8 条**有真实业务意义的测试数据。

## 3. 命名与注释规范
- **全英文文件名**：项目内所有目录与文件名**一律使用纯英文 ASCII 字符**，禁止出现中文目录名或中文文件名。
- **统一前缀**：所有 CSS 类名、JS 变量名、JS 函数名、数据库表名（及相关业务字段、后端模块文件名 `he_*.js`）一律以 `he_` 开头。
- **文件头注释**：每个 HTML、CSS、JS 文件头部必须包含署名注释块：
  - HTML：`<!-- 姓名：何良辰 | 学号：24001010908 | 时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称} -->`
  - CSS / JS：
    ```text
    /**
     * 姓名：何良辰 | 学号：24001010908 | 时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}
     */
    ```

## 4. 过程记录文件（一律追加写入，禁止覆盖已有内容）
1. **`heliangchen_prompt.md`（项目根目录）**：
   - 每次向 AI 发出开发指令后，追加记录：`时间 | 提示词全文 | 大模型名称 | 产出与验收说明`。
2. **`backend/he_interface.md`**：
   - 每次创建或修改接口后，追加记录：`接口路径 | HTTP 方法 | 请求参数（含示例）| 响应格式（含 JSON 示例）| 修改时间`。
3. **`backend/he_database.md`**：
   - 每次建表、改表或插入数据后，按执行顺序追加对应 SQL 语句（含建表 DDL 与测试数据 INSERT），要求仅凭此文件即可在新机器上完整重建数据库。

## 5. 接口与前端交互约定
- **统一 JSON 响应格式**：
  ```json
  { "code": 0, "msg": "提示信息", "data": {} }
  ```
  `code = 0` 表示成功，非 `0` 表示失败（如 `401` 表示未登录或鉴权失败，`404` 表示资源不存在）。
- **控制台可观测性**：前端通过 `fetch` 拿到的服务端返回数据与错误信息，必须在浏览器控制台输出（`console.log` / `console.error`）。
- **首页聚合入口**：每新建一个非 `detail` 的前台 HTML 页面后，必须在 `frontend/index.html` 中追加对应的真实超链接入口（`<a>` 标签，禁止伪 `#` 占位链接）。

## 6. Git 版本控制约定
- 分阶段推进并按功能粒度提交，提交信息遵循 Conventional Commits（`chore:`、`feat:`、`fix:`、`docs:`、`style:`）。
- 严禁将 `node_modules/`、`.env`、本地生成的 `.sqlite` 数据库文件及临时日志推入远程仓库。
