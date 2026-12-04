// maref-analytics — lightweight self-hosted analytics for maref.cc
// Routed at https://maref.cc/api/* (via Cloudflare Worker)

import { classifyOrg, normalizeOrgName } from "./org-classify.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // POST /api/collect — receive pageview beacon
    if (request.method === "POST" && path === "/api/collect") {
      try {
        const data = await request.json();
        await savePageview(env.DB, data, request);
        return new Response(null, { status: 204, headers: corsHeaders });
      } catch (e) {
        return new Response("error", { status: 400 });
      }
    }

    // GET /api/health — health check
    if (request.method === "GET" && path === "/api/health") {
      return new Response("OK", { status: 200 });
    }

    return new Response("Not found", { status: 404 });
  },
};

// Session ids are client-supplied, so they are untrusted input. Reject anything
// outside a conservative allowlist instead of writing it to D1.
const SESSION_MAX_LENGTH = 64;
const SESSION_PATTERN = /^[A-Za-z0-9_-]+$/;

export function normalizeSession(raw) {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (!value || value.length > SESSION_MAX_LENGTH) return "";
  if (!SESSION_PATTERN.test(value)) return "";
  return value;
}

export async function savePageview(db, data, request) {
  const cf = request.cf || {};
  const { page = "/", referrer = "", ua = "", session = "" } = data;
  const uaHeader = request.headers.get("User-Agent") || ua;

  // 组织归属只用请求侧已有信号（Cloudflare ASN），不新增客户端探测。
  const asOrg = normalizeOrgName(cf.asOrganization);
  const asn = Number.isInteger(cf.asn) ? cf.asn : 0;

  const pageview = {
    time: Date.now(),
    page,
    referrer,
    ua: uaHeader,
    country: cf.country || "unknown",
    city: cf.city || "",
    region: cf.region || "",
    tz: cf.timezone || "",
    // Invalid session ids degrade to '' rather than failing the request —
    // analytics must never break the page (see catch below).
    session: normalizeSession(session),
    as_org: asOrg,
    asn,
    org_kind: classifyOrg(asOrg, referrer),
  };

  if (!db) return;

  try {
    await db.prepare(
      "INSERT INTO pageviews (time, page, referrer, ua, country, city, region, tz, session, as_org, asn, org_kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      pageview.time, pageview.page, pageview.referrer, pageview.ua,
      pageview.country, pageview.city, pageview.region, pageview.tz,
      pageview.session, pageview.as_org, pageview.asn, pageview.org_kind
    ).run();
  } catch (e) {
    // Analytics errors never break the page
  }
}
