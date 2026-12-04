// maref.cc/verify 由 maref-org/maref 的 report-deploy 工作流每日发布到 gh-pages。
// 本站点不持有这些报告，在边缘透明代理，避免跨仓同步和额外凭据。
const UPSTREAM = "https://maref-org.github.io/maref/verify";

export async function onRequest(context) {
  const raw = context.params.path;
  const segments = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const path = segments.length ? segments.join("/") : "index.html";

  const upstream = await fetch(`${UPSTREAM}/${path}`, { cf: { cacheTtl: 300 } });
  if (!upstream.ok) {
    return new Response("Not Found", { status: upstream.status === 404 ? 404 : 502 });
  }

  const headers = new Headers();
  headers.set("content-type", upstream.headers.get("content-type") ?? "application/octet-stream");
  headers.set("cache-control", "public, max-age=300");
  return new Response(upstream.body, { status: 200, headers });
}
