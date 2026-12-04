import type { APIRoute } from "astro";
import { getAllPosts, FEED_UPDATED } from "../../lib/blog-posts";

const site = "https://maref.cc";

export const GET: APIRoute = async () => {
  const posts = await getAllPosts("en");
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: "MAREF Blog — Agent Governance",
    description:
      "Thoughts on agent governance, multi-agent security, formal verification, and building trustworthy AI systems.",
    home_page_url: `${site}/en/blog`,
    feed_url: `${site}/en/feed.json`,
    language: "en",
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
