import type { APIRoute } from "astro";
import { getAllPosts, FEED_UPDATED } from "../../lib/blog-posts";

const site = "https://maref.cc";
const updated = FEED_UPDATED.toUTCString();


export const GET: APIRoute = async () => {
  const posts = await getAllPosts("en");
  const items = posts
    .map(
      (p) => `
    <item>
      <title><![CDATA[${p.title}]]></title>
      <description><![CDATA[${p.description}]]></description>
      <link>${site}${p.url}</link>
      <guid isPermaLink="true">${site}${p.url}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <author>${p.author}</author>
    </item>`
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>MAREF Blog — Agent Governance</title>
    <description>Thoughts on agent governance, multi-agent security, formal verification, and building trustworthy AI systems.</description>
    <link>${site}/en/blog</link>
    <language>en</language>
    <lastBuildDate>${updated}</lastBuildDate>
    <atom:link href="${site}/en/feed.xml" rel="self" type="application/rss+xml"/>
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
