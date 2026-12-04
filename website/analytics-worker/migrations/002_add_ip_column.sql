-- 迁移 002：为 pageviews 增加访客 IP 列（P1，IP 跟踪缺口修复）
--
-- 数据来源：请求侧 `CF-Connecting-IP`（Cloudflare 注入，非客户端探测），
-- 与 org-classify 的边界一致 —— IP 只用于访问量去重与滥用防护，
-- 组织归属判定仍只用 ASN + referrer 域名（P0'-1 原则）。
--
-- 应用（生产）：
--   wrangler d1 execute maref-analytics --remote --file=migrations/002_add_ip_column.sql
--
-- ⚠️ SQLite ALTER TABLE ADD COLUMN 无 IF NOT EXISTS —— 重复执行报
-- "duplicate column name"，为幂等冲突而非数据损坏，可安全忽略。
--
-- 前置：须先应用 001_add_org_columns.sql（as_org/asn/org_kind），
-- 否则新 INSERT（含全部 13 列）在缺列时仍会失败。

ALTER TABLE pageviews ADD COLUMN ip TEXT DEFAULT '';
