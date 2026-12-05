# scroll-world 动画质量规范 — 以 maref-landing 为基准

> **阶段**: design（规范交付物，不含实现代码）
> **版本**: v1.0
> **日期**: 2026-08-14
> **基准画面**: `localhost:8791`（maref-landing = `scrub-engine.js` + SVG still 场景链）
> **服务对象**: maref-cc 生产页 P3/P4 动画（GSAP ScrollTrigger 实现）+ 后续视频生产（ipk 生产线）质量标尺
> **上位依据**: `2026-08-14-brand-scrollworld-redesign.md` §5 首页叙事剧本 + `gsap-scrolltrigger` 技能 + WEBSITE_SPEC 动画原则
> **红线**: 生产页动画为静态 SVG + GSAP，**不引入 AI 视频生产资源**；本规范把 maref-landing 的「连续镜头飞行」手感在静态前提下复刻

---

## 0. 为什么 maref-landing 手感好（基准解码）

实测该页：7 场景、7 文案块、**120 个内嵌 SVG 微动画元素**、总滚动 12.3vh。用户感知「最好」的来源不是视频（当前无视频，纯 SVG 兜底），而是：

| 体验要素 | maref-landing 的做法 | 当前 P3 原型页的差距 |
|---------|---------------------|---------------------|
| **连续镜头飞行** | 滚动 = 相机在场景链里持续飞行，场景间 smoothstep 交叉溶解，无跳变 | 每动画独立 pin，进/出生硬，像「换页」 |
| **场景有生命** | 每场景静态图 + 内嵌持续微动画（脉冲/流光/微光/呼吸/旋转） | 场景静止，只在滚动瞬间动一下 |
| **文案随镜头流动** | copy 在镜头中段淡入、随进度平移、边缘淡出，信息在正确位置呈现 | 文案一次性播放，滚动与文案不同步 |
| **氛围层贯穿** | 渐变 sky、漂移粒子、滚动进度条、顶栏导航、右侧路点、滚动提示 | 无统一氛围，各组件孤立 |
| **滚动即探索** | 用户完全掌控节奏，linger 缓动让镜头在文案峰值停留 | 自动播放，或 scrub 但无停留节奏 |

**一句话**: 好的 scroll-world 动画 = **用户在一个有生命的世界里连续飞行，文案在正确的镜头位置自然浮现**，而不是「一组在滚动里被依次触发的独立动效」。

---

## 1. 设计原则（六条）

1. **滚动即相机，用户掌控** — 滚动位置 ↔ 镜头进度严格 1:1（scrub）。永不自动播放叙事。
2. **连续，不换页** — 场景间必须无缝过渡（溶解/推拉），禁止 pin 生硬进出。整页是一次旅程。
3. **场景活着，不静止** — 每场景视觉静止后仍保留 3–6 个持续微动画（见 §5 词汇表），制造「有生命的世界」。
4. **文案随镜头** — copy 的淡入/平移/淡出绑定镜头进度，峰值出现在镜头中段（linger 点）。
5. **氛围层统一** — 粒子/渐变/进度/导航贯穿全页，一个手势一个世界，不做组件拼贴。
6. **克制的信息** — 一次只讲一条叙事；每动画能一句话说清「降低了什么认知门槛」。

---

## 2. 叙事结构模型（场景链）

maref-landing 用「**dive（潜入镜头）→ connector（过渡）→ dive → …**」分段链。静态 GSAP 版等价物：

```
[场景0] ──过渡── [场景1] ──过渡── [场景2] ──…── [场景N-1]
  ↓            ↓             ↓                  ↓
镜头潜入    平滑推拉     平滑推拉            收束/CTA
```

**静态实现规则**（GSAP）：
- 每个场景 = 一个全视口 `<section>`，内部静态 SVG 视觉 + 微动画。
- 场景容器固定在视口（`position:fixed` 或 pin），滚动驱动 `opacity`（交叉溶解）+ 轻微 `scale`/`x`（推拉）。
- **禁止** 每场景独立 pin + 到点解除；改为「全链 pin 一次，内部按进度溶解」或「每场景低层叠溶解」。优先后者的持续飞手感。
- 过渡宽度 ≈ **0.12vh**（对应 CROSSFADE），短促、干净。

**滚动长度规范**：

| 场景类型 | 滚动长度 | 说明 |
|---------|---------|------|
| 开场 Hero | 1.8–2.0 vh | 品牌声明，停留最久 |
| 正文场景 | 1.3–1.6 vh | 标准信息密度 |
| 收束/CTA | 1.6–1.8 vh | 收束，给行动呼吸 |
| 过渡段 | 0.8–0.9 vh | 仅转换，不停留 |

总滚动 ≈ Σ场景 + Σ过渡 + 1vh 收尾。参考：7 场景约 12–13vh。

---

## 3. 滚动手感参数规范

这些参数决定「手感」，全部来自 scrub-engine.js 实测值。**GSAP 中通过 ScrollTrigger 的 `scrub` + 缓动函数复刻**。

| 参数 | 值 | 作用 | GSAP 落法 |
|------|-----|------|-----------|
| **linger 缓动** | L∈[0,0.6]，中段停留 | 镜头在 copy 峰值（进度 0.5）处慢、边缘快 | ScrollTrigger `scrub` 绑 timeline，timeline 整体用自定义缓动 `lingerEase`（f(x)=(1-L)x+L(4(x-0.5)³+0.5)，仅应用到镜头/文案，不应用到 dissolve） |
| **交叉溶解** | CROSSFADE ≈ 0.12vh，`smooth(x)=x²(3-2x)` | 场景 opacity 在过渡窗内 smoothstep 渐变 | 每场景 `gsap.to(opacity, { scrub })`，value 用 `smoothstep(1-outside/fade)`；或 timeline 各段 opacity |
| **still 推近** | `scale 1.03 → 1.17`（随进度线性），`x` 微移 2vw | 无视频时制造「相机推近/平移」 | `gsap.to(scene, { scale: 1.17, x: -2vw, scrub })`，ease linear |
| **copy 上下浮动** | `translateY((0.5-pr)·4vh)` | 文案随镜头轻微升降 | 同上，`y` 与进度成线性反比 |
| **copy 峰值** | 中段 pr=0.5 全亮；首节落地即亮、末节收束保持 | 文案在正确镜头位置 | 见 §4 三段式公式 |
| **raf lerp** | 桌面 0.18、手机粗步 0.02 | 平滑追赶（针对视频 seek）；静态下 GSAP scrub 数值天然平滑 | GSAP `scrub: 1` 已内置平滑追赶，等效 |

**lingerEase 参考实现**（判断镜头/文案缓动用）:
```js
const lingerEase = (x, L) => { L = Math.min(Math.max(L,0),1); const c = x-0.5; return (1-L)*x + L*(4*c*c*c+0.5); };
// 用法：对场景「进度→镜头位」做 remap。GSAP 内可用 ease: (p)=>lingerEase(p, 0.35)
```

---

## 4. 文案节奏规范（copy 三段式）

copy 透明度 `cop` 与镜头进度 `pr`（0..1）的关系（直接复刻 scrub-engine）:

| 位置 | 公式 | 效果 |
|------|------|------|
| 首节（Hero） | `cop = pr<0 后 ? smooth(1 - pr/0.62)` | 落地即见，随滚动淡出 |
| 中段场景 | `cop = smooth(1 - |pr-0.5|/0.5)` | 中段峰值，两侧对称淡出 |
| 末节（CTA） | `cop = pr>0 ? smooth(pr/0.4)` | 靠近淡入，收束保持 |

- copy 位置：`translateY((0.5-pr)·4vh)`，与镜头同向微浮动。
- 非激活时 `pointer-events:none`，激活（cop>0.5）才可点。
- **规则**：一屏最多 1 个 active copy；文案不在镜头中段之前出现，不在离开后残留。

---

## 5. 场景渲染规范（SVG 微动画词汇表 + 配色）

### 5.1 场景生命感 = 静态 SVG + 持续微动画

每个场景 SVG 内嵌 **3–6 个**下列微动画（CSS animation 即可，GSAP 循环亦可；`transform-box:fill-box` 保证 SVG 内 transform-origin 正确）。实测 maref-landing 每场景约 17 个动画元素，我们按「每场景 3–6 组、元素 8–15 个」控制密度。

| 词汇 | 动画 | 时长 | 用途 |
|------|------|------|------|
| pulse-s | `scale 1→1.16 + opacity .85→1` | 3–3.6s | 主节点呼吸 |
| pulse | `opacity 1→.45` | 2.6–3.2s | 次节点闪烁 |
| glow | `opacity .55→1` | 3.6–4.2s | 光晕呼吸 |
| bob | `translateY 0→-12px` | 5–6s | 悬浮元素浮动 |
| beam | `opacity .09→.2` | 4–4.6s | 光束明灭 |
| flow | `stroke-dashoffset →-120` | 6–8s linear | 数据/电流流光 |
| spin / spin-r | `rotate ±360°` | 14–18s linear | 光带/轨道旋转 |
| blink | `steps(1,end) 1→0` | 1–1.4s | 二进制位闪烁 |
| fade | `0→1→0` | 4–5s | 一次性淡入淡出装饰 |

**规则**: 微动画只动 `transform`/`opacity`/`stroke-dashoffset`；不阻塞首帧（`transform-box:fill-box` + 内联 CSS）；`prefers-reduced-motion` 下全部静止。

### 5.2 配色语义（品牌 token，硬约束）

| 色 | token | 用途 |
|----|-------|------|
| 蓝 `#3b82f6` | `--color-brand-accent-blue` | 主框架、已到达路径、当前态边框 |
| 青 `#06b6d4` | `--color-brand-accent-cyan` | 扫描光带、数据流、次高亮 |
| 绿 `#10b981` | `--color-brand-accent-green` | 仅「通过/安全/证明成立」 |
| 琥珀 `#f59e0b` | `--color-brand-accent-amber` | 仅「临界/饱和/接近上限」 |
| 红 `#ef4444` | `--color-brand-accent-red` | 仅「危险/阻断/违规/终止」 |

> 背景/网格/发光用 token 的 alpha，不用纯黑 `#000`；无 emoji；SVG 文字 mono 11px 起、主数值 ≥16px。

---

## 6. 氛围层规范（全页贯穿）

| 层 | 实现 | 参数 |
|----|------|------|
| 渐变天空 | 视口固定 `linear-gradient(178deg, accent 12% → bg → accent 6%)` + 一处 `radial-gradient` 光斑 | 跟随当前场景 accent 微变 |
| 漂移粒子 | 8–20 颗 dot/ring，`sw-drift` 14–36s 漂移，仅装饰 | 透明度 0.15–0.5；reduced-motion/手机关闭 |
| 滚动进度 | 顶部 3px 细条，`scaleX(scrollProgress)` | 全页常驻 |
| 顶栏 | 品牌 + 章节 nav + 主 CTA | 章节可跳转（`jumpTo` 平滑滚动） |
| 右侧路点 | N 个圆点 + hover label，当前章节点亮 | 点击跳转对应镜头 |
| 滚动提示 | 底部「向下滚动」+ 滚轮 1.7s 动画 | 0.5vh 内淡出，之后消失 |
| copy 渐变遮罩 | 左侧 `linear-gradient(90deg, bg → transparent)`（桌面）/ 底部渐变（手机） | 保证文案可读 |

**规则**: 氛围层全部 `position:fixed` + `pointer-events:none`（导航/路点除外）；不抢视觉主体；单个氛围元素 opacity ≤0.5。

### 6.1 磨砂玻璃背景系统（Glassmorphism，2026-08-15 固化）

> 解决"深色背景太平/太黑"。三层氛围 + 一层内容玻璃卡片，替代单色深底。实现见 `SceneChain.astro`（类前缀 `sc-`）。

**层级**（z 从底到顶）：

| 层 | 类 | z | 作用 |
|----|-----|---|------|
| 基底 | `.sc-backdrop` | 1 | 暖调渐变（顶部亮、底部深邃）+ 漂移光斑 |
| 磨砂玻璃 | `.sc-glass` | 2 | `backdrop-filter: blur` 把光斑柔成色晕；雾感 + 噪点颗粒 |
| 表面光束 | `.sc-beam` | 3 | 玻璃表面横扫暖光（流动感主力） |
| 氛围光 | `.sc-atmo` | 5 | 场景间细微氛围 |
| 内容镜头 | `.sc-scene` | 10 | 6 镜头，自身淡背景 |
| 玻璃面板 | `.sc-panel` | 场景内 | 内容承载卡片（圆角/亮边/高光/投影） |

**关键参数**（硬约束）：

- **基底**：`linear-gradient(170deg, #2a2015 0%, #1a130d 40%, #0f0b08 100%)`；顶部叠加舞台光 `radial-gradient(130% 55% at 50% -10%, rgba(255,214,130,.16), transparent 65%)`。
- **漂移光斑**（`transform` GPU 动画，30–46s `ease-in-out infinite alternate`）：
  - 左上金 62vw：`radial-gradient(circle at 32% 28%, rgba(255,226,150,.34), transparent 34%), radial-gradient(circle, rgba(232,197,71,.28), transparent 64%)`
  - 右上铜 50vw：`rgba(255,205,120,.26)` + `rgba(201,168,76,.22)`
  - 右下冷蓝 60vw：`rgba(86,108,168,.42)`（冷调对比，衬托金色）
- **磨砂玻璃层**：`backdrop-filter: blur(24px) saturate(1.4)`；背景 `linear-gradient(180deg, rgba(30,23,15,.30), rgba(16,12,9,.46) 80%)`；顶部高光 `rgba(255,255,255,.12)`；磨砂颗粒 = `feTurbulence` SVG 噪点，`opacity:.09` + `mix-blend-mode:overlay`。
- **表面光束**：`rgba(255,222,150,.13)` 线性渐变 + `blur(28px)`，26s 横扫 `translateX(±22%) rotate(±2deg)`，放玻璃层之上（否则被二次模糊不可见）。
- **玻璃面板**（`.sc-panel`，iOS 毛玻璃）：`backdrop-filter: blur(22px) saturate(1.35)`；`rgba(34,27,19,.52) → rgba(22,17,12,.40)` 渐变；圆角 24px；亮边 `1px rgba(255,214,150,.15)`；内高光 `inset 0 1px 0 rgba(255,255,255,.10)`；投影 `0 24px 60px rgba(0,0,0,.45)`。变体：`--split`（grid 两列）、`--center`（居中）、`--stage`（受控组件全宽极淡承载，备用）。

**规则**：
- 全层 `pointer-events:none`（内容面板除外）；不用纯黑 `#000`，基底最深 `#0f0b08`。
- 光斑/光束只做氛围，单元素 opacity ≤ 0.5；变换只动 `transform`（合成器线程）。
- 内容场景（骨架 copy）用玻璃面板；受控动画组件（100vh 舞台 + 内部绝对定位）不套卡片，避免溢出与定位冲突。
- 降级：移动端（≤860px / coarse）光斑与光束静态化，glass blur→8px、panel blur→12px；`prefers-reduced-motion` 关闭全部背景动画。

---

## 7. 性能规范

- 只动 `transform`/`opacity`/`stroke-dashoffset`（Layout/Repaint 免）；场景与 copy 加 `will-change: opacity, transform`。
- 视口外场景**不渲染动画**（`content-visibility` 或 JS 惰性启用），交叉溶解窗 ±1.6vh 才激活。
- 微动画用 CSS animation（合成器线程），循环动画用 GSAP 时限定 3–5 条全局。
- 单场景 SVG ≤ ~200 元素；全页动画元素总量 ≤ ~400；参考基准 120 内嵌动画元素在 60fps 稳定。
- 防抖动：滚动事件 rAF 节流（`if(!ticking){ticking=true; rAF(read)}`）。

---

## 8. 降级规范（移动端 + reduced-motion）

### 8.1 移动端（coarse pointer 或 ≤860px）
- 文案锚到底部：`bottom: clamp(56px, 12dvh, 110px) + env(safe-area-inset-bottom)`，title `clamp(1.9rem,7.5vw,2.7rem)`。
- copy 渐变遮罩切底部（自下而上 60%）。
- 场景视觉 `object-position: center 44–46%`（竖屏保焦）。
- 关闭粒子；路点触控区放大 ≥28px、label 隐藏。
- 忽略 URL-bar 高度变化 resize（仅宽度变化 relayout）。

### 8.2 prefers-reduced-motion
- 不加载/不运行动画；场景静止显示，滚动时仅**平滑交叉溶解**（不推拉、不 scrub 运动）。
- 微动画、粒子、滚动提示滚轮动画全部关闭。
- 内容完整可读（静态最终态 = 中段镜头 + 全亮 copy）。

---

## 9. GSAP 落地映射（maref-cc 实现核对表）

P3/P4 在 maref-cc（Astro + GSAP ScrollTrigger）中落地时，逐项核对：

- [ ] 场景容器全视口 + 交叉溶解：`gsap.to(scene, { opacity: smoothstep(...), scale, x, scrub: 1 })`，`ScrollTrigger` 触发整链。
- [ ] 无每场景独立 pin 生硬进出；如需 pin 用整链一次 pin + 内部溶解。
- [ ] linger 手感：timeline 镜头/文案段 `ease: p => lingerEase(p, L)`，L∈[0,0.6]。
- [ ] copy 三段式：中段 `smooth(1-|pr-0.5|/0.5)`、首节/末节按 §4。
- [ ] 场景 SVG 内嵌 3–6 组微动画（词汇表 §5.1），品牌 token 配色（§5.2）。
- [ ] 氛围层：渐变 sky + 粒子 + 进度条 + 导航 + 路点 + 滚动提示（§6）。
- [ ] 只动 transform/opacity；will-change；rAF 节流；视口外惰性（§7）。
- [ ] 移动端底部文案 + 竖屏保焦 + 关闭粒子（§8.1）。
- [ ] reduced-motion → 静态全亮 + 交叉溶解（§8.2）。
- [ ] React 清理：`gsap.context` + `ctx.revert()`；创建顺序 top-to-bottom 或 `refreshPriority`。

---

## 10. 验收清单（对照基准逐项打分）

以 maref-landing 为基准画面（10 分制），每动画交付前自查：

| 维度 | 检查项 | 基准分 |
|------|--------|--------|
| 连续感 | 滚动是否像「飞行」而非「换页」？场景间有无生硬跳变 | ≥8 |
| 生命感 | 场景静止后是否有持续微动画（3–6 组）？ | ≥8 |
| 文案同步 | copy 峰值是否在镜头中段？是否随镜头流动？ | ≥8 |
| 手感 | linger 是否让镜头在峰值停留？滚动响应是否丝滑（scrub）？ | ≥8 |
| 氛围 | 粒子/渐变/进度/导航/路点是否贯穿？ | ≥7 |
| 品牌合规 | 配色语义、mono 字体、无 emoji、无 `#000`、≥11px | 10 |
| 性能 | 60fps；只动 transform/opacity；无布局抖动 | ≥8 |
| 降级 | 移动端文案可读；reduced-motion 静态完整 | 10 |
| 门槛 | 能否一句话说清「降低了什么认知门槛」 | 10 |

**任一维度 <7 → 返工**；全部 ≥8 才算「达到 maref-landing 基准」。

---

## 11. 落地顺序

1. **首个示范**：选一个 P3 动画（建议 FSM 治理状态机）按本规范改造为「连续镜头飞行 + 场景微动画 + copy 流动」，测试端验证达到基准分 → 用户确认手感。
2. 确认后按规范批量对齐其余 P3 动画（TLA 巡查 / 收敛曲线 / 8 层防御 / 熔断器 / 决策树）。
3. P4 首页 C0-C5 6 章节叙事 = 用本规范的场景链模型编排（每章节一镜头场景），沿用 P3 确认版动画。
4. 每动画交付前过 §10 验收清单，达到基准分才进入下一项。

---

*规范 v1.0 — 以 maref-landing（localhost:8791）实测解码。基准不是「有没有视频」，而是「连续镜头飞行 + 场景生命感 + 文案随镜头 + 氛围统一」四项手感。用户确认规范后，用首个示范动画验证基准分，再批量推进 P3/P4。*
