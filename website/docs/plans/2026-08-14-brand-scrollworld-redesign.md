# MAREF 官网设计改版大纲 — 品牌回归 + 沉浸滚动叙事 + 全站统一

> **阶段**: design（本文件为设计交付物，不含实现代码）
> **版本**: v0.3（内容上位 + 全站 LLM 预埋 + 视频系列化 + 动画先行交付）
> **日期**: 2026-08-14
> **上位参考**: `WEBSITE_SPEC.md` 第 2 章品牌视觉系统 / `maref.cc-网站素材研究报告.md` / `design-taste-frontend`（反 AI 味）/ `gsap-scrolltrigger` / **`maref-org/maref` 公开仓库（内容唯一事实源）**
> **用户决策**: ① 严格回归品牌视觉系统规范 ② 沉浸全页滚动叙事 ③ 全站统一 ④ 同意引入 gsap 依赖 ⑤ **内容上位 = MAREF GitHub 仓库** ⑥ **全站预埋 LLM/Agent 可读内容（人类无感）** ⑦ **视频内容新增先中文、系列内容布局** ⑧ **动画先行制作确认，再进入页面设计** ⑨ **动画效果用 scroll-world（GSAP ScrollTrigger）制作** ⑩ **所有设计阶段操作禁止推送到生产环境**

---

## 1. Design Read（一行设计判断）

> **Reading this as**: 深色技术安全产品官网（B2B 技术采购者与 AI/LLM 检索器双受众），以工程可信、精密、克制的语言，严格回归品牌科技蓝视觉系统，采用 GSAP ScrollTrigger 沉浸滚动叙事，全站统一。

**三旋钮设定**（覆盖 baseline 8/6/4）：

| 旋钮 | 值 | 依据 |
|------|-----|------|
| DESIGN_VARIANCE | **7** | 打破全居中对称，引入非对称 split hero、横向叙事、时间线，但保持工程秩序 |
| MOTION_INTENSITY | **8** | 用户选「沉浸全页滚动叙事」：pinned sections、scrub 曲线、横向平移 |
| VISUAL_DENSITY | **4** | 技术数据密度：留白充足 + 数据可视化 + 代码块，非仪表盘拥挤 |

---

## 2. 品牌视觉系统回归（推翻 Auros teal）

当前 Auros 深海 teal（`#012624`）已偏离 WEBSITE_SPEC 规范。**全面切换回品牌规范**：

### 2.1 色彩体系（`src/styles/global.css` @theme 全量替换）

| Token | Auros 现值 | 品牌规范值 | 用途 |
|-------|-----------|-----------|------|
| bg-primary | `#012624` | `#0a0a0b` | 页面背景（深黑，非纯黑） |
| bg-secondary / trench | `#011d1c` | `#18181b` | 卡片/区块 |
| bg-tertiary / reef | `#003734` | `#27272a` | hover/强调背景 |
| bg-code | `#011d1c` | `#1a1b1e` | 代码块 |
| accent-blue | `#00827c`（teal） | `#3b82f6` | 主 CTA / 链接 / 主强调 |
| accent-cyan | `#cbfffc` | `#06b6d4` | 功能卡片点缀 / 次强调 |
| accent-green | `#00827c` | `#10b981` | 仅安全/通过/信任 |
| accent-red | `#ef9a9a` | `#ef4444` | 仅危险/攻击/阻断 |
| accent-amber | `#ffe082` | `#f59e0b` | 警告 |
| text-primary | `#ffffff` | `#fafafa` | 正文 |
| text-secondary | `#bbc7c6` | `#a1a1aa` | 辅助文字 |
| text-muted | `#8a9a98` | `#71717a` | 弱化文字 |
| border | `#1a3a38` | `#27272a` | 边框 |

**移除**: Auros 极光渐变（`--gradient-aurora`）、`lilac-wisp`、`twilight-gradient`、冰白 `#edfffe`、`snow-sheet` 纯白语义 → 以品牌规范 `#fafafa` 取代。删除 `--surface-*`（abyss/trench/reef）语义，统一为 `--color-*`。

**保留**: 深色主题优先（WEBSITE_SPEC 3.3）；`--gradient-current` 改为品牌蓝→青绿 `linear-gradient(90deg, #3b82f6, #06b6d4)`。

**light-theme 决策**: 品牌规范 3.3「亮色模式非必需」，全站锁定暗色。移除 `BaseLayout` 主题恢复脚本与 NavBar theme-toggle（NavBar 中已残留一个未移除的 toggle，一并清理）。

### 2.2 字体

- `--font-matter`（Inter）保留为 UI/展示字体，**增加 Inter 900** 用于 display 大标题（品牌 hero 层级）。
- `JetBrains Mono` 保留为代码/数据/eyebrow 字体。
- 字号阶梯按 WEBSITE_SPEC 2.3：Hero `clamp(2.5rem,6vw,4.5rem)`/700、h2 `clamp(1.5rem,3vw,2.25rem)`/600、正文 `clamp(0.9375rem,1vw,1.0625rem)`。当前 86px display 降为品牌合理值。

### 2.3 形状与圆角（Shape Consistency Lock）

统一为一套圆角系统：**卡片 12px、按钮 8px、输入 6px、胶囊 9999px（仅语言切换/状态）**。修正当前「卡片 16px + 按钮 6px」的混用。删除 `--radius-tags`/`--radius-cards`/`--radius-buttons` 三套并存，改语义 token。

---

## 3. 信息架构（全站统一）— v0.2 定案

### 3.1 导航重构（NavBar）— 已定案

**现状问题**: 12 个链接（Features/Compliance/Compare/Docs/How It Works/Free/Community/Integrations/Blog/FAQ/About/GitHub）严重超载，违反「单行导航 ≤80px」硬规则；且 **Videos 栏目无入口**。

**定案方案（URL 一律不变，仅重组可见导航）**:

```
左侧: MAREF logo
主导航: Features ▾ · How It Works · Docs · Blog · Videos · Community
右侧: 语言切换 · GitHub 外链图标 · 主 CTA「Get Started」→ /en/docs/quickstart/
```

- **Features 下拉收纳**: 悬停下拉子项 = Governance / Defense / Evolution / Cryptography（对应 `/features/*` 4 页，DocLayout 侧边栏已具备此分组）
- **Videos 回归**: 主导航显式加入「Videos」→ `/en/video/`（16 个视频已存在，此前无入口导致栏目"消失"，需修复）
- **页脚「More」分组**: Compare / Compliance / Integrations / Free / FAQ / About（URL 保留，二级入口）
- **GitHub**: 主导航独立外链图标按钮（不占文本链接位）

### 3.2 首页叙事线（13 区块 → 6 章节）

首页当前 13 个区块存在布局重复。**重构为 6 个叙事章节**，布局家族各不相同：

| 章节 | 叙事 | 布局家族 | 滚动手法 |
|------|------|---------|---------|
| C0 Hero | 定位 + 主 CTA | 非对称 split（左文右图） | 开场 pin，文本上移淡出 |
| C1 问题 | 真实事故 → 行业危机 | 横向平移时间线 | **Horizontal-Pan**（3 起事故卡片） |
| C2 答案 | 治理状态机（10 态 FSM） | 竖向 sticky-stack | **Sticky-Stack**（状态逐层堆叠） |
| C3 防御 | 8 层纵深防御 | 纵向穿透动画 | pinned 攻击逐层穿透 |
| C4 证据 | 收敛曲线 + 竞品对比 | 数据可视化 + 对比表 | scrub 曲线 / reveal 表格 |
| C5 行动 | 快速开始 + 生态 + 视频预告 + CTA | 分裂式终章 | 滚动汇聚 |

> C5 新增「视频预告」卡：展示中文代表视频（S1 `MAREF原理动画-90秒` 或 `maref-intro-zh-x.mp4`）自动播放缩略 + 链接到 `/zh/video/` 完整系列库（中文先行，英文待产出）。

### 3.3 全站布局统一

- `BaseLayout`: 保留全部 SEO/GEO schema（Organization/SoftwareApplication/FAQPage/WebSite），移除 light-theme 脚本。
- `NavBar`: 单一实现，全布局共用（当前已共用，仅重构样式与链接组）。
- `DocLayout`/`BlogLayout`: 侧边栏、面包屑、代码块、正文排版统一到品牌 token 与字体阶梯；标题层级 h1→h2→h3 语义化。
- 页脚: 统一品牌蓝描边、深黑背景、功能分组（含 Videos 与 More 组）。

### 3.4 内容上位 = MAREF GitHub 仓库（唯一事实源）— v0.3 新增

> **原则**: 官网任何能力/数字/特性声明，必须能在 `maref-org/maref` 仓库（`README.md` / `docs/` / 源码 / 测试）中找到对应物。官网是仓库的**叙述化投影**，不是独立事实源。防漂移：禁止「官网吹、仓库没有」的能力。

**已核查事实（2026-08-14）**:

| 官网声明 | 仓库对应物 | 状态 |
|---------|-----------|------|
| TLA+ model-checked FSM / Gray Code 10 态 | `src/maref/recursive/safety_gate_v2.py` + `tla/` 形式化目录 | ✅ 有源码 |
| OWASP Agentic Top 10 覆盖 10/10 | `docs/` 安全文档 + 测试 | ✅ 有文档 |
| Ed25519 身份 / SM2/SM3/SM4-GCM | `src/maref/crypto/` | ✅ 有源码 |
| 递归自演进 Self-* 八组件 | `src/maref/recursive/` | ✅ 有源码 |
| **LLM 可读性（`.github/llms.txt`）** | 在 `docs/llm-agent-readability` 分支，**未合并到 dev/main** | ⚠️ **官网领先仓库** → 本轮需向仓库回推 |
| **AutoGen 适配器** | 已发布；LangGraph 适配器「specified but not merged」 | ⚠️ 已诚实标注 |

**落地规则**（写稿与改版时强制执行）:
1. 首页/功能页/学习页每个关键声明附 `source` 锚点（仓库路径或 docs 路径），用于产出验收「步骤 1 追问结论来源」。
2. 新写内容先查仓库，仓库无对应物 → 不写，或先给仓库 PR 补上（本次将 `.github/llms.txt` 与官网 llms.txt 对齐回推仓库）。
3. 仓库文档已更新（如自适应器状态）→ 官网同步改；官网格式（llms.txt）仓库没有 → 以仓库分支 PR 形式回推，保证**官网 ≤ 仓库**。

### 3.5 全站 LLM/Agent 可读预埋（人类无感）— v0.3 新增

> **目标**: 每个页面不仅对浏览器/搜索引擎友好，也对 LLM 与 Agent 爬虫友好——不改变任何人类可见文案与阅读节奏。

**现状（已具备，保留）**:
- `public/llms.txt` + `llms-zh.txt`（站点级 Agent 入口，含 OWASP 覆盖/学习页/核心功能锚点）✅
- 全站 JSON-LD: Organization / SoftwareApplication / FAQPage / WebSite / Article / BreadcrumbList ✅

**改版增强（全站预埋矩阵）**:

| 埋点层 | 实现 | 人类视觉影响 |
|--------|------|------------|
| **站点级** | `llms.txt` 更新为「官网 = 仓库叙述投影」+ 指向仓库 README/docs；新增 `llms-full.txt`（全量正文快照，可选） | 无（外部文件） |
| **页面级** | 每页 `<head>` 追加 `application/ld+json`（SoftwareApplication/FAQPage 已有）+ `meta[name=description]` 复核 ≤160 字符 + OG 复核 | 无（head 内） |
| **视频页** | 新增 `VideoObject` / `VideoGameClip` JSON-LD（每个视频 title/desc/url/duration/uploadDate/thumbnail）+ 系列聚合 `Collection` | 无（head 内） |
| **叙事区块** | 滚动叙事区**必须是可见 HTML 文本**（非 canvas/图片）——LLM 可直接抓取 C0-C5 全文；每章节 h2 首句满足 Princeton GEO 4 规则 | 人类正常阅读 |
| **结构化锚点** | 关键段落用 `aria-label`/`data-concept="..."`/语义 `<dl><dt><dd>` 补概念关系（如「TLA+」→「model-checked」→「safety_gate_v2.py」） | 无（属性/语义标签） |
| **站内导航** | 每页侧边栏 + 页脚 = Agent 的「邻接链接图」，配合 llms.txt 已列锚点 | 无（正常导航） |
| **可访问性兜底** | 叙事区 `noscript`/静态回退完整内容 + `prefers-reduced-motion` 降级 | 无 |

**验收**: 用 `curl`/无头浏览器抓取每页渲染后 HTML，grep 关键概念（TLA+/Gray Code/Lyapunov/8 层防御）在 **可见文本区** 命中（非仅 head），且视觉无变化。

---

## 4. 技术动画化分析（降低认知门槛）— v0.2 新增

> **动机原则**（design-taste-frontend 5）：每个动画必须能用一句话说清「它降低了什么认知门槛」。动画只服务"把抽象概念变成可视过程"，不做装饰。

### 4.1 认知门槛 × 动画价值矩阵

优先级 = 认知门槛高（抽象/多步骤/术语密集） × 动画价值高（可形象化为过程/状态/对比）：

| 优先级 | 技术 | 认知门槛 | 动画怎么做 | 降低的门槛 | 落点页面 |
|--------|------|---------|-----------|-----------|---------|
| **P0** | TLA+ 模型检查 | 极高 | 状态空间中非法路径 → 不变量被违反 → 红点标注 → 系统阻止该路径 | "形式化验证"从术语变成"系统自动巡查所有可能状态" | how-it-works + learn/agent-governance |
| **P0** | Gray Code 10 态 FSM | 高 | 状态灯 4-bit 逐位跳转（汉明距离=1 可见），进入 HALT 全红吸收 | "为什么状态机是安全的" | 首页 C2 + features/governance |
| **P0** | 递归自演进 + Lyapunov 收敛 | 高 | C1→C2→C3 循环，收敛曲线从剧烈抖动到平滑，指数指示 | "自改进如何被约束为收敛而非失控" | 首页 C4 + features/evolution |
| **P1** | 8 层纵深防御 | 中高 | 攻击箭头逐层穿透，第 5 层拦截爆炸消散 | "纵深防御"从安全术语变成可见攻防过程 | 首页 C3 + features/defense |
| **P1** | 四级安全决策树 | 中 | 操作流经 Rule→Mode→SafetyGate→User 四节点，绿/红路径 | "常规自动化 + 边缘升级人工"的层级 | features/governance |
| **P1** | 电路熔断器 | 中 | 3 连败 → HALT 吸收态 → 30s 冷却 → 恢复 | "自动化安全如何在故障时自动断电" | features/governance + how-it-works |
| **P2** | 零信任身份 + Ed25519 签名 | 高 | 每 agent 生成身份卡 → 操作签名 → 验证链 | "为什么每个 agent 有独立身份" | features/cryptography + how-it-works |
| **P2** | Merkle 审计链 | 高 | 操作哈希 → 聚合进树 → 联邦根 → 离线验证 | "不可篡改"如何实现 | features/cryptography |
| **P2** | 红蓝对抗演进 | 中 | 攻击回合（R3）vs 防御回合（B2），分数变化 | "自演进如何被对抗测试" | features/evolution |
| **P2** | 国密 SM4-GCM | 中 | 明文→认证加密→密文→解密验证流程 | "国密支持"的实际效果 | features/cryptography |
| **P3** | LoRA/本体漂移检测 | 极高 | 两分布随训练逐渐偏离 → 三重散度告警 | "漂移检测"具象化 | features/evolution |
| **P3** | 六层架构 drill-down | 低中 | 分层展开，滚动高亮当前层 | "MAREF 在技术栈中的位置" | how-it-works |
| **P3** | SubAgent 上下文隔离 | 中 | 分支创建/隔离/合并（Git Worktree 式） | "如何防止一个 agent 连坐" | how-it-works |
| **P3** | 治理全流程 | 中 | identity → permission → audit 时序 | "一次治理决策的生命周期" | how-it-works |

### 4.2 动画密度控制

- 每页 ≤ 3 个动画区域（WEBSITE_SPEC 5.1）。
- 首页叙事（GSAP）负责 C0-C5 的 5 个核心动画；features/learn/how-it-works 页用轻量 reveal + 单页 ≤3 个专注动画。
- 动画库分工：
  - **GSAP ScrollTrigger**（已批准）→ 首页沉浸叙事 + 架构 drill-down
  - **Motion / AnimateInView**（现有）→ features 页轻量入场/卡片 reveal
  - **d3**（现有）→ 收敛曲线、FSM 状态灯、决策树、漂移分布图
  - **Three.js**（按需加载，可选）→ 六层架构 3D 展开（若性能允许）
- 只 animate `transform`/`opacity`；`prefers-reduced-motion` 下全部降级为静态完整内容。

---

## 5. 首页沉浸滚动叙事剧本（scroll-world）

> 每个 moment 附动机（一句话"它传达了什么"）。

### C0 Hero — 开场（pin）
- 非对称 split：左 55% 文案（品牌定位 h1 + 20 词以内副标题 + 1 主 CTA + 1 次 CTA），右 45% 品牌 hero 视觉（重构 `hero-main.svg` 为科技蓝配色）。
- **移除 hero 内 trust items**（3 条 trust line → 移到下方独立信任条）。
- 滚动触发：hero 文本 `opacity 0 / y -40`，背景网格线浮现。动机：进入叙事前完成品牌声明。

### C1 问题 — 横向平移（Horizontal-Pan）
- 三起真实事故卡片（AI 删邮件 / 漏洞赏金被垃圾刷爆 / 45% AI 代码带漏洞），横向排布，垂直滚动驱动横向平移。
- 数据点均来自已核实的公开研究（GEO 规则 1-2：引用来源 + 具体数字）。动机：把「危机」变成可横向走过的时间线。

### C2 答案 — 状态机 Sticky-Stack
- 10 态 Gray Code FSM 卡片逐张 sticky 堆叠，滚动时上一张缩放/退场，下一张 pin 顶。
- 每张状态卡：状态名 + 二进制 + 熵 + 一句行为描述（来自素材报告 4.1 表）。动机：治理不是抽象的——每一步都是可验证的状态转移。

### C3 防御 — 纵向穿透（pinned）
- 攻击箭头在滚动中逐层穿过 8 层防御，在第 5 层（DesktopSafetyGateV2）处被拦截消散。
- 动机：用「攻击被拦截」的物理过程建立安全可信，而非口号。

### C4 证据 — 收敛曲线 scrub + 竞品表
- 收敛曲线（d3 SVG）随滚动从抖动绘制到平滑（Lyapunov 风格收敛监测）。
- 竞品对比表逐行 reveal，MAREF 列科技蓝高亮。动机：用数据证明，用对比定位。

### C5 行动 — 终章
- 快速开始代码块（`pip install maref`）、生态链接（MCP/A2A/适配器）、**视频预告卡（链接到 /video/）**、三 CTA（Docs / GitHub Star / Community）。
- 滚动汇聚收束。动机：把叙事转化为行动。

### 降级与性能
- 全部 pinned/scrub 只在 `prefers-reduced-motion: no-preference` 下启用；`reduce` 时退化为静态布局（内容完整可读）。
- 移动端（<768px）所有横向平移/堆叠降级为纵向自然流，内容不丢失。

---

## 6. 组件改造清单（design-taste-frontend 对齐）

| 组件 | 现状问题 | 改造 |
|------|---------|------|
| Hero | 居中、subtitle>20 词、6 文本元素、hero 内 trust items | 非对称 split；subtitle ≤20 词；文本元素 ≤4；trust 移到下方 |
| 卡片组 | 16px 圆角、纯文字白卡、多卡片无视觉变化 | 12px 圆角 + 品牌蓝边框；至少 2-3 格有渐变/图/数据可视化（Bento Diversity） |
| 按钮 | 6px、teal 渐变 | 科技蓝主按钮 + 蓝青幽灵描边；按钮文字单行；CTA 意图去重 |
| Eyebrow | 几乎每 section 都有（超限） | 全页 ≤ ceil(章节数/3) 个；删除 section 编号式 eyebrow |
| 数据可视化 | Auros 色 | d3 配色迁移到品牌蓝/绿/红语义色 |
| 竞品对比表 | 行间全 `border-b` | 分组稀疏分隔，MAREF 列科技蓝强调 |
| 代码块 | Auros 底色 | 品牌 `--color-bg-code`；含真实 API 片段（沿用已修正的真实代码） |
| VideoShowcase | 首页有但无视频库入口 | 升级为视频预告 + 跳转 /video/ 完整库 |
| Footer | 简单 | 深黑 + 蓝描边 + 功能分组（含 Videos/More） |

**硬规则自查（实施时执行）**: 全页零 em-dash `—`；一页一 accent 色系；圆角一系统；无 `div` 拼假截图；导航单行；无装饰状态点。

---

## 7. 技术实现方案 — v0.2 更新

### 7.1 滚动叙事技术选型 — GSAP 已批准

| 用途 | 方案 | 状态 |
|------|------|------|
| 首页沉浸叙事（pin/scrub/横向平移/堆叠） | **GSAP + ScrollTrigger**（`gsap` 依赖，@gsap/react 可选） | ✅ 用户已批准引入 |
| features/learn 页轻量 reveal | Motion 或现有 `AnimateInView.tsx` | 现有 |
| 数据图表（收敛曲线/FSM/决策树） | d3（现有） | 现有 |
| 架构 3D（可选） | Three.js 按需（`client:visible`） | 按需 |

- `pnpm add gsap`（如需 React 封装 `@gsap/react`）。
- 沉浸叙事组件全部隔离为 Client leaf（React Island `client:load`），`useEffect` 严格 cleanup（gsap.context + revert）。

### 7.2 主题与样式
- `global.css` @theme token 全量替换（§2.1）。
- Tailwind v4 语义色工具类随 token 自动生效（`text-brand-accent-blue` 等引用名保留，值切换）。
- 新增 `display` 字体字重（Inter 900）与叙事组件专用 class。

---

## 8. 视频栏目重建 — 系列内容布局 + 中文先行 — v0.3 重写

### 8.1 现状问题
1. `/en/video/` 与 `/zh/video/` 页面存在但**导航/页脚均无入口** → 用户视角"栏目消失"。
2. 视频页是 **16 个平铺 grid**，无系列分组 → 无法体现"系列内容"。
3. **素材源** `ip-kingdom/review/过审/videos` 有**新增中文素材未进官网**：`MAREF原理动画-90秒.mp4`（08-12）、`cmp_e_video.mp4`（08-13）、`maref_intro_60s_zh_nowm.mp4`、`MAREF技术口播-横屏版.mp4`、E01-E07 社媒系列目录（含 `manifest.json`：series/episode/title/segments/data_sources）、E07-Agent 科普多平台变体（B站知乎横屏 / 小红书抖音竖版×色系）。

### 8.2 系列布局（人类可见）+ 数据源

视频页改为 **「系列 + 集」两级布局**，每系列有标题/一句话定位/集数徽标；系列内视频卡片。数据从**素材源 `manifest.json` 派生**（series/episode/title/data_sources 字段直接可用），人工校对后写入 `video.astro` 数据或抽为 `src/data/videos.ts`。

**系列结构（中文先行，英文占位待产出）**:

| 系列 | 收录 | 素材源 | 状态 |
|------|------|--------|------|
| **S1 产品介绍** | 完整产品介绍、快速了解、90 秒原理动画、60 秒 intros | `maref-intro-zh-x.mp4` / `maref-v9-final.mp4` / `MAREF原理动画-90秒.mp4` / `maref_intro_60s_zh_nowm.mp4` / `MAREF介绍视频.mp4` | ✅ 素材齐 |
| **S2 事故警示（社媒系列）** | E01 智能体元年 / E02 删库事件 / E03 静默失败 / E04 三部委定调 / E05 全球监管 / E06 生产治理 / E07 书房夜话·军备竞赛 | 素材源 `E01-智能体元年/`…`E07-书房夜话-军备竞赛/`（各含 manifest.json + 竖版 mp4） | ✅ 素材齐（**新增**） |
| **S3 MAREF 短视频系列** | E01-E14 金色版（删邮件/CURL/AI 代码数据/没人定规则/熔断/审计日志/8 道安检门/数学证明状态机/自进化防御/国密审计/六层架构/七维对比/Lite 版/话语权收尾） | 现官网 `maref-short-e01..e14.mp4`（金色版） | ✅ 已上线，改为系列展示 |
| **S4 Agent 科普系列** | E07-Agent 科普多平台：B站知乎横屏标准/简约、小红书抖音竖版（薄荷绿/霓虹紫/暖阳金） | 素材源 `E07-Agent科普-*.mp4` | ✅ 素材齐（**新增**） |
| **S5 深度系列（规划中）** | 技术口播、对比评测 | `MAREF技术口播-横屏版.mp4` / `cmp_e_video.mp4` | 🕒 中文可入 S1/S5，英文等产出 |
| **英文系列（占位）** | 英文版 E01-E14（`-en` 已在静态目录） | `maref-short-e0x-en.mp4` + 英文产品介绍 | ⏳ **等英文产出后补充**，卡片置灰「English · Coming soon」 |

> **注意**: 现有静态目录 `public/videos/` 已有 en 系列文件，但按用户指示「先中文、英文等产出再补充」，英文系列**不在本轮上线**，仅留占位；避免与英文视频"产出"节奏错位。

### 8.3 回归与增强动作
1. **主导航**加入「Videos」链接（§3.1 已定案）；**页脚**「内容」组加入 Videos。
2. **首页 C5** 视频预告卡 → 展示 S1 代表（`MAREF原理动画-90秒`）+ 链接 `/zh/video/`。
3. **video.astro 重构**: 平铺 grid → 系列两级布局（系列 header + 卡片）；卡片显示集号徽标、时长、日期、语言徽标；空系列显示「Coming soon」。
4. **新增素材同步**: 新中文素材（原理动画 90 秒、cmp_e_video、社媒系列、科普变体）复制入 `public/videos/`（遵循命名 `maref-*`），并核对 `manifest.json` 的 data_sources 用于卡片 desc（延续 GEO 数据来源要求）。
5. **`VideoObject` + `Collection` JSON-LD**（§3.5 埋点矩阵）。
6. `sitemap.xml` 自动收录 `/video/`，无需改动。

---

## 9. SEO/GEO 规范清单（改版不破坏，且增强）

**已具备且必须保留**（改版中不删不改）:
- [x] llms.txt / llms-zh.txt / robots.txt / sitemap-index.xml
- [x] Organization + SoftwareApplication + FAQPage + WebSite + Article + BreadcrumbList JSON-LD
- [x] hreflang（en/zh/x-default）+ canonical + OG/Twitter
- [x] RSS + JSON Feed autodiscovery

**改版增强**:
- 所有章节用语义化标题（hero=h1，章节=h2，卡片=h3），滚动叙事内容是**可见 HTML 文本**（非 canvas/图片），确保 LLM 爬虫可读。
- 每个叙事章节首句满足 Princeton GEO 前 4 项：引用来源、具体统计、专家/报告引用、权威语气（沿用已核实的 88.4%、45%、95% 等数据，禁用无证据数字）。
- 关键文案锚点保留（"治理不是功能，是基础"、"pip install maref" 等可 embedding 片段）。
- 不改任何 URL / slug / 主导航 href（SEO 迁移零风险）。
- meta title/description 逐页复核 ≤60 字符 / ≤160 字符。
- 滚动叙事区提供 `noscript` 或静态回退，确保无 JS 环境可读完整内容。
- **新增**: 视频页 `VideoObject` JSON-LD（可选增强）。

---

## 10. Pre-Flight Check 映射（实施验收矩阵）

实施完成时逐项勾选 design-taste-frontend §14，重点项：

- [ ] 零 em-dash（全页扫描 `—`/`–`）
- [ ] 品牌回归后 Color Consistency Lock（全页单一 accent 体系）
- [ ] Shape Consistency Lock（单一圆角系统）
- [ ] Hero 视口内完整：h1 ≤2 行、subtitle ≤20 词、CTA 可见
- [ ] Eyebrow 计数 ≤ ceil(章节/3)
- [ ] 导航单行 ≤80px；CTA 标签单行不换行
- [ ] 无 div 假截图、无装饰状态点、无 scroll cue
- [ ] reduced-motion 降级完整；只 animate transform/opacity
- [ ] 移动端叙事降级为自然流，内容不丢
- [ ] 全站 schema / hreflang / canonical 保持有效
- [ ] Videos 栏目在导航/页脚可见，`/zh/video/` `/en/video/` 可达
- [ ] **内容上位**: 首页/功能页关键声明抽样（TLA+、10 态 FSM、Ed25519、SM4-GCM、OWASP 10/10、自演进）逐条可在 `maref-org/maref` 仓库找到对应物；官网无仓库没有的能力声明
- [ ] **LLM 预埋**: 每页渲染后 HTML 中关键概念（TLA+/Gray Code/Lyapunov/8 层防御）在**可见文本区**命中（非仅 head）；`llms.txt`/`llms-zh.txt` 指向仓库 README/docs；人类视觉无变化
- [ ] **视频系列化**: `/zh/video/` 按 S1-S5 系列两级布局；新中文素材（原理动画 90s/社媒系列/科普变体）入库；英文仅占位置灰
- [ ] **动画先行**: P3 动画原型页各动画经用户逐项确认后才进入 P4 页面整合
- [ ] `npm run build` 通过 + `geo-audit.sh` 不降分

---

## 11. 分阶段实施计划（动画先行交付确认 → 页面设计）— v0.3 重排

> **顺序原则（用户决策 ⑧）**: 「分案完成后 → **先把动画制作出来带我确认** → 再进入页面设计」。动画是**独立先行交付物**，不是页面设计的一部分；确认动画后才把动画整合进页面布局。

| 阶段 | 内容 | 完成标准 | 人类确认点 |
|------|------|---------|-----------|
| **P0 内容对齐** | 官网 llms.txt ↔ 仓库 `.github/llms.txt` 双向对齐（回推 PR）；§3.4 声明↔仓库物核对清单 | 官网声明全部可回溯仓库；llms 对齐提交 | — |
| **P1 token 迁移** | `global.css` 品牌回归 + 清理 light-theme + `pnpm add gsap` | 全站配色切换，构建通过 | 测试端看配色 |
| **P2 导航/布局** | NavBar 重构（含 Videos 回归）+ 页脚统一 + 布局 token 化 | 全站导航单行，Videos 可达 | 测试端看导航 |
| **P3 动画独立交付** ⭐ | 按 §4 矩阵制作**独立动画原型页**（测试端 `/proto/animations`）：FSM 状态灯、8 层穿透、收敛曲线 scrub、决策树、熔断器、TLA+ 状态空间巡查——GSAP/d3 实现，品牌色，reduced-motion 降级 | 每个动画在测试端可独立播放/滚动触发；P0-P1 全部就绪 | **用户逐项确认动画**（是否传达门槛、节奏、配色） |
| **P4 页面设计整合** | 首页 6 章节叙事 = 将已确认的动画编排进 GSAP ScrollTrigger 剧本（C0-C5）；features/learn/how-it-works 页 ≤3 动画区整合 | 首页沉浸叙事在测试端跑通；动画复用 P3 确认版 | 用户确认页面 |
| **P5 视频系列页** | `video.astro` → 系列布局（S1-S5，§8.2）；新中文素材入库 `public/videos/`；VideoObject/Collection JSON-LD | `/zh/video/` 系列化上线；英文置灰占位 | 用户确认系列布局 |
| **P6 全站 LLM 预埋** | §3.5 埋点矩阵逐页落地（head 元数据/叙事可见文本/noscript 回退）；每页渲染后 HTML grep 验证 | 每页 LLM/Agent 可读性 grep 命中；人类视觉零变化 | — |
| **P7 验收** | §10 Pre-Flight 全勾选 + GEO 审计 + `npm run build` + 测试端全页预览 | 通过验收矩阵；`geo-audit.sh` 不降分 | 最终走查 |

**测试端**: `pnpm dev`（localhost:4321）持续预览；**P3 动画原型**与 **P4 页面整合**均需用户在测试端确认后再推进。最终 `pnpm build` + `geo-audit.sh` + 部署。

---

*大纲 v0.3 — 已整合用户 4 点新指示（内容上位 / LLM 预埋 / 视频系列化中文先行 / 动画先行交付确认）。待用户确认后：① 进入 P3 动画独立制作（先带我确认动画）→ ② 再进入页面设计整合。*
