// 内容集合配置 — blog 集合是"母稿 → 官网"的落点（叙事生成线 L3 机器渠道）
// 母稿来源: openclaw/content-drafts/（status: approved 经 scripts/sync-content.sh 桥接）
// 说明: 当前线上博客均为静态 .astro 页面（src/pages/{en,zh}/blog/），
// 母稿管线尚未有 approved 稿落盘，故 src/content/blog/ 为空（仅占位）；
// getAllPosts 会回退到 src/lib/blog-posts.ts 的 legacy 数组作为 feed 数据源。
// schema 与母稿 frontmatter 对齐（docs/maref-narrative-pipeline-plan-v1.md §2 设计纪律 2/3）
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    author: z.string().default("MAREF Engineering"),
    lang: z.enum(["en", "zh"]),
    llm_summary: z.string().optional(),
    canonical: z.string().optional(),
    tags: z.array(z.string()).default([]),
    // 数字出处强制字段：每个统计数字一条（claim + evidence），构建期可见
    sources: z
      .array(z.object({ claim: z.string(), evidence: z.string() }))
      .default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
