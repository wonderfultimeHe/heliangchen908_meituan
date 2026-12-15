# 接口文档（何良辰 · 24001010908）

> 按项目规范采用追加写入（Append-Only）。所有接口统一前缀 `/api/`，统一响应结构：`{ "code": 0, "msg": "提示信息", "data": ... }`。

---

## 1. 服务健康检查与数据库状态

- **接口路径**：`/api/health`
- **HTTP 方法**：`GET`
- **请求参数**：无（示例：`GET http://localhost:8908/api/health`）
- **响应格式（JSON 示例）**：
  ```json
  {
    "code": 0,
    "msg": "ok",
    "data": {
      "status": "running",
      "project": "美团手机端校园生活服务网站",
      "author": "何良辰",
      "studentId": "24001010908",
      "port": 8908,
      "dbType": "sqlite",
      "engine": "SQLite (sql.js)",
      "sqliteVersion": "3.x.x",
      "dbPath": "./data/he_meituan.sqlite",
      "timestamp": "2026-12-10T06:40:00.000Z"
    }
  }
  ```
- **修改时间**：2026-12-10

---

## [阶段 2 · 2026-12-10] 健康检查读取服务实际打开的持久化数据库

- **接口路径**：`/api/health`
- **HTTP 方法**：`GET`
- **请求参数**：无，示例 `GET /api/health`。
- **响应格式（默认配置示例）**：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "status": "running",
    "project": "美团手机端校园生活服务网站",
    "author": "何良辰",
    "studentId": "24001010908",
    "port": 8908,
    "dbType": "sqlite",
    "engine": "SQLite (sql.js)",
    "sqliteVersion": "3.x.x",
    "dbPath": "./data/he_meituan.sqlite",
    "timestamp": "2026-12-10T07:16:00.000Z"
  }
}
```

- **修改时间**：2026-12-10。服务在数据库初始化成功后开始监听，版本来自当前数据库连接。

---

## [阶段 2 · 2026-12-10] 用户认证、资料与领券

以下五个接口的修改日期均为 2026-12-10。POST 请求体采用 `application/json`。示例中的验证码和 Token 需替换为当次返回值。用户对象仅包含示例所列字段，手机号与邮箱返回掩码，未填写的联系方式返回 `null`。

### GET /api/user/captcha

无请求参数。示例 `GET /api/user/captcha`。HTTP 200 示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "captchaId": "30ddfc44-b5e2-479e-b381-f7531410b1c8",
    "codeText": "7KAP",
    "expiresIn": 300
  }
}
```

`codeText` 供前端 Canvas 绘制，`expiresIn` 的单位为秒。服务端按 ID 保存验证码，校验忽略英文字母大小写。每次验证都会消耗该 ID，输入错误、表单未通过或密码错误后也要重新获取。

### POST /api/user/register

`username` 为 3–20 位字母、数字或下划线且唯一。`password` 至少 6 个字符，`nickname` 去除首尾空白后不能为空。`phone` 和 `email` 可省略，提供时分别校验中国大陆 11 位手机号和邮箱格式。`captchaId`、`captchaCode` 必填。新用户角色固定为 student。

请求示例：

```json
{
  "username": "he_campus09",
  "password": "SampleCampus908",
  "captchaId": "30ddfc44-b5e2-479e-b381-f7531410b1c8",
  "captchaCode": "7KAP",
  "nickname": "园区同学",
  "phone": "13900000000",
  "email": "campus@example.test"
}
```

HTTP 201 示例：

```json
{
  "code": 0,
  "msg": "注册成功",
  "data": {
    "id": 10,
    "username": "he_campus09",
    "nickname": "园区同学",
    "phone": "139****0000",
    "email": "c***@example.test",
    "role": "student",
    "coupon_claimed": 0,
    "created_at": "2026-12-10 07:30:00"
  }
}
```

字段不合法或验证码无效返回 HTTP 400，用户名重复返回 HTTP 409，例如 `{"code":409,"msg":"用户名已存在","data":null}`。

### POST /api/user/login

必填字段为 `username`、`password`、`captchaId`、`captchaCode`。请求示例：

```json
{
  "username": "he_campus09",
  "password": "SampleCampus908",
  "captchaId": "daa5bcc7-c34e-4b94-9fbb-cca6d24c9bac",
  "captchaCode": "9WKC"
}
```

HTTP 200 示例（token 为占位符）：

```json
{
  "code": 0,
  "msg": "登录成功",
  "data": {
    "token": "<HS256-JWT>",
    "user": {
      "id": 10,
      "username": "he_campus09",
      "nickname": "园区同学",
      "phone": "139****0000",
      "email": "c***@example.test",
      "role": "student",
      "coupon_claimed": 0,
      "created_at": "2026-12-10 07:30:00"
    }
  }
}
```

验证码或字段格式有误返回 HTTP 400，例如 `{"code":400,"msg":"验证码错误或已过期","data":null}`。账号或密码不匹配返回 HTTP 401，响应为 `{"code":401,"msg":"用户名或密码错误","data":null}`。JWT 使用 HS256 签名，自签发起有效 24 小时。

### GET /api/user/profile

无需查询参数，请求示例：

```http
GET /api/user/profile HTTP/1.1
Authorization: Bearer <token>
```

HTTP 200 返回当前数据库中的资料：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 10,
    "username": "he_campus09",
    "nickname": "园区同学",
    "phone": "139****0000",
    "email": "c***@example.test",
    "role": "student",
    "coupon_claimed": 0,
    "created_at": "2026-12-10 07:30:00"
  }
}
```

### POST /api/user/coupon

无需业务参数，请求示例：

```http
POST /api/user/coupon HTTP/1.1
Authorization: Bearer <token>
Content-Type: application/json

{}
```

HTTP 200 返回已持久化的用户资料，重复领取也返回 `coupon_claimed: 1`：

```json
{
  "code": 0,
  "msg": "已领取优惠券",
  "data": {
    "id": 10,
    "username": "he_campus09",
    "nickname": "园区同学",
    "phone": "139****0000",
    "email": "c***@example.test",
    "role": "student",
    "coupon_claimed": 1,
    "created_at": "2026-12-10 07:30:00"
  }
}
```

资料和领券接口共用 `he_requireAuth`。未提供有效 Bearer Token、Token 过期或用户不存在时均返回 HTTP 401：

```json
{
  "code": 401,
  "msg": "未登录或登录已过期",
  "data": null
}
```

管理员中间件 `he_requireAdmin` 复用同一身份校验，已登录的非管理员访问管理员资源时返回 HTTP 403：

```json
{
  "code": 403,
  "msg": "需要管理员权限",
  "data": null
}
```

---

## [阶段 2 · 2026-12-10] 校园前台业务、后台管理与仪表盘

下列 30 个接口的修改时间均为 **2026-12-10**。登录或管理员接口使用请求头 `Authorization: Bearer <token>`。请求体使用 JSON。列表的 `page` 从 1 起，默认 `size=10`，最大 100；超出末页返回空数组。所有响应沿用 `{ code, msg, data }`。以下请求与响应来自独立验收库，演示请求中的密码用示例值表示。

参数错误通常返回 400，身份无效返回 401，权限不足返回 403，记录不存在返回 404，唯一键冲突返回 409。例如：

```json
{"code":401,"msg":"未登录或登录已过期","data":null}
```

登录与资料接口延续上一节约定。新版登录 Token 与账号凭据绑定，管理员修改密码后，使用新版 Token 的会话需重新登录。删除后重建的同名账号拥有独立身份。

### `GET /api/categories`

**权限**　公开。按 sort_order、id 升序排列，product_count 统计该分类在售商品。无请求参数。

**请求示例**　`GET /api/categories`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": [
    {"id":1,"name":"校园简餐","icon":"rice.png","badge":"午市","sort_order":10,"created_at":"2026-11-25 00:00:00","product_count":2},
    {"id":2,"name":"茶饮果饮","icon":"tea.jpg","badge":"人气","sort_order":20,"created_at":"2026-11-25 00:00:00","product_count":4},
    {"id":3,"name":"现炒小馆","icon":"stirfry.jpg","badge":"","sort_order":30,"created_at":"2026-11-25 00:00:00","product_count":1},
    {"id":4,"name":"西式快餐","icon":"pizza.jpg","badge":"拼单","sort_order":40,"created_at":"2026-11-25 00:00:00","product_count":1},
    {"id":5,"name":"周末聚餐","icon":"hotpot.jpg","badge":"","sort_order":50,"created_at":"2026-11-25 00:00:00","product_count":1},
    {"id":6,"name":"周边住宿","icon":"hotelicon.png","badge":"预约","sort_order":60,"created_at":"2026-11-25 00:00:00","product_count":1},
    {"id":7,"name":"鲜果零食","icon":"fruit.jpg","badge":"当日","sort_order":70,"created_at":"2026-11-25 00:00:00","product_count":1},
    {"id":8,"name":"咖啡烘焙","icon":"coffee.jpg","badge":"早八","sort_order":80,"created_at":"2026-11-25 00:00:00","product_count":1}
  ]
}
```

### `GET /api/products`

**权限**　公开。仅列出上架商品。category_id 可选，kw 在标题、店铺、标签及描述内做字面子串搜索。sort 支持 default、sales、price_asc、price_desc、rating，同值按 id 升序。商品价格单位为元，tags 为数组。

**请求示例**　`GET /api/products?page=2&size=1`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 12,
    "page": 2,
    "size": 1,
    "list": [
      {
        "id": 2,
        "category_id": 2,
        "title": "茉莉鲜奶茶",
        "shop": "软件园茶铺",
        "tags": ["少冰","可选糖度"],
        "image": "tea.jpg",
        "price": 9.9,
        "original_price": 13,
        "sales": 152,
        "rating": 4.7,
        "address": "软件园路校园步行区",
        "description": "茉莉茶底加鲜奶，可备注三分糖。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "茶饮果饮"
      }
    ]
  }
}
```

### `GET /api/products/search`

**权限**　公开。使用商品列表相同的分页、关键词、分类和排序参数。kw 为空时列出全部在售商品。

**请求示例**　`GET /api/products/search?category_id=1&size=1&kw=锅包肉`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 1,
    "page": 1,
    "size": 1,
    "list": [
      {
        "id": 1,
        "category_id": 1,
        "title": "锅包肉配米饭",
        "shop": "园区家常饭堂",
        "tags": ["午餐","酸甜"],
        "image": "pork.jpg",
        "price": 16.8,
        "original_price": 21,
        "sales": 217,
        "rating": 4.8,
        "address": "软件园校区食堂取餐区",
        "description": "一份锅包肉配东北大米饭和当日小菜。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "校园简餐"
      }
    ]
  }
}
```

### `GET /api/products/detail`

**权限**　公开。查询参数 id 为正整数。响应含分类名、地址、描述、标签、附昵称的评价，以及优先同分类再按评分排列的最多 4 件在售商品。商品不存在或下架返回 404。

**请求示例**　`GET /api/products/detail?id=3`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 3,
    "category_id": 2,
    "title": "蜜雪冰城冰鲜柠檬水",
    "shop": "蜜雪冰城（软件园商圈）",
    "tags": ["冰饮","到店自取"],
    "image": "mixuetea.jpg",
    "price": 4,
    "original_price": 5,
    "sales": 308,
    "rating": 4.8,
    "address": "软件园路沿街自取点",
    "description": "现捣柠檬搭配冰水，适合课间自取。",
    "status": "active",
    "created_at": "2026-11-26 01:00:00",
    "category_name": "茶饮果饮",
    "comments": [{"id":3,"product_id":3,"user_id":4,"rating":5,"content":"跑团结束过来取，柠檬水酸甜刚好。","created_at":"2026-12-03 09:35:00","nickname":"跑团小林"}],
    "recommendations": [
      {
        "id": 2,
        "category_id": 2,
        "title": "茉莉鲜奶茶",
        "shop": "软件园茶铺",
        "tags": ["少冰","可选糖度"],
        "image": "tea.jpg",
        "price": 9.9,
        "original_price": 13,
        "sales": 152,
        "rating": 4.7,
        "address": "软件园路校园步行区",
        "description": "茉莉茶底加鲜奶，可备注三分糖。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "茶饮果饮"
      },
      {
        "id": 5,
        "category_id": 2,
        "title": "社团活动三杯果饮",
        "shop": "课后饮品社",
        "tags": ["三杯装","社团拼单"],
        "image": "triodrink.jpg",
        "price": 24,
        "original_price": 30,
        "sales": 86,
        "rating": 4.7,
        "address": "软件园路校园步行区",
        "description": "三种口味各一杯，提供提袋方便带回活动室。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "茶饮果饮"
      },
      {
        "id": 4,
        "category_id": 2,
        "title": "手打香水柠檬茶",
        "shop": "园区柠檬站",
        "tags": ["清爽","现打"],
        "image": "lemon.jpg",
        "price": 8.5,
        "original_price": 11,
        "sales": 129,
        "rating": 4.6,
        "address": "软件园校区周边饮品区",
        "description": "香水柠檬配红茶，可选去冰。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "茶饮果饮"
      },
      {
        "id": 8,
        "category_id": 5,
        "title": "番茄小火锅双人套餐",
        "shop": "园区小火锅",
        "tags": ["到店","双人"],
        "image": "hotpot.jpg",
        "price": 68,
        "original_price": 88,
        "sales": 94,
        "rating": 4.9,
        "address": "软件园校区周边餐饮区",
        "description": "番茄锅底配双人菜盘，适合周末同学聚餐。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "周末聚餐"
      }
    ]
  }
}
```

### `GET /api/products/:id`

**权限**　公开。路径参数 id 为商品主键。响应内容与 /api/products/detail?id= 同一查询。

**请求示例**　`GET /api/products/3`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 3,
    "category_id": 2,
    "title": "蜜雪冰城冰鲜柠檬水",
    "shop": "蜜雪冰城（软件园商圈）",
    "tags": ["冰饮","到店自取"],
    "image": "mixuetea.jpg",
    "price": 4,
    "original_price": 5,
    "sales": 308,
    "rating": 4.8,
    "address": "软件园路沿街自取点",
    "description": "现捣柠檬搭配冰水，适合课间自取。",
    "status": "active",
    "created_at": "2026-11-26 01:00:00",
    "category_name": "茶饮果饮",
    "comments": [{"id":3,"product_id":3,"user_id":4,"rating":5,"content":"跑团结束过来取，柠檬水酸甜刚好。","created_at":"2026-12-03 09:35:00","nickname":"跑团小林"}],
    "recommendations": [
      {
        "id": 2,
        "category_id": 2,
        "title": "茉莉鲜奶茶",
        "shop": "软件园茶铺",
        "tags": ["少冰","可选糖度"],
        "image": "tea.jpg",
        "price": 9.9,
        "original_price": 13,
        "sales": 152,
        "rating": 4.7,
        "address": "软件园路校园步行区",
        "description": "茉莉茶底加鲜奶，可备注三分糖。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "茶饮果饮"
      },
      {
        "id": 5,
        "category_id": 2,
        "title": "社团活动三杯果饮",
        "shop": "课后饮品社",
        "tags": ["三杯装","社团拼单"],
        "image": "triodrink.jpg",
        "price": 24,
        "original_price": 30,
        "sales": 86,
        "rating": 4.7,
        "address": "软件园路校园步行区",
        "description": "三种口味各一杯，提供提袋方便带回活动室。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "茶饮果饮"
      },
      {
        "id": 4,
        "category_id": 2,
        "title": "手打香水柠檬茶",
        "shop": "园区柠檬站",
        "tags": ["清爽","现打"],
        "image": "lemon.jpg",
        "price": 8.5,
        "original_price": 11,
        "sales": 129,
        "rating": 4.6,
        "address": "软件园校区周边饮品区",
        "description": "香水柠檬配红茶，可选去冰。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "茶饮果饮"
      },
      {
        "id": 8,
        "category_id": 5,
        "title": "番茄小火锅双人套餐",
        "shop": "园区小火锅",
        "tags": ["到店","双人"],
        "image": "hotpot.jpg",
        "price": 68,
        "original_price": 88,
        "sales": 94,
        "rating": 4.9,
        "address": "软件园校区周边餐饮区",
        "description": "番茄锅底配双人菜盘，适合周末同学聚餐。",
        "status": "active",
        "created_at": "2026-11-26 01:00:00",
        "category_name": "周末聚餐"
      }
    ]
  }
}
```

### `POST /api/products/:id/comments`

**权限**　登录用户。路径 id 为在售商品主键。rating 为 1–5 的整数，content 为非空字符串。新增评价与更新平均评分在同一事务完成。

**请求示例**　`POST /api/products/3/comments`

```json
{"rating":2,"content":"课后取餐评价"}
```

**响应示例**　HTTP 201

```json
{"code":0,"msg":"ok","data":{"id":9,"product_id":3,"user_id":2,"rating":2,"content":"课后取餐评价","created_at":"2026-12-10 07:45:39","nickname":"早八拿铁"}}
```

### `GET /api/cart`

**权限**　登录用户。仅返回本人购物车。selected_total_cents 为当前选中项合计（分），行内 price 为元，status 表示商品状态。

**请求示例**　`GET /api/cart`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      {
        "id": 10,
        "user_id": 10,
        "product_id": 2,
        "qty": 1,
        "selected": 0,
        "created_at": "2026-12-10 07:45:40",
        "title": "茉莉鲜奶茶",
        "shop": "软件园茶铺",
        "image": "tea.jpg",
        "price": 9.9,
        "status": "active"
      },
      {
        "id": 9,
        "user_id": 10,
        "product_id": 13,
        "qty": 3,
        "selected": 0,
        "created_at": "2026-12-10 07:45:40",
        "title": "验收商品",
        "shop": "验收店",
        "image": "rice.png",
        "price": 0.29,
        "status": "active"
      }
    ],
    "selected_total_cents": 0
  }
}
```

### `POST /api/cart`

**权限**　登录用户。product_id 指向在售商品；qty 默认为 1，须为正整数。重复加入同一商品会累加数量。

**请求示例**　`POST /api/cart`

```json
{"product_id":13,"qty":1}
```

**响应示例**　HTTP 201

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 9,
    "user_id": 10,
    "product_id": 13,
    "qty": 1,
    "selected": 1,
    "created_at": "2026-12-10 07:45:40",
    "title": "验收商品",
    "shop": "验收店",
    "image": "rice.png",
    "price": 0.29,
    "status": "active"
  }
}
```

### `PUT /api/cart/:id`

**权限**　登录用户。路径 id 为本人购物车条目主键。qty 与 selected 至少提供一项。selected 接受 0、1、false、true。其他用户的条目返回 404。

**请求示例**　`PUT /api/cart/9`

```json
{"qty":4,"selected":1}
```

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 9,
    "user_id": 10,
    "product_id": 13,
    "qty": 4,
    "selected": 1,
    "created_at": "2026-12-10 07:45:40",
    "title": "验收商品",
    "shop": "验收店",
    "image": "rice.png",
    "price": 0.29,
    "status": "active"
  }
}
```

### `PUT /api/cart/select-all`

**权限**　登录用户。提交 selected，批量更新本人的全部购物车条目，updated 为匹配数。

**请求示例**　`PUT /api/cart/select-all`

```json
{"selected":false}
```

**响应示例**　HTTP 200

```json
{"code":0,"msg":"ok","data":{"updated":2}}
```

### `DELETE /api/cart/:id`

**权限**　登录用户。路径 id 为本人购物车条目主键，返回删除的 id；不存在或不属于本人返回 404。

**请求示例**　`DELETE /api/cart/11`

**响应示例**　HTTP 200

```json
{"code":0,"msg":"ok","data":{"id":11}}
```

### `GET /api/orders`

**权限**　登录用户。支持 page、size。仅列出本人订单，按 created_at、id 倒序。items 是解析后的历史订单快照。

**请求示例**　`GET /api/orders`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 1,
    "page": 1,
    "size": 10,
    "list": [
      {
        "id": 11,
        "order_no": "HEebe13ca4-a25d-4382-9f02-da1ec1dd74f8",
        "user_id": 10,
        "total_cents": 58,
        "status": "paid",
        "remark": "验收补单",
        "created_at": "2026-12-10 07:45:40",
        "username": "he_verify_user",
        "items": [{"product_id":13,"title":"验收商品","qty":2,"unit_cents":29}]
      }
    ]
  }
}
```

### `POST /api/orders`

**权限**　登录用户。默认结算本人所有选中项。也可提交 {"cartIds":[9,10],"remark":"分开打包"} 精确指定本人条目（含未勾选项）。空单、重复或无效 ID、已下架商品均拒绝整单。每件单价先 Math.round(price * 100) 转为分，再乘数量求和。订单初始状态 pending。

**请求示例**　`POST /api/orders`

```json
{}
```

**响应示例**　HTTP 201

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 12,
    "order_no": "HE0b13848e-b328-497a-a9c6-a3d2aedbd378",
    "user_id": 10,
    "total_cents": 116,
    "status": "pending",
    "remark": "",
    "created_at": "2026-12-10 07:45:40",
    "items": [{"product_id":13,"title":"验收商品","qty":4,"unit_cents":29}]
  }
}
```

### `GET /api/admin/products`

**权限**　管理员。与前台商品列表共用分页、搜索、分类与排序，结果包括下架商品。

**请求示例**　`GET /api/admin/products?size=1&kw=验收商品`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 1,
    "page": 1,
    "size": 1,
    "list": [
      {
        "id": 13,
        "category_id": 9,
        "title": "验收商品",
        "shop": "验收店",
        "tags": ["校内"],
        "image": "rice.png",
        "price": 0.29,
        "original_price": 1,
        "sales": 0,
        "rating": 0,
        "address": "",
        "description": "",
        "status": "inactive",
        "created_at": "2026-12-10 07:45:39",
        "category_name": "验收分类二"
      }
    ]
  }
}
```

### `POST /api/admin/products`

**权限**　管理员。必填 title、shop、category_id、price。可选 original_price、sales、rating、tags、image、address、description、status。默认 original_price 等于 price，tags 为空数组，status 为 active。金额为非负数，最多两位小数，原价须大于等于售价。

**请求示例**　`POST /api/admin/products`

```json
{"title":"验收商品","shop":"验收店","category_id":9,"price":0.29,"original_price":1,"tags":["校内"]}
```

**响应示例**　HTTP 201

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 13,
    "category_id": 9,
    "title": "验收商品",
    "shop": "验收店",
    "tags": ["校内"],
    "image": "rice.png",
    "price": 0.29,
    "original_price": 1,
    "sales": 0,
    "rating": 0,
    "address": "",
    "description": "",
    "status": "active",
    "created_at": "2026-12-10 07:45:39"
  }
}
```

### `PUT /api/admin/products/:id`

**权限**　管理员。路径 id 为商品主键。可编辑新增时的业务字段，按提交字段更新；status 取 active 或 inactive。

**请求示例**　`PUT /api/admin/products/13`

```json
{"status":"inactive"}
```

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 13,
    "category_id": 9,
    "title": "验收商品",
    "shop": "验收店",
    "tags": ["校内"],
    "image": "rice.png",
    "price": 0.29,
    "original_price": 1,
    "sales": 0,
    "rating": 0,
    "address": "",
    "description": "",
    "status": "inactive",
    "created_at": "2026-12-10 07:45:39"
  }
}
```

### `DELETE /api/admin/products/:id`

**权限**　管理员。路径 id 为商品主键。有评价引用时返回 400；成功删除时按外键清理购物车项，历史订单中的商品快照保留。

**请求示例**　`DELETE /api/admin/products/13`

**响应示例**　HTTP 200

```json
{"code":0,"msg":"ok","data":{"id":13}}
```

### `GET /api/admin/categories`

**权限**　管理员。按分类名、badge 搜索，按 sort_order、id 升序分页。

**请求示例**　`GET /api/admin/categories?size=1&kw=验收分类二`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {"total":1,"page":1,"size":1,"list":[{"id":9,"name":"验收分类二","icon":"rice.png","badge":"","sort_order":0,"created_at":"2026-12-10 07:45:39"}]}
}
```

### `POST /api/admin/categories`

**权限**　管理员。name 必填且唯一，可指定 icon、badge、sort_order。默认 icon 为 rice.png，sort_order 为 0。

**请求示例**　`POST /api/admin/categories`

```json
{"name":"验收分类","icon":"rice.png"}
```

**响应示例**　HTTP 201

```json
{"code":0,"msg":"ok","data":{"id":9,"name":"验收分类","icon":"rice.png","badge":"","sort_order":0,"created_at":"2026-12-10 07:45:39"}}
```

### `PUT /api/admin/categories/:id`

**权限**　管理员。路径 id 为分类主键，可更新 name、icon、badge 或 sort_order。

**请求示例**　`PUT /api/admin/categories/9`

```json
{"name":"验收分类二"}
```

**响应示例**　HTTP 200

```json
{"code":0,"msg":"ok","data":{"id":9,"name":"验收分类二","icon":"rice.png","badge":"","sort_order":0,"created_at":"2026-12-10 07:45:39"}}
```

### `DELETE /api/admin/categories/:id`

**权限**　管理员。删除指定分类。若仍有关联商品，返回 HTTP 400 及提示“该分类下仍有关联商品，请先调整商品分类”。

**请求示例**　`DELETE /api/admin/categories/9`

**响应示例**　HTTP 200

```json
{"code":0,"msg":"ok","data":{"id":9}}
```

### `GET /api/admin/users`

**权限**　管理员。按用户名、昵称、联系方式或角色搜索分页。用户对象对联系方式做掩码，只返回公开字段。

**请求示例**　`GET /api/admin/users?size=1&kw=验收同学`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 1,
    "page": 1,
    "size": 1,
    "list": [{"id":10,"username":"he_verify_user","nickname":"验收同学","phone":null,"email":null,"role":"student","coupon_claimed":0,"created_at":"2026-12-10 07:45:40"}]
  }
}
```

### `POST /api/admin/users`

**权限**　管理员。必填 username、nickname、password。用户名须为 3–20 位字母数字下划线，密码至少 6 个字符。可选 phone、email、role（student/admin）、coupon_claimed（0/1）；角色默认为 student。密码由服务端加盐哈希。

**请求示例**　`POST /api/admin/users`

```json
{"username":"he_verify_user","nickname":"验收学生","password":"Example908"}
```

**响应示例**　HTTP 201

```json
{
  "code": 0,
  "msg": "ok",
  "data": {"id":10,"username":"he_verify_user","nickname":"验收学生","phone":null,"email":null,"role":"student","coupon_claimed":0,"created_at":"2026-12-10 07:45:40"}
}
```

### `PUT /api/admin/users/:id`

**权限**　管理员。路径 id 为用户主键。可部分编辑创建字段，phone、email 可置 null；提交 password 时重新生成随机盐和 scrypt 哈希，返回脱敏资料。

**请求示例**　`PUT /api/admin/users/10`

```json
{"password":"Example908","nickname":"验收同学"}
```

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {"id":10,"username":"he_verify_user","nickname":"验收同学","phone":null,"email":null,"role":"student","coupon_claimed":0,"created_at":"2026-12-10 07:45:40"}
}
```

### `DELETE /api/admin/users/:id`

**权限**　管理员。禁止管理员删除本人。用户有订单或评价引用时返回 400。成功删除后该用户凭据无法访问受保护资源。

**请求示例**　`DELETE /api/admin/users/10`

**响应示例**　HTTP 200

```json
{"code":0,"msg":"ok","data":{"id":10}}
```

### `GET /api/admin/orders`

**权限**　管理员。按订单号、用户名、状态、备注或订单快照文字搜索，按 created_at、id 倒序分页。

**请求示例**　`GET /api/admin/orders?size=1&kw=验收补单`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "total": 1,
    "page": 1,
    "size": 1,
    "list": [
      {
        "id": 11,
        "order_no": "HEebe13ca4-a25d-4382-9f02-da1ec1dd74f8",
        "user_id": 10,
        "total_cents": 58,
        "status": "paid",
        "remark": "验收补单",
        "created_at": "2026-12-10 07:45:40",
        "username": "he_verify_user",
        "items": [{"product_id":13,"title":"验收商品","qty":2,"unit_cents":29}]
      }
    ]
  }
}
```

### `POST /api/admin/orders`

**权限**　管理员。必填 user_id 与非空 items 数组，每项为 product_id、qty。可选 status、remark。服务端按当前在售商品计算单价、总额并生成订单号；默认 pending。

**请求示例**　`POST /api/admin/orders`

```json
{"user_id":10,"items":[{"product_id":13,"qty":2}],"status":"pending"}
```

**响应示例**　HTTP 201

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 11,
    "order_no": "HEebe13ca4-a25d-4382-9f02-da1ec1dd74f8",
    "user_id": 10,
    "total_cents": 58,
    "status": "pending",
    "remark": "",
    "created_at": "2026-12-10 07:45:40",
    "items": [{"product_id":13,"title":"验收商品","qty":2,"unit_cents":29}]
  }
}
```

### `PUT /api/admin/orders/:id`

**权限**　管理员。路径 id 为订单主键，可更新 status、remark 中的一项或两项。status 支持 pending、paid、completed、cancelled。商品快照与总额在创建时确定。

**请求示例**　`PUT /api/admin/orders/11`

```json
{"status":"paid","remark":"验收补单"}
```

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 11,
    "order_no": "HEebe13ca4-a25d-4382-9f02-da1ec1dd74f8",
    "user_id": 10,
    "total_cents": 58,
    "status": "paid",
    "remark": "验收补单",
    "created_at": "2026-12-10 07:45:40",
    "items": [{"product_id":13,"title":"验收商品","qty":2,"unit_cents":29}]
  }
}
```

### `DELETE /api/admin/orders/:id`

**权限**　管理员。路径 id 为订单主键。成功时返回已删除的订单 id。

**请求示例**　`DELETE /api/admin/orders/13`

**响应示例**　HTTP 200

```json
{"code":0,"msg":"ok","data":{"id":13}}
```

### `GET /api/admin/stat/overview`

**权限**　管理员。无请求参数。summary 为全库汇总；成交额只计 paid 和 completed，单位分。categoryStats 含所有分类及其商品总数、sales 合计。dailyOrderTrend 使用 UTC 日期，覆盖最近订单日及此前六天，无订单日补零，空库以今天为终点。orderStatusStats 包含全部四种状态；ratingStats 统计评价表的 1–5 星分布。

**请求示例**　`GET /api/admin/stat/overview`

**响应示例**　HTTP 200

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "summary": {"productCount":13,"activeProductCount":13,"categoryCount":9,"userCount":10,"orderCount":13,"commentCount":9,"totalRevenueCents":25848},
    "categoryStats": [
      {"id":9,"name":"验收分类二","productCount":1,"totalSales":9},
      {"id":1,"name":"校园简餐","productCount":2,"totalSales":282},
      {"id":2,"name":"茶饮果饮","productCount":4,"totalSales":675},
      {"id":3,"name":"现炒小馆","productCount":1,"totalSales":143},
      {"id":4,"name":"西式快餐","productCount":1,"totalSales":73},
      {"id":5,"name":"周末聚餐","productCount":1,"totalSales":94},
      {"id":6,"name":"周边住宿","productCount":1,"totalSales":27},
      {"id":7,"name":"鲜果零食","productCount":1,"totalSales":112},
      {"id":8,"name":"咖啡烘焙","productCount":1,"totalSales":188}
    ],
    "dailyOrderTrend": [
      {"date":"2026-12-04","orderCount":1,"revenueCents":990},
      {"date":"2026-12-05","orderCount":1,"revenueCents":1800},
      {"date":"2026-12-06","orderCount":1,"revenueCents":2400},
      {"date":"2026-12-07","orderCount":1,"revenueCents":6800},
      {"date":"2026-12-08","orderCount":1,"revenueCents":1500},
      {"date":"2026-12-09","orderCount":1,"revenueCents":5690},
      {"date":"2026-12-10","orderCount":4,"revenueCents":58}
    ],
    "orderStatusStats": [{"status":"cancelled","count":0},{"status":"completed","count":8},{"status":"paid","count":2},{"status":"pending","count":3}],
    "ratingStats": [{"stars":1,"count":0},{"stars":2,"count":1},{"stars":3,"count":0},{"stars":4,"count":1},{"stars":5,"count":7}]
  }
}
```


---

## [阶段 5 · 2026-12-11] 小团 AI 问答、校园客服、RAG 知识库与评论情感分析接口

以下接口统一挂载于 `/api/ai` 前缀（修改时间：**2026-12-11**），统一返回 `{ "code": 0, "msg": "提示信息", "data": ... }`，API Key 仅保存在服务端 `backend/.env`，绝不返回前端。

### `GET /api/ai/config`
- **说明**：返回可用大模型平台（`siliconflow` 硅基流动 / `qiniu` 七牛云）、配置状态（`configured: boolean`，不含密钥原文）及可选模型目录。
- **响应示例**：
  ```json
  {
    "code": 0,
    "msg": "ok",
    "data": {
      "defaultProvider": "siliconflow",
      "defaultModel": "deepseek-ai/DeepSeek-V4-Flash",
      "providers": [
        {"id":"siliconflow","name":"硅基流动","baseUrl":"https://api.siliconflow.cn/v1","defaultModel":"deepseek-ai/DeepSeek-V4-Flash","configured":false},
        {"id":"qiniu","name":"七牛云","baseUrl":"https://api.qnaigc.com/v1","defaultModel":"qiniu/conatus-free","configured":false}
      ],
      "models": [{"id":"deepseek-ai/DeepSeek-V4-Flash","provider":"siliconflow","label":"DeepSeek-V4-Flash（硅基免费）","isFree":true,"isDefault":true}]
    }
  }
  ```

### `GET /api/ai/sessions` / `POST /api/ai/sessions` / `PUT /api/ai/sessions/:id` / `DELETE /api/ai/sessions/:id` / `GET /api/ai/sessions/:id/messages`
- **说明**：多轮对话会话创建、列表查询、重命名、删除与历史消息加载；当单会话消息超过 8 条或超出 Token 预算时自动将较早对话压缩为 `summary` 存入 `he_ai_sessions`。
- **请求示例（创建）**：`POST /api/ai/sessions` `{"title":"软件园午餐推荐","persona":"assistant","provider":"siliconflow"}`

### `POST /api/ai/chat`
- **说明**：小团校园推荐助手（`persona="assistant"`）与校园在线客服（`persona="support"`）统一对话接口。实时查询 SQLite `he_products` 注入提示词上下文；支持普通 JSON（`stream: false`）与 SSE 流式打字机（`stream: true`，推送 `meta` / `delta` / `done` / `error` 事件）。未配 Key 时自动降级本地数据库推荐。
- **请求示例**：
  ```json
  {"sessionId":1,"message":"软件园附近10元以内有什么好喝的？","persona":"assistant","provider":"siliconflow","stream":false}
  ```
- **响应示例（JSON 模式）**：
  ```json
  {
    "code": 0,
    "msg": "回复成功",
    "data": {
      "reply": "推荐 **蜜雪冰城（软件园商圈）** — 「蜜雪冰城冰鲜柠檬水」：¥4...",
      "mode": "local-fallback",
      "provider": "siliconflow",
      "model": "deepseek-ai/DeepSeek-V4-Flash",
      "persona": "assistant",
      "sessionId": 1,
      "compressed": false,
      "summary": "",
      "usage": {"prompt_tokens":380,"completion_tokens":110,"total_tokens":490,"estimated":true},
      "cost": {"currency":"CNY","input_per_1m":0,"output_per_1m":0,"total_cny":0,"is_free":true},
      "matchedProducts": [{"id":3,"title":"蜜雪冰城冰鲜柠檬水","shop":"蜜雪冰城（软件园商圈）","price":4,"original_price":5,"image":"mixuetea.jpg","rating":4.8}]
    }
  }
  ```

### `GET /api/ai/documents` / `POST /api/ai/documents` / `DELETE /api/ai/documents/:id`
- **说明**：校园服务知识库文档管理。上传支持 UTF-8 `.txt` / `.md` 文本（`{"name":"rules.txt","content":"..."}`），服务端切片为 500 字符重叠片段并建立 TF-IDF 稀疏向量（如已配置密钥可升级 Embedding 向量）持久化入 `he_ai_documents`。

### `POST /api/ai/rag`
- **说明**：基于 `he_ai_documents` 检索 Top-3 相关片段并结合模型（或本地检索摘要）生成带 `[1]`、`[2]`、`[3]` 引用出处的回答，结果记录至 `he_ai_runs`；支持 `stream: true` SSE 流式响应。
- **请求示例**：`POST /api/ai/rag` `{"question":"奶茶包装撒了怎么退款？","provider":"siliconflow","stream":false}`

### `POST /api/ai/review` & `GET /api/ai/runs`
- **说明**：Harness Engineering 商业评论情感结构化分析。严格约束并校验 6 个字段（`sentiment`、`confidence`、`aspects`、`entities`、`summary`、`need_review`），失败自动重试 1 次及安全兜底，结果入库 `he_ai_runs`。
- **请求示例**：`POST /api/ai/review` `{"text":"锅包肉送到宿舍还是脆的，就是米饭稍微硬了点。"}`
- **响应示例**：
  ```json
  {
    "code": 0,
    "msg": "ok",
    "data": {
      "id": 9,
      "result": {
        "sentiment": "mixed",
        "confidence": 0.84,
        "aspects": ["口味口感","主食"],
        "entities": [{"name":"锅包肉","type":"商品"}],
        "summary": "评价同时提及亮点与待改进之处（口味口感、主食）。",
        "need_review": false
      },
      "valid": true,
      "attempts": 1,
      "mode": "local-fallback",
      "provider": "siliconflow",
      "model": "deepseek-ai/DeepSeek-V4-Flash"
    }
  }
  ```

---

## 小团探店推荐卡片的商品图片

- 修改时间为 2026-12-12 19:49（北京时间）。
- `POST /api/ai/chat` 支持游客访问。通用参数、会话与鉴权规则沿用前文。推荐商品查询补取 `he_products.image`，返回真实本地图片文件名。未配置模型密钥时，回复提供校园商品推荐和查看详情的操作提示。
- 请求中的 `message` 为提问，`persona` 选择角色，`provider` 选择服务商，`persist` 控制会话保存，`stream` 控制是否使用 SSE。

```json
{
  "message": "推荐10元以内的奶茶",
  "persona": "assistant",
  "provider": "siliconflow",
  "persist": false,
  "stream": false
}
```

以下为本地临时库的 HTTP 200 响应。开启流式传输时，`meta.matchedProducts` 和 `done.data.matchedProducts` 也包含相同的图片字段。

```json
{
  "code": 0,
  "msg": "回复成功",
  "data": {
    "reply": "在软件园校区附近，可以看看这几款。\n\n**茉莉鲜奶茶** · ¥9.9 · ★ 4.7\n软件园茶铺（软件园路校园步行区）\n\n**蜜雪冰城冰鲜柠檬水** · ¥4 · ★ 4.8\n蜜雪冰城（软件园商圈）（软件园路沿街自取点）\n\n**手打香水柠檬茶** · ¥8.5 · ★ 4.6\n园区柠檬站（软件园校区周边饮品区）\n\n点下方商品卡片就能看详情。",
    "mode": "local-fallback",
    "provider": "siliconflow",
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "persona": "assistant",
    "sessionId": null,
    "compressed": false,
    "summary": "",
    "usage": {
      "prompt_tokens": 730,
      "completion_tokens": 117,
      "total_tokens": 847,
      "estimated": true
    },
    "cost": {
      "currency": "CNY",
      "input_per_1m": 0,
      "output_per_1m": 0,
      "total_cny": 0,
      "is_free": true
    },
    "matchedProducts": [
      {
        "id": 2,
        "title": "茉莉鲜奶茶",
        "shop": "软件园茶铺",
        "price": 9.9,
        "original_price": 13,
        "image": "tea.jpg",
        "rating": 4.7
      },
      {
        "id": 3,
        "title": "蜜雪冰城冰鲜柠檬水",
        "shop": "蜜雪冰城（软件园商圈）",
        "price": 4,
        "original_price": 5,
        "image": "mixuetea.jpg",
        "rating": 4.8
      },
      {
        "id": 4,
        "title": "手打香水柠檬茶",
        "shop": "园区柠檬站",
        "price": 8.5,
        "original_price": 11,
        "image": "lemon.jpg",
        "rating": 4.6
      }
    ]
  }
}
```

---

## 手机端购物车与确认订单

修改时间为 2026-12-13 22:43（北京时间）。以下两个接口均须在请求头提供 `Authorization: Bearer <token>`，只操作登录用户自己的数据。未登录或凭据过期返回 HTTP 401。

### `GET /api/cart`

请求示例为 `GET /api/cart`，无需查询参数。购物车条目增加原价 `original_price`（元）及地址 `address`。下架商品保留在列表，`selected_total_cents` 只合计在售且已选中的商品。

成功响应为 HTTP 200。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      {
        "id": 10,
        "user_id": 10,
        "product_id": 2,
        "qty": 2,
        "selected": 1,
        "created_at": "2026-12-13 14:40:00",
        "title": "茉莉鲜奶茶",
        "shop": "软件园茶铺",
        "image": "tea.jpg",
        "price": 9.9,
        "status": "active",
        "original_price": 13,
        "address": "软件园路校园步行区"
      }
    ],
    "selected_total_cents": 1980
  }
}
```

### `POST /api/orders`

使用 JSON 请求体。可选的 `remark` 为订单备注。可选的 `expected_total_cents` 为用户确认的总价（非负整数，单位为分）。后端按数据库现价逐件换算为分再乘数量，若与确认金额不同，整个事务回滚。

| 方式 | 请求体示例 | 对购物车的影响 |
| --- | --- | --- |
| 详情页直接下单 | `{"product_id":2,"qty":2,"remark":"三分糖，少冰","expected_total_cents":1980}` | 商品 ID 和件数均为正整数。完整保留购物车 |
| 指定购物车记录 | `{"cartIds":[10],"remark":"三分糖，少冰","expected_total_cents":1980}` | 只移除成功结算的记录，数组元素为购物车记录 ID |
| 结算本人已勾选项 | `{}` | 结算成功后移除选中记录。若含下架商品，拒绝整单 |

成功响应为 HTTP 201。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": 14,
    "order_no": "HEcde7279e-1689-4767-9e5e-b9288717ed32",
    "user_id": 10,
    "total_cents": 1980,
    "status": "pending",
    "remark": "三分糖，少冰",
    "created_at": "2026-12-13 14:42:02",
    "items": [{"product_id":2,"title":"茉莉鲜奶茶","qty":2,"unit_cents":990}]
  }
}
```

两种来源混用、直接购买参数不全、数量或金额格式错误、购物车为空或含无效记录时返回 HTTP 400。直接购买的商品不存在或已下架时返回 HTTP 404。确认金额不符时返回 HTTP 409，示例如下。

```json
{"code":409,"msg":"金额已变化，请刷新后重新确认","data":null}
```

---

## 2026-12-15 08:34（北京时间）　云存储与单次云端请求

原有参数和字段继续保留，下列成功响应仅摘录关键字段。

- `GET /api/health`，公开，无参数。返回存储模式和服务启动时间 `startedAt`（UTC），可用于核对重新部署。云端没有本地文件路径。

```json
{"code":0,"msg":"ok","data":{"status":"running","storage":"upstash-encrypted","dbPath":null,"startedAt":"2026-12-15T03:00:00.000Z"}}
```

- `GET /api/ai/config`，公开，无参数。Render 返回限额与模型配置状态，配置状态不能证明云端请求已成功。

```json
{"code":0,"msg":"ok","data":{"economy":true,"dailyLimit":5,"defaultProvider":"siliconflow","defaultModel":"Qwen/Qwen2.5-7B-Instruct","providers":[{"id":"siliconflow","configured":true}]}}
```

- `POST /api/ai/chat`，Render 默认本地推荐。设置 `cloud:true` 时须携带登录 Bearer Token，单次限 300 字，支持原有 SSE 参数，服务端固定模型并忽略客户端自选型号。未登录 401，过长 400，未启用 503，当天全站额度用完 429。请求及错误返回示例如下。

```json
{"message":"推荐一款茶饮","cloud":true,"persist":false,"stream":false}
```
```json
{"code":429,"msg":"今日云端额度已用完，请使用本地推荐","data":null}
```

- 省额模式下 `POST /api/ai/documents`、`POST /api/ai/rag` 与 `POST /api/ai/review` 保留原来的鉴权、请求和响应格式，使用本地处理。所有写入接口遇到云端版本冲突返回 409，云存储无法确认返回 503。

## 2026-12-15 商品图片上传与替换

管理员使用原有 Bearer 登录令牌提交 JSON。浏览器将原图转为 JPEG，最长边 960 像素，压缩后不超过 240 KB。后端解码、校验并重新编码，按图片内容生成 SHA-256 文件名。以下示例省略了 Base64 正文、部分哈希和无关响应字段。

- `POST /api/admin/products` 新增商品，成功返回 HTTP 201。

```json
{"title":"青柠茶","shop":"校园茶铺","category_id":2,"price":9.9,"status":"active","imageData":"data:image/jpeg;base64,/9j/…"}
```

- `PUT /api/admin/products/:id` 更换图片，成功返回 HTTP 200。仅修改商品状态时不需要传图。也可传 `{"image":"tea.jpg"}` 切换到内置图片。

```json
{"imageData":"data:image/jpeg;base64,/9j/…"}
```

两项写入均返回保存后的商品对象，保留原来的 `image` 字段。无登录令牌返回 401，普通用户返回 403，文件无效返回 400，超过大小限制返回 413。

```json
{"code":0,"msg":"ok","data":{"id":13,"title":"青柠茶","image":"he_upload_ab12….jpg","status":"active"}}
```

- `GET /images/he_upload_<64位十六进制摘要>.jpg` 公开图片资源，返回 JPEG 字节，找不到时返回 404。
- `DELETE /api/admin/products/:id` 保留原有删除响应，例如 `{"code":0,"msg":"ok","data":{"id":13}}`。删除或换图时检查旧图的商品引用数，最后一个引用移除后回收上传图。
