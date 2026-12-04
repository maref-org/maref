// P0'-1 回归测试：访客 session 落库（warm outreach 信号源前置）
//
// 背景：schema.sql 早已声明 session 列，但 index.js 的 INSERT 语句漏了它，
// 导致所有 pageview 的 session 恒为默认空串 —— 匿名 PV 无法串联为访客轨迹，
// 收入域（P1.6）的 warm 信号源从根上不成立。
//
// 运行：node --test apps/maref-cc/analytics-worker/test/

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { normalizeSession, savePageview } from "../src/index.js";
const HERE = dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = join(HERE, "..", "schema.sql");
const WORKER_PATH = join(HERE, "..", "src", "index.js");

/** 记录 prepare/bind/run 调用的 D1 桩。 */
function fakeDb({ failOnRun = false } = {}) {
  const calls = { sql: null, bound: null, ran: false };
  return {
    calls,
    prepare(sql) {
      calls.sql = sql;
      return {
        bind(...args) {
          calls.bound = args;
          return {
            async run() {
              calls.ran = true;
              if (failOnRun) throw new Error("D1 unavailable");
            },
          };
        },
      };
    },
  };
}

function fakeRequest({ ua = "test-agent", cf = {} } = {}) {
  return {
    cf,
    headers: { get: (name) => (name === "User-Agent" ? ua : null) },
  };
}

// ── 组织归属字段（P0'-1 政府/机构访客识别）─────────────────────────

test("savePageview 写入 ASN 组织名与分类（来自请求侧信号，非客户端）", async () => {
  const db = fakeDb();
  await savePageview(
    db,
    { page: "/zh/whitepaper", referrer: "", session: "s1" },
    fakeRequest({ cf: { asOrganization: "Peoples Bank of China", asn: 4134 } })
  );

  const row = Object.fromEntries(
    db.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1]
      .split(",")
      .map((name) => name.trim())
      .map((name, i) => [name, db.calls.bound[i]])
  );

  assert.equal(row.as_org, "Peoples Bank of China");
  assert.equal(row.asn, 4134);
  assert.equal(row.org_kind, "government");
});

test("savePageview 无 ASN 信号时 org_kind=unknown、asn=0（不抛错）", async () => {
  const db = fakeDb();
  await savePageview(db, { page: "/", session: "" }, fakeRequest({ cf: {} }));

  const insertCols = db.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1].split(",").map((s) => s.trim());
  const idxOf = (name) => insertCols.indexOf(name);
  assert.equal(db.calls.bound[idxOf("as_org")], "");
  assert.equal(db.calls.bound[idxOf("asn")], 0);
  assert.equal(db.calls.bound[idxOf("org_kind")], "unknown");
});

test("savePageview 对含控制字符的 ASN 组织名做清洗（防日志/导出污染）", async () => {
  const db = fakeDb();
  await savePageview(
    db,
    { page: "/", session: "" },
    fakeRequest({ cf: { asOrganization: "Ministry\u0007 of Defense" } })
  );

  const insertCols = db.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1].split(",").map((s) => s.trim());
  assert.equal(db.calls.bound[insertCols.indexOf("as_org")], "Ministry of Defense");
});

// ── normalizeSession ────────────────────────────────────────────────

test("normalizeSession 接受合法 id 并去除首尾空白", () => {
  assert.equal(normalizeSession("abc123"), "abc123");
  assert.equal(normalizeSession("a-b_c-123"), "a-b_c-123");
  assert.equal(normalizeSession("  abc123  "), "abc123");
});

test("normalizeSession 拒绝非字符串与空值", () => {
  for (const bad of [undefined, null, 42, {}, [], "", "   "]) {
    assert.equal(normalizeSession(bad), "", `应拒绝: ${JSON.stringify(bad)}`);
  }
});

test("normalizeSession 拒绝超长 id（防写库膨胀）", () => {
  assert.equal(normalizeSession("a".repeat(64)).length, 64, "64 字符是上限内");
  assert.equal(normalizeSession("a".repeat(65)), "", "65 字符应被拒绝");
});

test("normalizeSession 拒绝白名单外字符（防注入与脏数据）", () => {
  for (const bad of ["a'b", "a;b", "a b", "a/b", "<script>", "a\u0000b", "中文"]) {
    assert.equal(normalizeSession(bad), "", `应拒绝: ${bad}`);
  }
});

// ── savePageview ────────────────────────────────────────────────────

test("savePageview 把 session 写入 INSERT（本次修复的核心缺陷）", async () => {
  const db = fakeDb();
  await savePageview(db, { page: "/pricing", session: "sess-abc" }, fakeRequest());

  assert.match(db.calls.sql, /INSERT INTO pageviews \([^)]*session[^)]*\)/);
  assert.equal(db.calls.ran, true);
  const cols = db.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1].split(",").map((s) => s.trim());
  assert.equal(db.calls.bound[cols.indexOf("session")], "sess-abc");
});

test("savePageview 对非法 session 降级为空串而非抛错（埋点不阻断页面）", async () => {
  const db = fakeDb();
  await savePageview(db, { page: "/", session: "bad'; DROP TABLE--" }, fakeRequest());

  assert.equal(db.calls.ran, true, "请求仍应完成");
  const cols = db.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1].split(",").map((s) => s.trim());
  assert.equal(db.calls.bound[cols.indexOf("session")], "", "非法 session 降级为空串");
});

test("savePageview 的绑定参数数量与 SQL 占位符一致", async () => {
  const db = fakeDb();
  await savePageview(db, { page: "/", session: "s1" }, fakeRequest());

  const placeholders = (db.calls.sql.match(/\?/g) || []).length;
  assert.equal(db.calls.bound.length, placeholders);
});

test("savePageview 在 D1 故障时静默吞异常（分析永不破页）", async () => {
  const db = fakeDb({ failOnRun: true });
  await assert.doesNotReject(
    savePageview(db, { page: "/", session: "s1" }, fakeRequest())
  );
});

// ── schema 一致性（防 INSERT 与 schema 再次漂移）─────────────────────

test("INSERT 列清单与 schema.sql 的列定义顺序一致", () => {
  const schema = readFileSync(SCHEMA_PATH, "utf-8");
  const worker = readFileSync(WORKER_PATH, "utf-8");

  // schema 列（跳过自增主键 id）
  const createBlock = schema.match(/CREATE TABLE IF NOT EXISTS pageviews \(([\s\S]*?)\);/)[1];
  const schemaColumns = createBlock
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("--"))
    .map((line) => line.split(/\s+/)[0].replace(/,$/, ""))
    .filter((name) => name !== "id");

  const insertColumns = worker
    .match(/INSERT INTO pageviews \(([^)]*)\)/)[1]
    .split(",")
    .map((name) => name.trim());

  assert.deepEqual(
    insertColumns,
    schemaColumns,
    "INSERT 列必须覆盖 schema 全部非主键列且顺序一致"
  );
});
