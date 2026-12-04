# 首屏动画 V2 设计 — 「治理核心 · Agent 汇聚」

> **阶段**: design（供审查，未确认前不写代码）
> **日期**: 2026-08-14
> **范围**: 首页首屏（Hero）主视觉动画，单组件
> **技术栈**: GSAP 入场 timeline + 常驻循环；复用 `animations/shared/`（defs / Particles / tokens）
> **上位依据**: `WEBSITE_SPEC.md` 第 2/3/5 章 + `2026-08-14-animation-v2-visual-design.md`（科技电路风）

---

## 1. 设计目标

首屏要一句话讲清品牌：**MAREF 是多智能体系统的治理操作系统——让每个 Agent 知道该做什么，不该做什么**（Hero.astro zh subtitle）。

动画一眼传达三件事：
1. **多** —— 多个 Agent 同时存在、同时活动
2. **中枢** —— 它们都汇入同一个治理核心（MAREF）
3. **治理** —— 核心拦截越界动作，Agent 被约束、被保护

克制原则：首屏动画不堆信息。图形只表达「汇聚 + 接管」，叙事一次一条。

---

## 2. 视觉概念

中央一个**治理核心**，外围 5 个 **Agent 节点** 沿宽椭圆轨道分布，各自经一条**电路走线**连到核心。整个画面是「一颗微缩治理中枢」，与现有 `hero-main.svg`（治理中枢图）语义一致，但动态化。

```
        ┌────────────────────────── 960 ──────────────────────────┐
        │                                                          │
        │   [tool]      [decision]        [trade]                  │
        │      ●◡─────────\          /─────────●◡                   │
        │       \          \        /         /                    │
        │        \   ┌───────────────┐       /                     │
        │         \  │    M A R E F   │      /                      │
        │          `→│  治理核心（环+光带）│←´                      │
        │            └───────────────┘                             │
        │        /         /    \         \                        │
        │   [message]●◡───´       `───●◡[task]                    │
        │                                                          │
        └──────────────────────────────────────────────────────────┘
```

### 2.1 治理核心（Core）— 蓝色
- 中央圆：`bg-code` 底 + **blue 渐变描边**圆环，外圈淡 blue 发光
- 环内一圈 **cyan 光带**（虚线圆，缓慢旋转）——「数据在核心内流动」
- 中心文字：**MAREF**（mono，blue→cyan 渐变填充），下方「治理核心」4px？——不，中心只放 MAREF，标签放核心外右下角 11px `text-muted`

### 2.2 Agent 节点（×5）— 青色
- 椭圆轨道（横向更宽，适配 16:9），节点等角分布
- 每节点：小圆 `r=7`，未接管 = `bg-code` + 暗边框；接管后 = **cyan 描边 + 淡青发光** + 呼吸脉冲
- 节点下方标签（mono 11px，`text-muted`）：`tool / decision / trade / message / task`
  （中文场景可换：`工具 / 决策 / 交易 / 消息 / 任务`，见待确认 2）

### 2.3 电路走线（×5）— 蓝→青
- 贝塞尔曲线：节点 → 核心，控制点下垂形成 PCB trace 弧度
- 双线叠描：暗底轨 `rgba(148,163,184,0.08)`（宽）→ 亮走线 `url(#hero-grad)`（蓝→青渐变）
- 走线激活后叠 **cyan 流光**（`stroke-dasharray 10 14` + `dashoffset` 循环流动）——数据从 Agent 流向核心

### 2.4 背景 — 电路板
- 细网格 pattern（24px，`rgba(59,130,246,0.06)`）
- 2 条极淡青色走线装饰（`rgba(6,182,212,0.04)`）
- 核心外一圈淡青**雷达环**（半径 100/170，`rgba(6,182,212,0.05)`）
- 粒子 9 颗（`shared/Particles`，opacity 0.15–0.35）

---

## 3. 动画序列（入场 + 循环）

> 时间轴为入场；随后进入稳态循环。`prefers-reduced-motion` 时直接显示最终态（全部点亮 + 静态光带），无动画。

| 阶段 | 时间 | 内容 | 色 |
|------|------|------|-----|
| P1 觉醒 | 0–0.7s | 网格浮现 → 核心环 `scale 0.85→1` + `opacity 0→1`；中心光点脉冲启动 | blue |
| P2 接通 | 0.7–2.0s | 5 条走线逐条「绘制」（dashoffset 拖出），点亮后叠 cyan 流光 | blue→cyan |
| P3 接管 | 2.0–3.4s | Agent 节点逐个激活：cyan 描边点亮 + 呼吸；标签淡入 | cyan |
| P4 拦截 | 3.4–4.6s | 其中 1 个节点（`tool`）闪 **red** 1 次（越界动作）→ 核心发 **cyan 脉冲**沿走线击向该节点 → 恢复 cyan（已被治理） | red → cyan |
| P5 稳态 | 4.6s 起 | 核心环缓慢旋转 + 光带流动 + 走线流光持续 + 粒子漂移；拦截演示每 ~8s 轮换一个节点重复一次 | 循环 |

**叙事落点**：P4 是「给 Agent 装上刹车」的具象——越界瞬间被拦截，不是 Agent 不听话，是**没人立规矩**，现在 MAREF 立了。拦截频率刻意低（8s 一次），避免首屏显得混乱。

---

## 4. 技术实现

- 组件：`src/components/animations/HeroCore/HeroCore.tsx`（React + GSAP）
  - 入场 timeline：`gsap.timeline()`，无 scrollTrigger（首屏无滚动空间，用「入场 + 循环」而非 scrub）
  - 循环层：`gsap.to(..., { repeat:-1, yoyo:true })`（核心旋转 / 流光 / 粒子沿用 Particles 组件）
  - P4 拦截：`gsap.fromTo` 短脉冲，`setInterval` 轮换目标节点
- 包装：`HeroCore.astro`（content 文案 + `client:visible`）
- 复用：`shared/defs.tsx`（`CircuitDefs id="hero"` 网格/渐变/发光）、`shared/Particles.tsx`、`shared/tokens.ts`
- 布局：SVG `viewBox="0 0 960 480"`，椭圆轨道 `rx≈330 ry≈150`，节点 `cx = coreX + rx·cosθ`、`cy = coreY + ry·sinθ`
- 接入：替换 Hero.astro 中 `<VideoShowcase>` 之后、headline 之前的 `hero-main.svg` 区块（见待确认 1）

---

## 5. 品牌合规检查单

- [ ] blue 仅主框架/核心/已到达；cyan 光带/流光/数据流；red **仅** P4 拦截瞬间
- [ ] 首屏不使用 green/amber（无「通过/饱和」语义）
- [ ] 文字 mono 11px（节点标签），≥ 11px；MAREF 中心字 mono ≥ 16px
- [ ] 动效优先 transform/opacity；dashoffset 仅走线绘制与流光
- [ ] 背景网格/发光/粒子全用品牌 token alpha，无纯黑 `#000`
- [ ] 无 emoji；中心标识用文字 MAREF
- [ ] `prefers-reduced-motion` → 静态最终态
- [ ] 不阻断首屏 LCP：SVG 内联 + 动画延迟启动，首帧静态可读

---

## 6. 布局集成（三选一，待确认）

- **A. 第一视口背景动画**：治理核心动画铺满第一视口（min-h-screen）作为背景层，MAREF logo + motto 文本叠加其上。第一眼即动画，但文本与图形需避让，拥挤风险高。
- **B. Hero 主视觉（推荐）**：保留第一视口纯品牌文本（logo + motto），动画**替换现有静态 `hero-main.svg`**（headline 下方）。布局不变、空间充足，静态图升级为动态「治理中枢」。
- **C. 第一视口底部横带**：动画压缩成横向条带（约 240px 高）置于第一视口底部、滚动提示上方。折中，但 5 节点轨道横向拉平后辨识度下降。

---

## 7. 待确认

1. **集成位置**：A / B（推荐）/ C
2. **节点标签语言**：中文（工具/决策/交易/消息/任务）还是英文（tool/decision/…）
3. **拦截演示（P4）**：保留（red 一闪 + cyan 拦截，强调「刹车」）还是纯正向（只接管不拦截，更简洁）

确认后进入 implement：先建组件 → 原型页接入 → Playwright 验证（入场 timeline、循环、reduced-motion、品牌 token、无溢出）→ 三张截图供复查。
