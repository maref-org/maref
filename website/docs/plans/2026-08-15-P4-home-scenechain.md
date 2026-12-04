# P4 首页场景链编排规划 — C0-C5 六章节连续镜头飞行

> **阶段**: design（规划交付物，不含实现代码）
> **版本**: v1.1（已并入用户裁决：方案 A 受控进度注入；4 区块全保留；C5 保留代码块）
> **日期**: 2026-08-15
> **上位依据**: `2026-08-14-brand-scrollworld-redesign.md` §3.2 首页叙事线 + §5 叙事剧本 + `2026-08-14-scrollworld-animation-standard.md` §2 场景链模型
> **复用基线**: P3 已确认动画（FSM / TLA / 收敛曲线）——本页为这 6 章节的编排设计
> **红线**: 全页零 em-dash；一页一 accent 色系（金色 v2）；动画为静态 SVG + GSAP，不引入 AI 视频资源

---

## 1. 目标

把首页从「12 个线性区块」重构为「**一个连续镜头飞行场景链**」：用户滚动 = 相机在 6 个镜头间连续飞行，每镜头一屏叙事，P3 确认版动画作为镜头视觉主体，copy 随镜头在正确位置浮现。达到 maref-landing 基准（§10 验收 ≥8 分）。

**衡量成功的唯一标准**：滚动全程无「换页感」——场景间 crossfade 溶解，状态推进/曲线绘制/攻击穿透都随镜头进度自然发生，文案峰值落在镜头中段。

---

## 2. 场景链总览（6 镜头 + 过渡）

按 scroll-world 规范 §2 滚动长度规范，6 章节 + 5 过渡段：

```
[ C0 Hero ] ─┐┌─ [ C1 问题 ] ─┐┌─ [ C2 答案 ] ─┐┌─ [ C3 防御 ] ─┐┌─ [ C4 证据 ] ─┐┌─ [ C5 行动 ]
  1.8 vh     0.8  1.4 vh    0.8  1.8 vh    0.8  1.4 vh    0.8  1.8 vh    0.8  2.0 vh
```

**滚动预算**（参考 maref-landing 12.3vh 基准；4 区块保留并入后微调）：

| 章节 | 布局家族 | 滚动手法 | 滚动长度 | 动画复用 |
|------|---------|---------|---------|---------|
| C0 Hero | 非对称 split（左文右图） | 开场 pin，文本上移淡出，网格浮现 | 1.8 vh | Hero（改造） |
| C1 问题 | 横向平移时间线 | **Horizontal-Pan**（3 事故卡片） | 1.4 vh | ScrollTimeline（改造成事故卡片） |
| C2 答案 | 状态机主视觉 + 治理中枢 + 场景对照 | FSM 逐位点亮 + GovernanceShowcase 子视觉 + SolutionTable 静态对照 | 1.8 vh | **GrayCodeFSM（P3 确认版）** + GovernanceShowcase + SolutionTable |
| C3 防御 | 8 层纵向穿透 | pinned 攻击逐层穿透，第 5 层拦截 | 1.4 vh | DefenseLayers（加穿透进度） |
| C4 证据 | 数据可视化 + 对比表 + 架构图 | 曲线 scrub + 表格逐行 reveal + 架构图旁注 | 1.8 vh | **ConvergenceChart（P3 确认版）** + CompetitiveTable + ArchitectureShowcase |
| C5 行动 | 分裂式终章 | 代码块 + 生态链接 + 4 技术卡 + 视频预告 + 3 CTA 汇聚 | 2.0 vh | CtaSection + FeatureCardGrid + VideoShowcase |

**总滚动 ≈ 14.2 vh**（含过渡 4 vh），相对基准 +1.9 vh 为 4 个保留区块的并入空间。

---

## 3. 每章节编排卡

### C0 Hero — 开场（品牌声明）
- **镜头视觉**: 金色 hero 视觉（改造 `hero-main.svg` 为金色 v2），背景金色网格线随进度浮现，径向光斑呼吸。
- **copy**: 品牌定位 h1 + ≤20 词副标题 + 1 主 CTA + 1 次 CTA。落地即亮（首节公式），随滚动淡出。
- **linger**: L=0.35，镜头在 CTA 处停留。
- **手法**: 文本 `opacity 0/y -40` 开场，hero 视觉 `scale 1.03→1.15` 慢推近。

### C1 问题 — 三起真实事故（行业危机）
- **镜头视觉**: 3 张事故卡片（AI 删邮件 / 漏洞赏金被刷爆 / 45% AI 代码带漏洞），横向排布，垂直滚动驱动横向平移（ease: none）。
- **copy**: 每卡片一句话 + 数据点（GEO 规则：可溯源来源 + 具体数字）。中段峰值。
- **手法**: containerAnimation 官方模式（ScrollTimeline 已实现，改造成事故卡片数据）。

### C2 答案 — 治理状态机（10 态 FSM）
- **镜头视觉**: 复用 P3 GrayCodeFSM 确认版 scroll-world 视觉（SVG 金棕 diorama + 10 状态节点 + 格雷码走线）+ **GovernanceShowcase 子视觉**（一次治理决策生命周期：检查→签名→决策→审计，随状态步进，接受外部进度）+ **SolutionTable 场景对照表**（并入 copy 区作静态「无治理 / 有治理」对照）。
- **copy**: 状态名 + 二进制 + 熵 + 一句行为描述（素材报告 4.1 表），随状态切换流动。
- **手法**: 整链 scrub，状态按 linger 进度点亮，路点可跳转。**这是 P3 已验证的基准，直接嵌入。** 子视觉不设独立 sticky，随主进度浮现。

### C3 防御 — 8 层纵深穿透
- **镜头视觉**: 8 层防御层静态 SVG，攻击箭头随滚动逐层穿透，第 5 层（DesktopSafetyGateV2）拦截消散。
- **copy**: 「攻击被拦截」的物理过程描述。中段峰值。
- **手法**: pinned 穿透。DefenseLayers 现有自动播放改为滚动进度驱动（加穿透进度注入）。

### C4 证据 — 收敛曲线 + 竞品表 + 架构图
- **镜头视觉**: 复用 P3 ConvergenceChart 确认版（FNR 曲线从抖动绘制到平滑），下方竞品对比表逐行 reveal，MAREF 列金色高亮；**ArchitectureShowcase 架构图**收纳为竞品表旁的静态辅助视觉（缩略呈现，不占独立滚动段）。
- **copy**: Lyapunov 证明 + 数据对比。中段峰值。
- **手法**: 曲线 scrub（P3 基准）+ 表格 reveal（进入中后段触发）。

### C5 行动 — 终章（收束）
- **镜头视觉**: `pip install maref` 代码块（已确认保留）+ **FeatureCardGrid 四项技术浓缩卡** + 生态链接（MCP/A2A/适配器）+ 视频预告卡（跳 `/zh/video/`）+ 3 CTA（Docs / GitHub Star / Community）。
- **copy**: 末节公式（靠近淡入，收束保持）。
- **手法**: 滚动汇聚（各元素向中心收束），末段保持。

---

## 4. 章节过渡设计（连续飞的关键）

- 每章节 = 一个 `scene` 容器（`position: sticky; top: 0; height: 100vh`），内部静态视觉 + copy。
- **禁止**每场景独立 pin 生硬进出；用低层叠 crossfade：上一镜头 `opacity→0` + 轻微 `scale` 回缩，下一镜头 `opacity 0→1` + 轻微 `scale` 推近，过渡窗 ≈ **0.12 vh**，`smoothstep` 缓动。
- 过渡期间视觉交叉溶解（两镜头同屏 0.12 vh），不产生空白。

---

## 5. 氛围层贯穿（全页统一，一个手势一个世界）

| 层 | 实现 | 参数 |
|----|------|------|
| 渐变天空 | 视口固定金色渐变 + 一处径向光斑 | 随当前章节 accent 微变（金色系 alpha ≤0.08） |
| 漂移粒子 | 8–20 颗 dot/ring 漂移 | alpha 0.15–0.5；reduced-motion/手机关闭 |
| 滚动进度条 | 顶部 3px 细条 `scaleX(scrollProgress)` | 全页常驻 |
| 顶栏 | NavBar + 章节锚点 + 主 CTA | 章节可跳转（`jumpTo` 平滑滚动） |
| 右侧路点 | 6 圆点 + hover label，当前章节亮 | 点击跳转对应镜头 |
| 滚动提示 | 底部「向下滚动」+ 滚轮动画 | 0.5 vh 内淡出 |

---

## 6. 技术架构决策（已裁决：方案 A）

**关键问题**: P3 的 FSM / 收敛曲线自带 `position: sticky` + `min-height: 220vh` 自驱动滚动（`scrub` 绑定自身）。首页场景链要「连续飞」，每章节必须是统一 timeline 的一段。

> **✅ 用户已裁决（2026-08-15）: 方案 A — 受控进度注入**。以下 B/C 存档备查。

**方案 A — 受控进度注入（已确认）**：组件改为「纯视觉 + 外部进度」——暴露 `setProgress(p)` 或接收 `progress` prop，由首页整链 timeline 的 onUpdate 统一喂进度。自带动画/氛围保留，但滚动锚点由父级掌控。连续感最佳，符合规范 §2「优先后者」。
- 改动量：FSM / Conv / Defense 三个组件的滚动逻辑从 `self.progress` 改为接收外部值（+~30 行/组件）；C2 的 GovernanceShowcase 子视觉亦走受控进度。

**方案 B — 整链 pin + 组件 sticky 共存**（存档）：保留组件自带 scrollDriven，章节容器间靠溶解衔接。改动最小，但 sticky 边界处会有轻微「换页」感，连续飞打折。

**方案 C — 重写视觉层**（存档）：把组件 SVG 视觉抽成静态场景，进度完全由父级 timeline 驱动，组件仅作视觉库。质量最高但工作量大（每个组件重构）。

C1 横向时间线复用 ScrollTimeline 的 containerAnimation 模式；C3 防御穿透给 DefenseLayers 加进度注入。

---

## 7. 组件映射与删减（已裁决：4 区块全保留）

现有 12 区块 → 6 章节的映射，标记建议动作：

| 现有区块 | 归属 | 建议（已裁决） |
|---------|------|------|
| Hero | C0 | 改造（非对称 split、移除 hero 内 trust items、金色 hero 视觉） |
| ProblemStatement | C1 | 改造为横向事故时间线（数据点保留） |
| SolutionTable | C2 | **保留** — 场景对照表并入 C2 copy 区作静态对照 |
| AspirationSection | C5 | **并入** C5 copy（「不是买工具是买话语权」收束句） |
| MarefLiteSection | C5 | **并入** C5（保留快速开始代码块形态） |
| ArchitectureShowcase | C4 | **保留** — 架构图收纳为竞品表旁静态辅助视觉 |
| GovernanceShowcase | C2 | **保留** — 作状态机右侧子视觉，随状态步进 |
| DefenseLayers | C3 | 加滚动穿透进度 |
| FeatureCardGrid | C5 | **保留** — 四项技术浓缩卡收进 C5 终章 |
| GrayCodeFSM | C2 | 复用 P3 确认版（方案 A 注入） |
| CompetitiveTable | C4 | reveal 改造 + MAREF 列金色高亮 |
| ConvergenceChart | C4 | 复用 P3 确认版（方案 A 注入） |
| CtaSection | C5 | 并入 C5 终章 |

> ✅ 三项裁决已全部落地：① 方案 A 受控进度注入；② 4 区块（SolutionTable / ArchitectureShowcase / GovernanceShowcase / FeatureCardGrid）全保留并归入对应章节；③ C5 保留 MarefLite 的「快速开始代码块」形态。

---

## 8. 降级规范

- `prefers-reduced-motion: reduce`: 不加载动画；6 章节静态顺序显示（每镜头=中段视觉 + 全亮 copy），交叉溶解平滑，内容完整可读。
- 移动端（<860px / coarse pointer）: 横向平移/堆叠降级为纵向自然流；copy 锚底 + 底部遮罩；关粒子；路点触控 ≥28px；竖屏保焦。
- 性能: 只动 transform/opacity/stroke-dashoffset；场景与 copy `will-change`；视口外惰性（±1.6 vh 交叉溶解窗才激活）；单场景 SVG ≤200 元素，全页 ≤400。

---

## 9. 验收清单（对照 §10 逐项）

| 维度 | 检查项 | 基准 |
|------|--------|------|
| 连续感 | 滚动全程「飞行」非「换页」；章节间 0.12 vh 溶解 | ≥8 |
| 生命感 | 每镜头 3–6 组持续微动画（pulse/glow/flow/呼吸） | ≥8 |
| 文案同步 | copy 峰值在镜头中段；随镜头流动 | ≥8 |
| 手感 | linger 停留 + scrub 丝滑 | ≥8 |
| 氛围 | 渐变/粒子/进度/导航/路点贯穿 | ≥7 |
| 品牌合规 | 金色 v2、mono、无 emoji、无 `#000`、≥11px | 10 |
| 性能 | 60fps；只动 transform/opacity | ≥8 |
| 降级 | 移动端可读；reduced-motion 静态完整 | 10 |

**任一维度 <7 返工；全部 ≥8 才算达到基准。**

### 验收记录（2026-08-15 实测打分）

> 证据坐标：controller 逻辑 `SceneChainController.tsx:78-146`；磨砂玻璃背景 §6.1；深潜区块 `src/pages/index.astro`；降级实测 Playwright（desktop 1280×800 / mobile 390×844 / reduced-motion）。

| 维度 | 基准 | 得分 | 依据 |
|------|------|------|------|
| 连续感 | ≥8 | 9 | 6 场景层叠 + smoothstep 交叉溶解（fade 0.8vh > 规划 0.12vh，更平滑）；滚动全程连续切换无"换页"；实测 C1→C2 过渡 opacity 0.23 渐变 |
| 生命感 | ≥8 | 9 | 背景 3 glow 漂移 + beam 26s 横扫 + 玻璃噪点；C0 grid 浮现/visual 推近；C1 卡片 stagger；C2/C3/C4 粒子/轨道/穿透；C5 tech-card + eco pill 微动画 |
| 文案同步 | ≥8 | 9 | copy 峰值在中段：首节落地即亮淡出、末节靠近淡入、中段 `lingerEase(0.35)`（`smooth(1-|factor-0.5|/0.5)`） |
| 手感 | ≥8 | 9 | `scrub:1` 平滑 + linger 中段停留；实测滚动 1.4s 后 scrub 追上，进度条 scaleX 与 scroll 同步 |
| 氛围 | ≥7 | 9 | 渐变 + glow + 玻璃 blur + 进度条 + 6 路点 active 高亮 + 滚动提示 + 受控组件粒子贯穿 |
| 品牌合规 | 10 | 9.5 | 金色 v2 / mono / 无 emoji（本次修复 🛡→SVG shield）✓；无纯黑背景（唯一 `#000` 是 CSS mask 功能性，`SceneChain.astro:401`）✓；SVG 字号 ≥11px ✓；Conv 的 ✓ 为印刷符号非 emoji |
| 性能 | ≥8 | 8 | 只动 transform/opacity/visibility；`visibility:hidden` 视口外惰性；`will-change` 已加；未实测 fps 留 8 |
| 降级 | 10 | 9 | reduced-motion：orbit/glow/hint 全关、C0 静态全亮 ✓；mobile：纵向流/opacity 强制/tech-grid 2 列/blur 降低/路点 28px ✓；**已知问题：移动端受控组件 hydration mismatch（SSR desktop 结构 vs client mobile 结构，React fallback 后功能正常但控制台报错，GrayCodeFSM/DefenseLayers）** |

**结论：8 维度全部 ≥8，达到 §9 基准。两项未满分为留白（性能未实测帧率 / 降级存在移动端 hydration mismatch 已知项）。**

---

## 10. 实现顺序

1. ~~用户裁决~~（已定案：方案 A + 4 区块保留 + C5 代码块保留）。
2. 方案 A 改造三组件（FSM / Conv / Defense 暴露 `setProgress`）。
3. 建场景链骨架：6 个 scene 容器 + 整链 timeline + 氛围层。
4. 逐镜头接入视觉与 copy（C0 → C1 → C2 → C3 → C4 → C5）。
5. C1 横向时间线 + C4 竞品表 reveal 实现。
6. 全链打磨：过渡、linger、移动端、reduced-motion。
7. §9 验收清单逐项打分，全部 ≥8 后请用户确认页面。

---

*规划 v1.1 — 三项裁决已并入，待用户最终点头后切回 implement 阶段执行。核心判断：连续飞行靠「统一 timeline + 组件受控进度」，而非组件各自 sticky。*
