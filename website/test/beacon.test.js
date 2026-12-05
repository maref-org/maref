// P0'-1 前端 beacon 测试 —— 合规底线即测试断言
//
// 运行：node --test apps/maref-cc/test/beacon.test.js

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  _internals,
  buildPayload,
  collect,
  generateSessionId,
  getOrCreateSessionId,
  isTrackingDisabled,
  sendPayload,
} from "../public/beacon.js";

const { SESSION_KEY, OPTOUT_KEY, ENDPOINT } = _internals;

/** 可控的 storage 桩，支持模拟"被策略禁用"。 */
function fakeStorage({ throwOnAccess = false, throwOnSet = false } = {}) {
  const data = new Map();
  return {
    data,
    getItem(key) {
      if (throwOnAccess) throw new Error("SecurityError");
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      if (throwOnSet) throw new Error("QuotaExceededError");
      data.set(key, String(value));
    },
  };
}

/**
 * 通道桩的装配规则：
 * 解构默认值对"显式传 undefined"与"键缺失"一视同仁，无法表达"该通道不可用"，
 * 故这里用 `in` 判断键是否出现（曾因此误判两个降级测试）。
 */
function fakeWindow(options = {}) {
  const {
    dnt = null,
    gpc = undefined,
    optout = false,
    sessionStorage = fakeStorage(),
    localStorage = fakeStorage(),
    path = "/zh/pricing",
    host = "maref.cc",
    referrer = "",
  } = options;

  if (optout) localStorage.setItem(OPTOUT_KEY, "1");
  const sent = [];

  const defaultBeacon = (url, blob) => {
    sent.push({ via: "beacon", url, blob });
    return true;
  };
  const defaultFetch = (url, opts) => {
    sent.push({ via: "fetch", url, opts });
    return Promise.resolve();
  };

  return {
    sent,
    navigator: {
      doNotTrack: dnt,
      globalPrivacyControl: gpc,
      sendBeacon: "beacon" in options ? options.beacon : defaultBeacon,
    },
    location: { pathname: path, host },
    document: { referrer },
    sessionStorage,
    localStorage,
    Blob: class {
      constructor(parts) {
        this.parts = parts;
      }
    },
    fetch: "fetchImpl" in options ? options.fetchImpl : defaultFetch,
  };
}

// ── session ID 与服务端契约 ──────────────────────────────────────────

test("生成的 session ID 落在服务端白名单字符集内", () => {
  for (let i = 0; i < 200; i += 1) {
    const id = generateSessionId();
    assert.match(id, /^[A-Za-z0-9_-]+$/, `非法字符: ` + id);
    assert.ok(id.length > 0 && id.length <= 64, `长度越界: ${id.length}`);
  }
});

test("session ID 具备随机性（不重复）", () => {
  const ids = new Set();
  for (let i = 0; i < 500; i += 1) ids.add(generateSessionId());
  assert.equal(ids.size, 500, "出现重复 ID");
});

test("无 WebCrypto 时仍能生成合法 ID", () => {
  const original = globalThis.crypto;
  try {
    Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true });
    assert.match(generateSessionId(), /^[A-Za-z0-9_-]+$/);
  } finally {
    Object.defineProperty(globalThis, "crypto", { value: original, configurable: true });
  }
});

// ── 合规底线：DNT / GPC / opt-out ───────────────────────────────────

test("DNT=1 时禁用分析", () => {
  assert.equal(isTrackingDisabled(fakeWindow({ dnt: "1" })), true);
});

test("DNT 的历史变体均被识别", () => {
  for (const value of ["1", "yes", 1, true]) {
    assert.equal(isTrackingDisabled(fakeWindow({ dnt: value })), true, `未识别: ${value}`);
  }
});

test("GPC 信号被尊重", () => {
  assert.equal(isTrackingDisabled(fakeWindow({ gpc: true })), true);
});

test("localStorage opt-out 标记被尊重", () => {
  assert.equal(isTrackingDisabled(fakeWindow({ optout: true })), true);
});

test("默认状态（无 DNT/GPC/opt-out）不禁用", () => {
  assert.equal(isTrackingDisabled(fakeWindow()), false);
});

test("DNT 开启时不生成 session ID 也不发请求", () => {
  const win = fakeWindow({ dnt: "1" });

  assert.equal(collect(win), false);
  assert.equal(win.sent.length, 0, "不得发出任何请求");
  assert.equal(win.sessionStorage.data.has(SESSION_KEY), false, "不得写入 session ID");
});

test("opt-out 时不发请求，且 opt-out 状态本身不上报", () => {
  const win = fakeWindow({ optout: true });

  assert.equal(collect(win), false);
  assert.equal(win.sent.length, 0);
});

test("storage 被禁用不视为 opt-out（仍上报聚合数据）", () => {
  const win = fakeWindow({ localStorage: fakeStorage({ throwOnAccess: true }) });

  assert.equal(isTrackingDisabled(win), false);
});

// ── session 生命周期 ────────────────────────────────────────────────

test("同一会话内复用同一 ID", () => {
  const win = fakeWindow();
  const first = getOrCreateSessionId(win);
  const second = getOrCreateSessionId(win);

  assert.equal(first, second);
  assert.ok(first);
});

test("sessionStorage 不可用时降级为空 session（仍上报）", () => {
  const win = fakeWindow({ sessionStorage: fakeStorage({ throwOnAccess: true }) });

  assert.equal(getOrCreateSessionId(win), "");
  assert.equal(collect(win), true, "无 session 也应上报聚合数据");
});

test("sessionStorage 写入失败时不抛错", () => {
  const win = fakeWindow({ sessionStorage: fakeStorage({ throwOnSet: true }) });

  assert.equal(getOrCreateSessionId(win), "");
});

// ── 载荷构造 ────────────────────────────────────────────────────────

test("载荷只含 page / referrer / session 三个字段", () => {
  const payload = buildPayload(fakeWindow(), "sess-1");

  assert.deepEqual(Object.keys(payload).sort(), ["page", "referrer", "session"]);
});

test("站内跳转的 referrer 被剔除（由 session 串联表达）", () => {
  const win = fakeWindow({ referrer: "https://maref.cc/zh/about", host: "maref.cc" });

  assert.equal(buildPayload(win, "s").referrer, "");
});

test("站外来源的 referrer 被保留", () => {
  const win = fakeWindow({ referrer: "https://news.ycombinator.com/", host: "maref.cc" });

  assert.equal(buildPayload(win, "s").referrer, "https://news.ycombinator.com/");
});

test("载荷不含任何个人身份信息字段", () => {
  const payload = buildPayload(fakeWindow(), "sess-1");

  for (const forbidden of ["email", "name", "ip", "userId", "fingerprint", "ua"]) {
    assert.equal(forbidden in payload, false, `不应含 ${forbidden}`);
  }
});

// ── 发送通道 ────────────────────────────────────────────────────────

test("优先使用 sendBeacon", () => {
  const win = fakeWindow();
  sendPayload(win, { page: "/" });

  assert.equal(win.sent[0].via, "beacon");
  assert.equal(win.sent[0].url, ENDPOINT);
});

test("sendBeacon 不可用时降级 fetch keepalive", () => {
  const win = fakeWindow({ beacon: undefined });
  sendPayload(win, { page: "/" });

  assert.equal(win.sent[0].via, "fetch");
  assert.equal(win.sent[0].opts.keepalive, true);
  assert.equal(win.sent[0].opts.method, "POST");
});

test("sendBeacon 返回 false 时降级 fetch", () => {
  const win = fakeWindow({ beacon: () => false });
  sendPayload(win, { page: "/" });

  assert.equal(win.sent[0].via, "fetch");
});

test("两个通道都不可用时返回 false 而非抛错", () => {
  const win = fakeWindow({ beacon: undefined, fetchImpl: undefined });

  assert.equal(sendPayload(win, { page: "/" }), false);
});

test("fetch 拒绝时不产生未捕获异常", () => {
  const win = fakeWindow({
    beacon: undefined,
    fetchImpl: () => Promise.reject(new Error("network down")),
  });

  assert.doesNotThrow(() => sendPayload(win, { page: "/" }));
});

// ── 端到端与破页防护 ────────────────────────────────────────────────

test("collect 正常路径发出带 session 的上报", () => {
  const win = fakeWindow();

  assert.equal(collect(win), true);
  assert.equal(win.sent.length, 1);
  const body = JSON.parse(win.sent[0].blob.parts[0]);
  assert.match(body.session, /^[A-Za-z0-9_-]+$/);
  assert.equal(body.page, "/zh/pricing");
});

test("collect 面对残缺 window 不抛错（分析永不破页）", () => {
  for (const broken of [{}, { navigator: {} }, { navigator: null }]) {
    assert.doesNotThrow(() => collect(broken));
  }
});

test("collect 不设置任何 Cookie", () => {
  const win = fakeWindow();
  let cookieWritten = false;
  Object.defineProperty(win.document, "cookie", {
    get: () => "",
    set: () => {
      cookieWritten = true;
    },
  });

  collect(win);

  assert.equal(cookieWritten, false, "对外承诺不设置 Cookie");
});
