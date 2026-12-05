CREATE TABLE IF NOT EXISTS pageviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  time INTEGER NOT NULL,
  page TEXT NOT NULL,
  referrer TEXT DEFAULT '',
  ua TEXT DEFAULT '',
  country TEXT DEFAULT 'unknown',
  city TEXT DEFAULT '',
  region TEXT DEFAULT '',
  tz TEXT DEFAULT '',
  session TEXT DEFAULT '',
  -- 组织归属（P0'-1）：来自 Cloudflare 请求侧信号，非客户端探测。
  -- as_org = cf.asOrganization 原文；asn = 自治系统号；
  -- org_kind = 启发式分类（org-classify.js），unknown 表示无信号而非"非机构"。
  as_org TEXT DEFAULT '',
  asn INTEGER DEFAULT 0,
  org_kind TEXT DEFAULT 'unknown'
);

CREATE INDEX IF NOT EXISTS idx_pageviews_time ON pageviews(time);
CREATE INDEX IF NOT EXISTS idx_pageviews_page ON pageviews(page);
CREATE INDEX IF NOT EXISTS idx_pageviews_country ON pageviews(country);
CREATE INDEX IF NOT EXISTS idx_pageviews_referrer ON pageviews(referrer);
-- 高价值线索按组织类型筛选是收入域最频繁的查询
CREATE INDEX IF NOT EXISTS idx_pageviews_org_kind ON pageviews(org_kind);
