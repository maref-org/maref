// maref.cc 邮件订阅入口（Cloudflare Pages Function）。
//
// 首选 Buttondown：保留其默认双重确认（不传 type=regular），由 Buttondown
// 负责确认邮件、退订与归档。未配置任何后端时返回 503，绝不假装订阅成功。
// NEWSLETTER_WEBHOOK_URL 作为可选兜底（未来换 Listmonk/自建时用）。

interface Env {
  BUTTONDOWN_API_KEY?: string;
  NEWSLETTER_WEBHOOK_URL?: string;
}

const BUTTONDOWN_API = "https://api.buttondown.com/v1/subscribers";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function readFields(request: Request): Promise<{ email: string; website: string }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json()) as { email?: unknown; website?: unknown };
    return { email: String(body.email ?? "").trim(), website: String(body.website ?? "").trim() };
  }
  const form = await request.formData();
  return {
    email: String(form.get("email") ?? "").trim(),
    website: String(form.get("website") ?? "").trim(),
  };
}

function clientIp(request: Request): string | undefined {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf;
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : undefined;
}

async function subscribeButtondown(
  email: string,
  ip: string | undefined,
  apiKey: string,
): Promise<Response> {
  try {
    const upstream = await fetch(BUTTONDOWN_API, {
      method: "POST",
      headers: {
        authorization: `Token ${apiKey}`,
        "content-type": "application/json",
      },
      // 不传 type：保持 Buttondown 默认 unactivated + 双重确认。
      body: JSON.stringify({
        email_address: email,
        tags: ["maref.cc"],
        ...(ip ? { ip_address: ip } : {}),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (upstream.ok) {
      return json({ ok: true }, 202);
    }
    // 400/409：已存在或数据冲突。按幂等成功处理，避免邮箱枚举。
    if (upstream.status === 400 || upstream.status === 409) {
      return json({ ok: true }, 202);
    }
    if (upstream.status === 429) {
      return json({ ok: false, error: "rate_limited" }, 429);
    }
    return json({ ok: false, error: "upstream_error" }, 502);
  } catch {
    return json({ ok: false, error: "upstream_error" }, 502);
  }
}

export const onRequestPost = async (context: { request: Request; env: Env }): Promise<Response> => {
  let fields: { email: string; website: string };
  try {
    fields = await readFields(context.request);
  } catch {
    return json({ ok: false, error: "invalid_request" }, 400);
  }

  // 蜜罐字段：真人看不到，机器人常填。
  if (fields.website) {
    return json({ ok: true }, 202);
  }
  if (!fields.email || fields.email.length > 254 || !EMAIL_RE.test(fields.email)) {
    return json({ ok: false, error: "invalid_email" }, 400);
  }

  const ip = clientIp(context.request);
  if (context.env.BUTTONDOWN_API_KEY) {
    return subscribeButtondown(fields.email, ip, context.env.BUTTONDOWN_API_KEY);
  }

  const endpoint = context.env.NEWSLETTER_WEBHOOK_URL;
  if (!endpoint) {
    return json({ ok: false, error: "not_configured" }, 503);
  }

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: fields.email, source: "maref.cc" }),
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) {
      return json({ ok: false, error: "upstream_error" }, 502);
    }
  } catch {
    return json({ ok: false, error: "upstream_error" }, 502);
  }

  return json({ ok: true }, 202);
};
