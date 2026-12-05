// P1/P2 回归测试：IP 采集与脱敏、stats API、token 鉴权
//
// 背景：审计发现访客 IP 完全未跟踪（schema 无 ip 列，worker 不采
// CF-Connecting-IP），隐私政策第 1 节「记录 IP 地址」承诺落空；且无任何
// 统计查询接口，收入域 gov_visit 信号无数据通路。
//
// 运行：node --test apps/maref-cc/analytics-worker/test/

import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeIp, maskIp, savePageview, isAuthorized, queryStats } from "../src/index.js";

// ── normalizeIp ─────────────────────────────────────────────────────

test("normalizeIp 接受合法 IPv4 / IPv6 并去除首尾空白", () => {
  assert.equal(normalizeIp("203.0.113.9"), "203.0.113.9");
  assert.equal(normalizeIp("  203.0.113.9  "), "203.0.113.9");
  assert.equal(normalizeIp("2001:db8::1"), "2001:db8::1");
  assert.equal(normalizeIp("2a09:bac2::1:2:3:4:5"), "2a09:bac2::1:2:3:4:5");
});

test("normalizeIp 拒绝非 IP 字符串与超长输入（防脏数据）", () => {
  for (const bad of [undefined, null, 42, {}, [], "", "  ", "1.2.3", "a.b.c.d", "1.2.3.999", "x:y:z", "203.0.113.9<script>"]) {
    assert.equal(normalizeIp(bad), "", `应拒绝: ${JSON.stringify(bad)}`);
  }
  assert.equal(normalizeIp("a".repeat(46)), "", "超过 45 字符应拒绝");
});

// ── maskIp ──────────────────────────────────────────────────────────

test("maskIp 对 IPv4 掩蔽最后一段", () => {
  assert.equal(maskIp("203.0.113.9"), "203.0.113.***");
  assert.equal(maskIp("8.8.8.8"), "8.8.8.***");
});

test("maskIp 对 IPv6 掩蔽前两组之后的全部", () => {
  assert.equal(maskIp("2001:db8::1"), "2001:db8::****");
  assert.equal(maskIp("2a09:bac2:1234:5678:9abc:def0:1111:2222"), "2a09:bac2::****");
});

test("maskIp 对无效输入返回空串（stats 层不泄漏原文）", () => {
  assert.equal(maskIp(""), "");
  assert.equal(maskIp("not-an-ip"), "");
});

// ── savePageview 采集 IP ────────────────────────────────────────────

function fakeDb() {
  const calls = { sql: null, bound: null };
  return {
    calls,
    prepare(sql) {
      calls.sql = sql;
      return {
        bind(...args) {
          calls.bound = args;
          return { async run() {} };
        },
      };
    },
  };
}

function reqWith({ ip, ua = "agent", cf = {} } = {}) {
  return {
    cf,
    headers: {
      get(name) {
        if (name === "CF-Connecting-IP") return ip;
        if (name === "User-Agent") return ua;
        return null;
      },
    },
  };
}

test("savePageview 把 CF-Connecting-IP 写入 INSERT 的 ip 列", async () => {
  const db = fakeDb();
  await savePageview(db, { page: "/", session: "s1" }, reqWith({ ip: "203.0.113.9" }));

  const cols = db.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1].split(",").map((s) => s.trim());
  assert.equal(db.calls.bound[cols.indexOf("ip")], "203.0.113.9");
});

test("savePageview 无 CF-Connecting-IP 或非法值时 ip 落空串（不抛错）", async () => {
  const db = fakeDb();
  await savePageview(db, { page: "/", session: "" }, reqWith({ ip: undefined }));
  const cols = db.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1].split(",").map((s) => s.trim());
  assert.equal(db.calls.bound[cols.indexOf("ip")], "");

  const db2 = fakeDb();
  await savePageview(db2, { page: "/", session: "" }, reqWith({ ip: "bad<ip>" }));
  const cols2 = db2.calls.sql.match(/INSERT INTO pageviews \(([^)]*)\)/)[1].split(",").map((s) => s.trim());
  assert.equal(db2.calls.bound[cols2.indexOf("ip")], "");
});

test("savePageview 绑定参数数量与 SQL 占位符一致（含 ip 列）", async () => {
  const db = fakeDb();
  await savePageview(db, { page: "/", session: "s1" }, reqWith({ ip: "2001:db8::1" }));
  const placeholders = (db.calls.sql.match(/\?/g) || []).length;
  assert.equal(db.calls.bound.length, placeholders);
});

// ── isAuthorized ────────────────────────────────────────────────────

test("isAuthorized 未配置 token 时 fail-closed（401）", () => {
  assert.equal(isAuthorized({ headers: { get: () => "" } }, {}), false);
});

test("isAuthorized 正确 token 通过，错误 token 拒绝，常数时间比较", () => {
  const env = { ANALYTICS_TOKEN: "s3cret-token" };
  const okReq = { headers: { get: (n) => (n === "X-Analytics-Token" ? "s3cret-token" : "") } };
  const badReq = { headers: { get: (n) => (n === "X-Analytics-Token" ? "wrong" : "") } };
  const emptyReq = { headers: { get: () => "" } };
  assert.equal(isAuthorized(okReq, env), true);
  assert.equal(isAuthorized(badReq, env), false);
  assert.equal(isAuthorized(emptyReq, env), false);
});

// ── queryStats ──────────────────────────────────────────────────────

/** 支持 first() / all() 的查询桩。rows.first 命中 first()，rows.all 命中 all()。 */
function statsDb({ first = null, all = [] } = {}) {
  const calls = { sql: [], bound: [] };
  return {
    calls,
    prepare(sql) {
      calls.sql.push(sql);
      return {
        bind(...args) {
          calls.bound.push(args);
          return {
            async first() {
              if (first === null) throw new Error("first() not mocked");
              return first;
            },
            async all() {
              return { results: all };
            },
          };
        },
      };
    },
  };
}

test("queryStats total 返回 PV / 独立 IP / 独立 session", async () => {
  const db = statsDb({ first: { total: 10, uniq_ips: 3, uniq_sessions: 2 } });
  const res = await queryStats(db, "total", 30);
  assert.equal(res.total, 10);
  assert.equal(res.uniq_ips, 3);
  assert.equal(res.uniq_sessions, 2);
  assert.match(db.calls.sql[0], /WHERE time >= \?/);
  assert.equal(db.calls.bound[0][0] > 0, true, "days=30 应带时间下界");
});

test("queryStats days<=0 不附加时间过滤（审计/全量）", async () => {
  const db = statsDb({ first: { total: 1, uniq_ips: 1, uniq_sessions: 1 } });
  await queryStats(db, "total", 0);
  assert.doesNotMatch(db.calls.sql[0], /WHERE/);
  assert.equal(db.calls.bound[0].length, 0);
});

test("queryStats ips 维度返回脱敏 IP（完整 IP 不出 D1 查询层）", async () => {
  const db = statsDb({
    all: [
      { ip: "203.0.113.9", views: 5 },
      { ip: "2001:db8::1", views: 2 },
      { ip: "bad<ip>", views: 99 }, // 理论上不该有，防御性验证
    ],
  });
  const res = await queryStats(db, "ips", 30);
  assert.deepEqual(res, [
    { ip: "203.0.113.***", views: 5 },
    { ip: "2001:db8::****", views: 2 },
    { ip: "", views: 99 },
  ]);
});

test("queryStats 未知 dim 抛错", async () => {
  const db = statsDb();
  await assert.rejects(() => queryStats(db, "nope", 30));
});
