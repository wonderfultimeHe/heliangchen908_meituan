# 美团手机端校园生活服务网站（三级项目）

- **课程名称**：《高级网页设计 I》三级项目——网站设计与实现
- **姓名**：何良辰
- **学号**：24001010908
- **班级**：24009
- **选题场景**：美团手机端校园生活服务网站（大连东软信息学院 · 软件园校区）
- **项目类别**：模仿（结合校园生活服务、后台管理与大模型推荐扩展）
- **GitHub 公开仓库**：[wonderfultimeHe/heliangchen908_meituan](https://github.com/wonderfultimeHe/heliangchen908_meituan)

---

## 一、技术架构

- **前端（`frontend/`）** 使用原生 HTML5、CSS3、JavaScript（ES6+）和 Canvas。导航与分类使用自绘 SVG 和 PNG 图标，品牌标志和商品照片使用本地文件。页面无需图标库、图标字体或 CDN，首页轮播由原生 JavaScript 实现。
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
├── frontend/                 # Express 托管的前端目录
│   ├── html/                 # 全部 11 个页面
│   │   ├── index.html        # 校园客户端首页
│   │   ├── portal.html       # 项目导航
│   │   ├── list.html         # 商品列表
│   │   ├── detail.html       # 商品详情
│   │   ├── cart.html         # 购物车与结算
│   │   ├── profile.html      # 个人中心
│   │   ├── video.html        # 探店
│   │   ├── ai.html           # 小团
│   │   ├── login.html        # 登录
│   │   ├── register.html     # 注册
│   │   └── admin.html        # 商家后台
│   ├── css/
│   │   └── heliangchen.css   # 全局样式表（he_ 类前缀，无 ID 选择器）
│   ├── js/                   # 全部前端脚本
│   │   ├── he_common.js      # 接口请求、导航与共用交互
│   │   ├── he_admin.js       # 后台鉴权、表单与图表数据
│   │   └── echarts.min.js    # Apache ECharts 本地发行脚本
│   ├── images/               # 商品照片、品牌图片、彩色图标和线条图标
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
    ├── middlewares/          # 登录及管理员鉴权
    ├── utils/                # 统一响应等工具函数
    └── data/                 # SQLite 建表、迁移脚本及本地数据库
```

Express 将 `frontend/html/` 映射到站点根路径，原有的 `/`、`/home.html` 和 `/admin.html` 等地址继续有效。页面统一从 `/css/`、`/js/`、`/images/` 和 `/media/` 加载资源。后端代码按 MVC 分层管理。

## 三、本地运行步骤

### 1. 环境准备
- 安装 **Node.js 24+**（当前开发环境：`v24.15.0`）。
- 建议配置 npm 国内镜像：
  ```bash
  npm config set registry https://registry.npmmirror.com
  ```

### 2. 配置环境变量与安装依赖
```powershell
cd backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci --registry=https://registry.npmmirror.com
```

在 `.env` 中替换示例 `JWT_SECRET` 后启动。首次运行会自动建立 SQLite 并写入种子数据。后续启动会加载已保存的数据库，旧版本按需迁移。

### 3. 启动服务
- **方式一（推荐）**：直接双击项目根目录的 `start.bat`。
- **方式二（命令行）**：
  ```bash
  cd backend
  npm start
  ```

### 4. 访问验证
- 手机客户端 `http://localhost:8908/` 或 `http://localhost:8908/index.html`，旧地址 `/home.html` 自动跳转并保留查询参数。
- 项目导航 `http://localhost:8908/portal.html`
- 商家后台：`http://localhost:8908/admin.html`
- 后端健康检查接口：`http://localhost:8908/api/health`

## 四、分阶段开发成果

1. **阶段 1（已完成）**：项目规范与骨架初始化（`AGENTS.md`、目录迁移、Express + SQLite 健康检查、门户首页、`start.bat`）。
2. **阶段 2**：SQLite 建表（`he_` 前缀表、≥8 条测试数据）、登录注册加密与验证码、核心 RESTful CRUD 与统计接口。
3. **阶段 3**：前台核心页面（美团高保真首页、列表页、URL `?id=` 详情页、购物车、个人中心、视频页）。
4. **阶段 4**：登录注册页、表单正则校验与 Canvas/CSS 动效补齐。
5. **阶段 5**：小团 AI 智能推荐页（后端代理接入大模型 API）。
6. **阶段 6**：后台管理系统与本地 ECharts 数据仪表盘（4 实体 CRUD + 搜索 + 分页 + 401 鉴权拦截）。
7. **阶段 7**：运行全量语法与接口回归，验证桌面和窄屏后台体验，补齐项目文档。

## 五、答辩演示账号与鉴权验证

| 角色 | 用户名 | 课程演示密码 |
| --- | --- | --- |
| 管理员 | `he_admin` | `CampusAdmin-908` |
| 普通学生 | `he_student01` | `CampusStudent-908` |

首次启动前，在 `backend/.env` 为 `JWT_SECRET` 设置独立的随机值。可在本机执行 `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` 生成。上述公开账号供课程答辩使用。

登录时先请求 `GET /api/user/captcha`，再将返回的 `captchaId` 与输入的四位 `captchaCode` 一起提交给 `POST /api/user/login`。验证码有效期为 5 分钟，每次尝试后需重新获取。登录成功后，使用 `Authorization: Bearer <token>` 访问资料与领券接口，Token 有效期为 24 小时。

在项目根目录执行 `node backend/he_verify_auth.js` 可运行验收。脚本自动分配本机端口，使用独立的临时数据库和签名密钥。

## 六、页面清单（10 个前台页面和 1 个后台页面）

从项目门户可进入主要功能。商品详情通过首页、分类列表或购物车里的商品入口打开。

| 分区 | 页面 | 功能 |
| --- | --- | --- |
| 前台 | `/index.html` | 校园地址、三排服务入口、闪购、推荐轮播、特价团与商品筛选 |
| 前台 | `/portal.html` | 项目导航、服务状态、Canvas 粒子背景 |
| 前台 | `/list.html` | 分类、关键词搜索、排序和分页 |
| 前台 | `/detail.html?id=3` | 商品详情、口碑评价、相关推荐与加购 |
| 前台 | `/cart.html` | 按店铺分组、勾选、修改数量和提交订单 |
| 前台 | `/profile.html` | 会员领券、订单分类、校园钱包、收藏、浏览记录和账号设置 |
| 前台 | `/video.html` | 竖滑探店图文、美食与饮品频道、短片播放和商品收藏 |
| 前台 | `/login.html` | 登录、图形验证码和答辩演示账号填充 |
| 前台 | `/register.html` | 注册、即时字段校验和图形验证码 |
| 前台 | `/ai.html` | 小团助手、校园客服、RAG 和结构化评论分析 |
| 后台 | `/admin.html` | 经营仪表盘与商品、分类、用户、订单管理 |

## 七、JavaScript 交互与动画

| 交互 | 触发与反馈 |
| --- | --- |
| 位置选择 | 首页可选择预设地址或手动输入自提点，保存在浏览器中 |
| 服务入口 | 搜索框下方直接显示三排五列服务。左滑或点“更多服务”进入后台配置的分类。点击底部“推荐”在商品区与页首之间切换 |
| 图片与商品编号检索 | 首页相机按钮按缩略图颜色在本机匹配相似商品。扫码入口可输入商品编号或详情链接，支持二维码识别的浏览器还可选择二维码图片 |
| 个人中心 | 头像和设置进入资料页。会员卡显示各分类商品的实际价差及一次性领券状态。每笔已完成订单点亮一颗星，最多五颗 |
| 待评价和账单 | 对照最近一次已完成订单和用户商品评价时间，点待评价商品直达评价表单。最近支付金额取自最新一笔已支付或已完成订单 |
| 工具与反馈 | 滚动时保留昵称、客服和设置。五级评分保存在本机，可关闭或从“更多工具”重新填写 |

机票、就诊、电影、跑腿、入驻等入口提供本机备忘，按浏览器和当前账号区分。果树与美团币为模拟展示，不可兑现。开票页提供订单清单，售后和延迟退房页提供咨询入口，不会发起真实交易、借贷、退款、开票或外部申请。

| 其他交互 | 使用方式 |
| --- | --- |
| 订单与钱包 | `/profile.html#orders` 按状态筛选，已支付订单归入待使用。`/profile.html#wallet` 按分汇总当前用户的已支付和已完成订单，仅作校园消费记录 |
| 推荐轮播 | 支持自动轮播和左右滑动，也能点击箭头或分页点切换 |
| 探店图文 | 上下滑动切换商品，点击店铺卡进入详情，收藏同步到“我的”。点“短片”播放本地视频 |
| 吸顶搜索与回顶 | 滚动超过 56 像素启用吸顶状态，超过 220 像素显示回顶按钮 |
| 分类与检索 | 切换分类、筛选、排序或输入关键词后更新商品列表和分页。搜索框右侧按钮切换单列与双列，浏览器记住展示方式 |
| 详情口碑与收藏 | 按 URL 商品 ID 加载详情，登录后可加购、提交评价，收藏同步到本地个人中心 |
| 购物车联动 | 按店铺分组，筛选在售或失效商品。点击数量修改件数。管理模式单独勾选要移除的商品，保留原有结算选择 |
| 确认订单 | 详情页直接购买保留购物车。购物车结算只移除这次提交的条目。两种方式均显示取餐地址、优惠差额和应付金额，支持备注。提交时后端按分核对总额，金额变化须重新确认 |
| Canvas 验证码 | 点击验证码区域时从接口刷新，Canvas 生成倾斜字符和干扰线 |
| AI 流式对话 | 可点选校园助手的餐饮推荐或在线客服的取餐问题。前端接收 SSE 分段答复，渲染文本、商品推荐、使用量与引用 |
| 后台运营 | Tab 切换、搜索分页、原生弹窗编辑、缩略图实时预览、上下架和仪表盘联动 |

| 动画 | 触发条件 | 时长 | 缓动 |
| --- | --- | --- | --- |
| 首页轮播轨道 | 自动播放或选择其他一张推荐卡 | 0.42 秒 | `cubic-bezier(0.22, 0.61, 0.36, 1)` |
| 商品卡淡入上移 | 商品列表数据渲染出新卡片 | 0.25 秒 | `ease` |
| 登录页袋鼠徽标悬浮 | 进入登录或注册页后循环播放 | 每周期 3.2 秒 | `ease-in-out` |
| 表单错误抖动 | 提交校验失败或接口返回表单错误 | 0.36 秒 | `ease-in-out` |

## 八、后台与本地 ECharts

管理员登录后，后台从 `GET /api/admin/stat/overview` 读取六项 KPI 和三张图表。柱状图呈现分类商品量与销量，双轴趋势图表示最近七个订单日期窗口中的订单数和成交额，环图显示订单状态。成交额统计已支付及已完成订单，数据库按分累计，页面换算为元。手动刷新、管理记录变更及窗口尺寸调整均有对应更新。

| 管理对象 | 常用操作 |
| --- | --- |
| 商品 | 搜索分页、修改店铺与售价、上传或更换商品照片、快捷上下架 |
| 分类 | 更名、更换图标、调整排序；分类仍有商品时显示后端错误 |
| 用户 | 新建账号、编辑角色或密码、重置领券状态；当前管理员的删除按钮禁用 |
| 订单 | 查看商品快照、修改状态和备注、选择用户与在售商品补单、删除订单 |

在「商品管理」点「新增商品」或「编辑」，选择「上传图片」。可从相册或电脑选择一张 12 MB 以内的 JPG、PNG、WebP，浏览器自动缩小并预览。也可以切回下拉列表中的原图或内置图。确认商品状态和价格后点「保存」，在客户端用商品名称搜索即可查看上架商品。取消编辑不会上传照片。

本地模式把照片写入 `frontend/images/`，由 Git 忽略。本地备份需要同时复制数据库和上传的图片。云端模式使用已有 Upstash 配置，公开商品图片单独保存，SQLite 中仅记录文件名。替换或删除时清理没有其他商品引用的上传图，下架保留图片。请只上传适合公开展示的照片。

前端直接加载 `frontend/js/echarts.min.js`（Apache ECharts 5.6.0，从国内 npm 镜像获取）。许可与声明在同目录。后台数据由现有管理员接口校验权限，学生账号会看到切换登录入口。

## 九、小团 LLM 配置与回归

在 `backend/.env` 按需填写一个或两个服务端平台密钥。模型名是仓库默认值，可在对应平台支持的范围内调整。

| 平台 | 地址变量与仓库默认值 | 模型变量与仓库默认值 | 密钥变量 |
| --- | --- | --- | --- |
| 硅基流动 | `SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1` | `SILICONFLOW_MODEL=deepseek-ai/DeepSeek-V4-Flash` | `SILICONFLOW_API_KEY` |
| 七牛云 | `QINIU_BASE_URL=https://api.qnaigc.com/v1` | `QINIU_MODEL=qiniu/conatus-free` | `QINIU_API_KEY` |

通用配置和可选向量模型见 [backend/.env.example](backend/.env.example)。对应密钥留空时，小团使用 SQLite 校园商品进行本地推荐，客服使用校园知识模板，RAG 使用本地 TF-IDF 检索，评论分析使用本地规则生成结构化结果。页面可显示当前回复模式。联机调用使用所配置平台，密钥留在后端。

在项目根目录执行以下 PowerShell 命令可复验。后台验收覆盖静态资源、401/403、商品改价与上下架、学生下单和统计联动。

```powershell
node backend/he_verify_admin.js
node backend/he_verify_ai.js
node backend/he_verify_api.js
node backend/he_verify_auth.js
$env:PORT = '18908'
node backend/he_verify_db.js
Remove-Item Env:PORT
```

完整接口契约见 [backend/he_interface.md](backend/he_interface.md)。

---

## Render 免费实例与加密 SQLite 快照

线上仍由 sql.js 执行 SQL。单实例运行，Redis 保存最新加密快照、公开商品图和按北京时间分日的对话计数。部署前核对旧实例上的临时数据，首次启用时空的 Redis 会从仓库的建库 SQL 初始化，无法找回 Render 原实例的订单。不要把本地真实数据库随源码发布。

在 Render 服务的 Environment 中设置以下变量，保留已有端口、登录签名和管理员配置。

| 变量 | 填写方式 |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | Upstash 的 Connect → REST HTTPS 地址 |
| `UPSTASH_REDIS_REST_TOKEN` | 同一区域的读写 Token |
| `HE_SNAPSHOT_SECRET` | 单独生成至少 32 位随机字符串并妥善备份，切勿随意轮换 |
| `SILICONFLOW_API_KEY` | 可选，在限额版本上线后添加，仅供后台访问 |
| `HE_AI_DAILY_LIMIT` | 可选，默认 5，0 关闭，最大 50 |

三个存储配置需同时设置。后端压缩后用 AES-256-GCM 加密，等待 Redis 核对版本并写入成功后才确认事务。连接失败或密钥不匹配时停止写入。遇到请求超时，先核对订单再决定是否重试。快照没有主动过期时间，关闭 Redis 的 Eviction。该方案用于课程小型库，不支持分布式读一致性或历史备份。原始文件上限 32 MiB，编码后上限 900 万字符。未设置云存储时继续使用本地文件。

在 `/api/health` 检查 `storage`，云端模式返回 `upstash-encrypted`。记录 `startedAt`，在小团页面新建一条空白会话并改成容易辨认的测试名称，无需发送消息。重启服务后确认 `startedAt` 已变化，刷新小团页面，在会话列表核对名称，再删除自己创建的测试会话。Redis 的 Data Browser 应出现 `he:campus:sqlite:v1`，请勿编辑或删除。

Render 上小团默认本地回答，登录后点“单次云端”只发下一条给硅基流动。固定使用 Qwen/Qwen2.5-7B-Instruct，一次最多 300 字，输出上限 160 tokens。请求发出前扣次数，失败也计数。知识库、评价和历史压缩保留本地处理。请勿在演示会话里填写个人隐私。用 `node backend/he_verify_cloud.js` 运行独立模拟测试，不需要真实密钥。
