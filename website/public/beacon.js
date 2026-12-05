/**
 * maref-analytics beacon — 自托管访问分析上报（P0'-1）
 *
 * 设计约束（对齐 /zh/privacy 与 /en/privacy 第 2 节的对外承诺）：
 *
 * 1. **不设置任何 Cookie** —— 会话 ID 存于 sessionStorage，关闭标签页即失效
 * 2. **尊重 DNT / GPC** —— 开启时不生成 ID、不发请求（连 opt-out 状态也不上报）
 * 3. **可永久退出** —— localStorage `maref-analytics-optout` 标记
 * 4. **会话 ID 无个人信息** —— crypto 随机值，不跨站，不用于广告
 * 5. **永不破页** —— 任何异常静默吞掉；storage 被禁用时降级为无 session 上报
 *
 * 服务端契约见 analytics-worker/src/index.js `normalizeSession()`：
 * 仅接受 `[A-Za-z0-9_-]{1,64}`，故本模块生成的 ID 必须落在该字符集内。
 */

const ENDPOINT = "/api/collect";
const SESSION_KEY = "maref-session";
const OPTOUT_KEY = "maref-analytics-optout";

/** 与服务端 normalizeSession 对齐：base36 随机串，天然属于 [A-Za-z0-9] 子集。 */
export function generateSessionId() {
  const bytes = new Uint8Array(16);
  const crypto = globalThis.crypto;
  if (crypto && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    // 无 WebCrypto 的老环境：随机性要求不高（仅用于会话分组，非安全用途）
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = "";
  for (const byte of bytes) {
    out += byte.toString(36).padStart(2, "0");
  }
  return out.slice(0, 32);
}

/**
 * 是否应完全禁用分析。
 *
 * DNT/GPC 是用户的明确表态，优先于一切业务需求 —— 此时不生成 ID、不发请求。
 */
export function isTrackingDisabled(win) {
  const nav = win && win.navigator;
  if (!nav) return true;

  if (nav.globalPrivacyControl === true) return true;
  // DNT 的历史实现分散在 navigator/window 三处，逐一检查
  const dnt = nav.doNotTrack ?? win.doNotTrack ?? nav.msDoNotTrack;
  if (dnt === "1" || dnt === "yes" || dnt === 1 || dnt === true) return true;

  try {
    if (win.localStorage && win.localStorage.getItem(OPTOUT_KEY)) return true;
  } catch (e) {
    // storage 被策略禁用 —— 不视为退出，但下游会降级为无 session 上报
  }
  return false;
}

/**
 * 取回或创建会话 ID。
 *
 * sessionStorage 不可用时返回空串 —— 上报仍会发生，只是无法串联页面。
 * 这比"存不了就不上报"更合理：聚合流量数据本身仍有价值。
 */
export function getOrCreateSessionId(win) {
  let storage;
  try {
    storage = win.sessionStorage;
    if (!storage) return "";
  } catch (e) {
    return "";
  }

  try {
    const existing = storage.getItem(SESSION_KEY);
    if (existing) return existing;
    const fresh = generateSessionId();
    storage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch (e) {
    return "";
  }
}

/** 构造上报载荷。referrer 只取站外来源 —— 站内跳转由 session 串联表达。 */
export function buildPayload(win, sessionId) {
  const loc = win.location || {};
  const doc = win.document || {};
  const referrer = doc.referrer || "";
  const isInternal = referrer && loc.host && referrer.includes(loc.host);

  return {
    page: loc.pathname || "/",
    referrer: isInternal ? "" : referrer,
    session: sessionId,
  };
}

/** 发送上报。优先 sendBeacon（页面卸载也不丢），降级 fetch keepalive。 */
export function sendPayload(win, payload) {
  const body = JSON.stringify(payload);
  const nav = win.navigator;

  try {
    if (nav && typeof nav.sendBeacon === "function") {
      const blob = new win.Blob([body], { type: "application/json" });
      if (nav.sendBeacon(ENDPOINT, blob)) return true;
    }
  } catch (e) {
    // 落到 fetch 分支
  }

  try {
    if (typeof win.fetch === "function") {
      win.fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
      return true;
    }
  } catch (e) {
    // 静默
  }
  return false;
}

/** 入口：采集当前页面一次。返回是否实际上报（供测试与调试）。 */
export function collect(win) {
  try {
    if (isTrackingDisabled(win)) return false;
    const sessionId = getOrCreateSessionId(win);
    return sendPayload(win, buildPayload(win, sessionId));
  } catch (e) {
    return false; // 分析永不破页
  }
}

export const _internals = { ENDPOINT, SESSION_KEY, OPTOUT_KEY };
