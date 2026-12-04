import type { APIRoute } from "astro";
import { getAllPosts, FEED_UPDATED } from "../../lib/blog-posts";

const site = "https://maref.cc";

export const GET: APIRoute = async () => {
  const posts = await getAllPosts("zh");
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: "MAREF 博客 — 智能体治理",
    description:
      "关于智能体治理、多智能体安全、形式化验证和构建可信 AI 系统的思考。",
    home_page_url: `${site}/zh/blog`,
    feed_url: `${site}/zh/feed.json`,
    language: "zh",
    expired: false,
    items: posts.map((p) => ({
      id: `${site}${p.url}`,
      url: `${site}${p.url}`,
      title: p.title,
      summary: p.llmSummary ?? p.description,
      date_published: new Date(p.date).toISOString(),
      date_modified: FEED_UPDATED.toISOString(),
      authors: [{ name: p.author }],
    })),
  };

  return new Response(JSON.stringify(feed, null, 2), {
    headers: { "Content-Type": "application/feed+json; charset=utf-8" },
  });
};
