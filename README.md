# 美团手机端校园生活服务网站（三级项目）

- **课程名称**：《高级网页设计 I》三级项目——网站设计与实现
- **姓名**：何良辰
- **学号**：24001010908
- **班级**：24009
- **选题场景**：美团手机端校园生活服务网站（大连东软信息学院 · 软件园校区）
- **项目类别**：模仿（结合校园生活服务、后台管理与大模型推荐扩展）
- **GitHub 仓库**：https://github.com/wonderfultimeHe/heliangchen908_meituan

---

## 一、技术架构

- **前端（`frontend/`）**：原生 HTML5、CSS3（Flexbox / Grid、CSS3 过渡与关键帧动画）、原生 JavaScript（ES6+）、HTML5 Canvas 动画、本地字体图标与 SVG/PNG 本地素材，零框架、零 CDN 外链。
- **后端（`backend/`）**：Node.js v24+ & Express（RESTful + MVC 分层架构），统一 JSON 响应格式 `{ "code": 0, "msg": "ok", "data": ... }`，服务端口固定为 **`8908`**。
- **数据库（路径 A）**：SQLite（`sql.js` 纯 JS/WASM 驱动，跨平台免编译），配置通过 `backend/.env` 管理。

## 二、目录结构

```text
24001010908_heliangchen_meituan-campus/
├── AGENTS.md                 # AI 开发规范与命名约定
├── README.md                 # 项目说明文档
├── heliangchen_prompt.md     # AI 提示词记录（追加模式）
├── start.bat                 # Windows 一键启动后台脚本
├── .gitignore                # Git 忽略清单（排除 node_modules 与 .env）
├── frontend/                 # 前端静态资源根目录（express.static 托管）
│   ├── index.html            # 项目门户首页（含 Canvas 背景动画与页面导航）
│   ├── css/
│   │   └── heliangchen.css   # 全局样式表（he_ 类前缀，无 ID 选择器）
│   ├── js/
│   │   └── he_index.js       # 首页 Canvas 动画与健康检查脚本
│   ├── fonts/                # 本地图标字体（lucide-nav.woff2）
│   ├── images/               # 本地商品图、图标与 SVG
│   └── media/                # 本地演示视频
└── backend/                  # Express 后端服务
    ├── app.js                # 服务入口
    ├── package.json          # 依赖与脚本配置
    ├── .env.example          # 环境变量示例模板
    ├── he_interface.md       # 接口文档（追加模式）
    ├── he_database.md        # 数据库建表与数据文档（追加模式）
    ├── config/               # 环境与数据库连接封装
    ├── controllers/          # 控制器
    ├── routes/               # 路由定义
    ├── middlewares/          # 中间件（后续鉴权拦截用）
    ├── utils/                # 统一响应等工具函数
    └── data/                 # 本地 SQLite 数据目录（不入库）
```

## 三、本地运行步骤

### 1. 环境准备
- 安装 **Node.js 24+**（当前开发环境：`v24.15.0`）。
- 建议配置 npm 国内镜像：
  ```bash
  npm config set registry https://registry.npmmirror.com
  ```

### 2. 配置环境变量与安装依赖
```bash
cd backend
cp .env.example .env
npm install
```

### 3. 启动服务
- **方式一（推荐）**：直接双击项目根目录的 `start.bat`。
- **方式二（命令行）**：
  ```bash
  cd backend
  npm start
  ```

### 4. 访问验证
- 门户首页：`http://localhost:8908/`
- 后端健康检查接口：`http://localhost:8908/api/health`

## 四、分阶段开发规划（配合 Git 分步提交）

1. **阶段 1（已完成）**：项目规范与骨架初始化（`AGENTS.md`、目录迁移、Express + SQLite 健康检查、门户首页、`start.bat`）。
2. **阶段 2**：SQLite 建表（`he_` 前缀表、≥8 条测试数据）、登录注册加密与验证码、核心 RESTful CRUD 与统计接口。
3. **阶段 3**：前台核心页面（美团高保真首页、列表页、URL `?id=` 详情页、购物车、个人中心、视频页）。
4. **阶段 4**：登录注册页、表单正则校验与 Canvas/CSS 动效补齐。
5. **阶段 5**：小团 AI 智能推荐页（后端代理接入大模型 API）。
6. **阶段 6**：后台管理系统与本地 ECharts 数据仪表盘（4 实体 CRUD + 搜索 + 分页 + 401 鉴权拦截）。
7. **阶段 7**：多浏览器兼容性测试、文档收尾与提交物打包。

## 五、答辩演示账号与鉴权验证

| 角色 | 用户名 | 课程演示密码 |
| --- | --- | --- |
| 管理员 | `he_admin` | `CampusAdmin-908` |
| 普通学生 | `he_student01` | `CampusStudent-908` |

首次启动前，在 `backend/.env` 为 `JWT_SECRET` 设置独立的随机值。可在本机执行 `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` 生成。上述公开账号供课程答辩使用。

登录时先请求 `GET /api/user/captcha`，再将返回的 `captchaId` 与输入的四位 `captchaCode` 一起提交给 `POST /api/user/login`。验证码有效期为 5 分钟，每次尝试后需重新获取。登录成功后，使用 `Authorization: Bearer <token>` 访问资料与领券接口，Token 有效期为 24 小时。

在项目根目录执行 `node backend/he_verify_auth.js` 可运行验收。脚本自动分配本机端口，使用独立的临时数据库和签名密钥。
