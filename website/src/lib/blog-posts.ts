// 博客 Feed 共享数据源 — RSS(feed.xml.ts) 与 JSON Feed(feed.json.ts) 的唯一事实源。
// 两源合并: ① content collection（src/content/blog/，母稿桥接，优先） ② 下方 legacy 手写数组（旧 .astro 页）
// 新文章走母稿管线（openclaw/content-drafts/ → sync-content.sh），不再改本文件。

import { getCollection } from "astro:content";

export interface BlogPost {
  title: string;
  description: string;
  url: string;
  date: string;
  author: string;
  llmSummary?: string;
}

// 合并 collection + legacy，URL 去重（collection 优先），按日期降序
export async function getAllPosts(lang: "en" | "zh"): Promise<BlogPost[]> {
  const legacy = lang === "en" ? enPosts : zhPosts;
  const entries = await getCollection(
    "blog",
    ({ data }) => data.lang === lang && !data.draft,
  );
  const fromCollection: BlogPost[] = entries.map((e) => ({
    title: e.data.title,
    description: e.data.description,
    url: `/${lang}/blog/${e.id.replace(/^(en|zh)\//, "")}`,
    date: e.data.date.toISOString().slice(0, 10),
    author: e.data.author,
    llmSummary: e.data.llm_summary,
  }));
  const seen = new Set(fromCollection.map((p) => p.url));
  return [...fromCollection, ...legacy.filter((p) => !seen.has(p.url))].sort(
    (a, b) => b.date.localeCompare(a.date),
  );
}

export const FEED_UPDATED = new Date("2026-10-03");

export const enPosts: BlogPost[] = [
  {
    title: "The Complete Guide to Agent Governance: From OWASP Top 10 to TLA+ Verification and Production Deployment",
    description:
      "The definitive long-form guide: threat landscape (OWASP Agentic Top 10), formal verification (TLA+ Gray Code FSM with 5 invariants), the eight-layer defense stack, reproducible benchmarks, compliance mapping (NIST/ISO/EU AI Act), deployment playbook, and a 20-question FAQ for AI agents.",
    url: "/en/blog/complete-guide-agent-governance",
    date: "2026-09-27",
    author: "MAREF Engineering",
  },
  {
    title: "88% of AI Agent POCs Never Reach Production — The Governance Gap Is Why",
    description:
      "IDC: 88% of AI agent POCs never reach production. Gartner: 40%+ of agentic projects abandoned by 2027. AvePoint: 88.4% of organizations had an agent-related breach. The numbers converge on one root cause — and it is not model capability.",
    url: "/en/blog/88-percent-pilots-fail",
    date: "2026-09-27",
    author: "MAREF Engineering",
  },
  {
    title: "When Your Agent Deletes Your Inbox: What the Summer Yue Incident Teaches About Context Compaction",
    description:
      "A real incident: one of the world's top AI safety directors asked her agent to clean her inbox, explicitly withholding approval. A context compaction event dropped the constraint. Hundreds of emails were deleted; typing STOP three times did nothing. Safety in the context window is safety nowhere.",
    url: "/en/blog/inbox-deleted",
    date: "2026-09-27",
    author: "MAREF Engineering",
  },
  {
    title: "When a Hallucination Cost $2.6M: Cascading Failure in Financial Agents",
    description:
      "A composite reconstruction of a documented failure pattern: one hallucinated signal cascades through five ungoverned financial agents, opening $2.6M in unauthorized trades. Based on OWASP ASI08 and Liu et al. (2026). Why runtime governance with formal verification is not optional.",
    url: "/en/blog/hallucination-cost-2-6m",
    date: "2026-09-27",
    author: "MAREF Engineering",
  },
  {
    title: "MAREF vs LangGraph vs CrewAI vs AutoGen — Governance Benchmark (2026)",
    description:
      "A 10-dimension governance benchmark comparing MAREF, LangGraph, CrewAI, and AutoGen. Includes reproducible microbenchmarks for overhead, circuit breaker performance, and safety coverage scores.",
    url: "/en/blog/maref-vs-langgraph-governance-benchmark",
    date: "2026-07-22",
    author: "MAREF Engineering",
  },
  {
    title: "Greater Bay Area AI Agent Economic Map: Five-Layer Infrastructure & Governance",
    description:
      "The endgame of the GBA AI Agent economy is not 'having the most OPCs' but being the first to build five-layer infrastructure — cognition, governance, accounting, market, and organization layers.",
    url: "/en/blog/greater-bay-ai-agent-economic-map",
    date: "2026-09-08",
    author: "MAREF Research",
  },
  {
    title: "China's Agent Industry: From Model Race to Governance Race",
    description:
      "Governance capability is replacing model capability as the core moat of the AI Agent industry — cross-validated analysis of policy, technology, and investment based on the Longgang 'LongAiQi' incident",
    url: "/en/blog/china-agent-governance-race",
    date: "2026-09-07",
    author: "MAREF Research",
  },
  {
    title: "The other MAREF: why agent governance is not reinforcement learning",
    description:
      "Search 'MAREF' and you may land on a reinforcement-learning environment. This MAREF is the Multi-Agent Recursive Evolution Framework — a formally-verified agent governance OS. Here is how to tell them apart.",
    url: "/en/blog/the-other-maref",
    date: "2026-08-21",
    author: "MAREF Engineering",
  },
  {
    title: "From Math to Machine: MAREF's Gray Code Governance State Machine",
    description:
      "Most 'safety' systems rely on promises. MAREF's governance runs on a state machine with a provable invariant: every transition changes exactly one bit, and HALT is an absorbing state that can't be escaped. Here's the math, and why it matters for production agents.",
    url: "/en/blog/gray-code-state-machine",
    date: "2026-08-15",
    author: "MAREF Engineering",
  },
  {
    title: "Defense in Depth, Eight Layers Deep: Anatomy of MAREF's Safety Stack",
    description:
      "MAREF doesn't put a single guardrail between agents and disaster — it puts eight. Inside the pipeline: input controller, file safety guard, clipboard sanitization, 19-class threat detection, a 4-tier decision tree, and an immutable audit layer.",
    url: "/en/blog/defense-in-depth-8-layers",
    date: "2026-08-15",
    author: "MAREF Engineering",
  },
  {
    title: "Tracking Agents Converge: Lyapunov-Style Monitoring for Recursive Self-Evolution",
    description:
      "Self-evolving agents need a brake. MAREF uses a Lyapunov-style stability heuristic to track — not hope — that defense improves round over round: FNR down 60%, FPR down 66.7%, with automatic saturation detection at round ~175.",
    url: "/en/blog/lyapunov-convergence",
    date: "2026-08-15",
    author: "MAREF Engineering",
  },
  {
    title: "Not 'Tested.' Verified. — Why MAREF Uses TLA+ Formal Verification",
    description:
      "Most security tools are 'tested.' MAREF's red-line invariants are verified — using TLA+ model checking, Lyapunov-style convergence monitoring, and reproducible benchmark telemetry.",
    url: "/en/blog/tla-plus-formal-verification",
    date: "2026-06-16",
    author: "MAREF Engineering",
  },
  {
    title: "OWASP Agentic Top 10: How MAREF Covers All 10 Critical Risks",
    description:
      "OWASP published the Agentic Top 10 — the definitive threat model for multi-agent systems. MAREF maps its governance controls to all 10 risks.",
    url: "/en/blog/owasp-agentic-top-10",
    date: "2026-06-16",
    author: "MAREF Engineering",
  },
  {
    title:
      "88% of Companies Already Had an AI Agent Incident — 7 Numbers That Explain the Crisis",
    description:
      "Gartner: 40% of enterprise apps will embed AI agents by 2026. 88.4% of organizations already had an AI agent-related breach (AvePoint). The numbers behind the governance gap — each sourced.",
    url: "/en/blog/88-percent-incidents",
    date: "2026-06-13",
    author: "MAREF Engineering",
  },
  {
    title: "GitHub Is Becoming a Giant AI Code Dump",
    description:
      "630M repos, half of new code is AI-written, trust dropped from 77% to 60%. CMU found 6M fake stars. AI code has 1.7x more critical bugs than human-written code.",
    url: "/en/blog/vibe-coding-crisis",
    date: "2026-06-13",
    author: "MAREF Engineering",
  },
  {
    title: "Why Agent Governance Matters in 2026",
    description:
      "Multi-agent systems are entering production. Without governance, every agent is an unmonitored vector for data leaks, hallucination propagation, and adversarial exploitation.",
    url: "/en/blog/why-agent-governance-matters-2026",
    date: "2026-06-13",
    author: "MAREF Engineering",
  },
  {
    title: "How to Choose an Agent Governance Framework — 2026 Comparison",
    description:
      "LangGraph vs CrewAI vs AutoGen vs MAREF: a buyer's guide to agent governance frameworks. Compare runtime safety, formal verification, state machines, and production readiness for multi-agent deployments.",
    url: "/en/blog/choose-agent-governance-framework",
    date: "2026-06-23",
    author: "MAREF Engineering",
  },
  {
    title: "Why Multi-Agent Systems Need Runtime Safety Guarantees — 2026 Guide",
    description:
      "Runtime safety for multi-agent AI systems: identity isolation, circuit breakers, drift detection, and blast radius control. Production patterns for preventing agent runaway and cascading failures.",
    url: "/en/blog/multi-agent-runtime-safety",
    date: "2026-06-23",
    author: "MAREF Engineering",
  },
  {
    title: "Autonomous Agent Evolution — Safe Recursive Self-Improvement for AI Systems",
    description:
      "Recursive self-evolution for AI agents: how Lyapunov-style convergence monitoring, red-blue adversarial training, and constitutional safety constraints enable autonomous improvement without runaway risk.",
    url: "/en/blog/autonomous-agent-evolution",
    date: "2026-06-23",
    author: "MAREF Engineering",
  },
  {
    title: "How to Connect MAREF to Your Agent via MCP — Step-by-Step",
    description:
      "Model Context Protocol is how Claude Code, Cursor, and Windsurf talk to tools. Here's how MAREF plugs into that loop — as both an MCP client and an MCP server — so every tool call runs through the governance layer.",
    url: "/en/blog/mcp-integration-tutorial",
    date: "2026-08-14",
    author: "MAREF Engineering",
  },
  {
    title: "Integrating LangGraph with MAREF — Protocol-Level Governance That Works Today",
    description:
      "LangGraph is the most popular graph-based agent orchestration framework. Here's how to put MAREF governance on LangGraph nodes today — over MCP and A2A — and an honest look at where the native sidecar adapter stands.",
    url: "/en/blog/langgraph-integration-tutorial",
    date: "2026-08-14",
    author: "MAREF Engineering",
  },
  {
    title: "MAREF's Performance Numbers Are Public — Here's How We Measure Them",
    description:
      "Instead of asking you to trust marketing charts, MAREF ships its SLA benchmarks in the repo. Here's every target we assert, the exact command to reproduce them, and what each number means for a production agent.",
    url: "/en/blog/performance-benchmarks-are-public",
    date: "2026-08-14",
    author: "MAREF Engineering",
  },
];

export const zhPosts: BlogPost[] = [
  {
    title: "中国Agent产业：从模型竞赛到治理竞赛",
    description:
      "治理能力正在取代模型能力，成为AI Agent产业的核心护城河——基于龙岗「龙爱企」事件的政策、技术与投资交叉验证",
    url: "/zh/blog/china-agent-governance-race",
    date: "2026-09-07",
    author: "MAREF Research",
  },
  {
    title: "大湾区 AI Agent 区域经济版图：五层基础设施与治理底座",
    description:
      "认知层、治理层、市场层与组织层的基础设施化——大湾区AI Agent经济的终局不是拥有最多OPC，而是第一个建成五层基础设施的区域",
    url: "/zh/blog/greater-bay-ai-agent-economic-map",
    date: "2026-09-08",
    author: "MAREF Research",
  },
  {
    title: "用数学证明「不会失控」：MAREF 的 Gray Code 治理状态机",
    description:
      "大多数「安全」系统靠承诺。MAREF 的治理跑在一个状态机上，有一个可证明的不变量：每次状态转换恰好改变一个比特，HALT 是不可逃逸的吸收态。看数学，以及它对生产智能体的意义。",
    url: "/zh/blog/gray-code-state-machine",
    date: "2026-08-15",
    author: "MAREF Engineering",
  },
  {
    title: "纵深防御，八层深：MAREF 安全栈解剖",
    description:
      "MAREF 不在智能体和灾难之间放一道护栏，而是放八道。走进流水线内部：输入控制器、文件安全守卫、剪贴板消毒、19 类威胁检测、四级决策树、不可变审计层。",
    url: "/zh/blog/defense-in-depth-8-layers",
    date: "2026-08-15",
    author: "MAREF Engineering",
  },
  {
    title: "跟踪智能体收敛：递归自演进的 Lyapunov 式监控",
    description:
      "自进化智能体需要刹车。MAREF 用 Lyapunov 式稳定性启发式跟踪——不是期望——防御逐轮变好：FNR 降 60%、FPR 降 66.7%，并在第 ~175 轮自动检测到饱和。",
    url: "/zh/blog/lyapunov-convergence",
    date: "2026-08-15",
    author: "MAREF Engineering",
  },
  {
    title: "不是「测过」，是「验过」——为什么 MAREF 用 TLA+ 形式化验证",
    description:
      "大多数安全工具是「测过」的。MAREF 的红线不变量是「验过」的——使用 TLA+ 模型检验、Lyapunov 式收敛监控和可复现的基准遥测。",
    url: "/zh/blog/tla-plus-formal-verification",
    date: "2026-06-16",
    author: "MAREF Engineering",
  },
  {
    title: "OWASP Agentic Top 10：MAREF 如何覆盖全部 10 项关键风险",
    description:
      "OWASP 发布了 Agentic Top 10——多智能体系统的权威威胁模型。MAREF 是首个覆盖全部 10 项风险的开源框架。",
    url: "/zh/blog/owasp-agentic-top-10",
    date: "2026-06-16",
    author: "MAREF Engineering",
  },
  {
    title: "88% 的公司已经翻车了——关于 AI Agent 安全的 7 个数字真相",
    description:
      "Gartner 预测 2026 年 40% 的企业应用将嵌入 AI Agent；AvePoint 调查显示 88.4% 的企业已有过 AI Agent 相关安全事件。",
    url: "/zh/blog/88-percent-incidents",
    date: "2026-06-13",
    author: "MAREF Engineering",
  },
  {
    title: "GitHub 正在变成一个巨型 AI 代码垃圾场",
    description:
      "6.3 亿仓库，一半新代码是 AI 写的，信任度从 77% 跌到 60%。CMU 挖出 600 万假 star，AI 代码严重问题是人工的 1.7 倍。",
    url: "/zh/blog/vibe-coding-crisis",
    date: "2026-06-13",
    author: "MAREF Engineering",
  },
  {
    title: "为什么智能体治理在 2026 年至关重要",
    description:
      "多智能体系统正在进入生产环境。没有治理，每个智能体都是数据泄露、幻觉传播和对抗性利用的未监控向量。",
    url: "/zh/blog/why-agent-governance-matters-2026",
    date: "2026-06-13",
    author: "MAREF Engineering",
  },
  {
    title: "自主智能体进化 —— AI 系统的安全递归自改进",
    description:
      "AI 智能体的递归自演进：Lyapunov 式收敛监控、红蓝对抗训练与宪法式安全约束，如何实现无失控风险的自主改进。",
    url: "/zh/blog/autonomous-agent-evolution",
    date: "2026-06-23",
    author: "MAREF Engineering",
  },
  {
    title: "如何选择 Agent 治理框架 — 2026 对比",
    description:
      "LangGraph vs CrewAI vs AutoGen vs MAREF：Agent 治理框架采购指南。对比多智能体部署中的运行时安全、形式化验证、状态机与生产就绪度。",
    url: "/zh/blog/choose-agent-governance-framework",
    date: "2026-06-23",
    author: "MAREF Engineering",
  },
  {
    title: "为什么多 Agent 系统需要运行时安全保证 — 2026 指南",
    description:
      "多 Agent AI 系统的运行时安全：身份隔离、熔断器、漂移检测与爆炸半径控制。防止 Agent 失控与级联故障的生产级模式。",
    url: "/zh/blog/multi-agent-runtime-safety",
    date: "2026-06-23",
    author: "MAREF Engineering",
  },
  {
    title: "如何通过 MCP 把 MAREF 接入你的 Agent —— 分步教程",
    description:
      "Model Context Protocol（MCP）是 Claude Code、Cursor、Windsurf 调用工具的标准协议。本文展示 MAREF 如何嵌入这条链路——同时作为 MCP client 和 MCP server——让每一次工具调用都经过治理层。",
    url: "/zh/blog/mcp-integration-tutorial",
    date: "2026-08-14",
    author: "MAREF Engineering",
  },
  {
    title: "LangGraph 集成 MAREF：今天就能用的协议级治理",
    description:
      "LangGraph 是最流行的基于图结构的 Agent 编排框架。本文展示如何通过 MCP 和 A2A 在今天就把 MAREF 治理放在 LangGraph 节点上——并如实说明原生 sidecar 适配器的进展。",
    url: "/zh/blog/langgraph-integration-tutorial",
    date: "2026-08-14",
    author: "MAREF Engineering",
  },
  {
    title: "MAREF 的性能数字是公开的 —— 我们这样测量",
    description:
      "我们不要求你相信营销图表——MAREF 把 SLA 基准直接放在代码库里。本文列出我们断言的每一项指标、复现它们的准确命令，以及每个数字对生产 Agent 意味着什么。",
    url: "/zh/blog/performance-benchmarks-are-public",
    date: "2026-08-14",
    author: "MAREF Engineering",
  },
];
