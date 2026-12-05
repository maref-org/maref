-- 迁移 001：为 pageviews 增加组织归属列（P0'-1 政府/机构访客识别）
--
-- 为什么需要独立迁移文件：schema.sql 用的是 `CREATE TABLE IF NOT EXISTS`，
-- 对**已部署**的表不会补列 —— 只改 schema.sql 会让线上库缺列，INSERT 直接失败。
--
-- 应用（生产）：
--   wrangler d1 execute maref-analytics --remote --file=migrations/001_add_org_columns.sql
-- 应用（本地）：
--   wrangler d1 execute maref-analytics --local  --file=migrations/001_add_org_columns.sql
--
-- ⚠️ SQLite 的 ALTER TABLE ADD COLUMN 无 IF NOT EXISTS —— 重复执行会报
-- "duplicate column name"。该报错是幂等冲突而非数据损坏，可安全忽略。

ALTER TABLE pageviews ADD COLUMN as_org TEXT DEFAULT '';
ALTER TABLE pageviews ADD COLUMN asn INTEGER DEFAULT 0;
ALTER TABLE pageviews ADD COLUMN org_kind TEXT DEFAULT 'unknown';

CREATE INDEX IF NOT EXISTS idx_pageviews_org_kind ON pageviews(org_kind);
