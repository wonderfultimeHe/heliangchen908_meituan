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
