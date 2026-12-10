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
