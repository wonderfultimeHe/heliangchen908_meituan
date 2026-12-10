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
