# 首页设计定稿 — MAREF 场景链首页

> **状态**: 待用户确认（design 阶段产出，确认后进入 implement 推广到其它页面）
> **范围**: 首页设计基准。确认后作为 How It Works / Features / Community / About / Blog 等页面的设计语言与组件复用依据。
> **依据**: 当前已实现首页（SceneChain 6 镜头 + 磨砂玻璃系统 §6.1 + 深潜区块）+ 滚动动画标准 `docs/plans/2026-08-14-scrollworld-animation-standard.md`。

---

## 0. 设计定位

**一句话**: 首页是一张"会动的产品说明书"——用户滚动 6 个镜头，30 秒内理解"为什么给 AI 智能体装刹车、刹车怎么工作、证据在哪、如何上车"。

- **目标**: ① 30 秒建立品牌信任 ② 技术可信度（形式化验证/国密/自演进）③ 引导行动（Get Started / GitHub）
- **受众**: AI 开发者 / 平台负责人 / 合规决策者
- **情绪基调**: 剧场感 · 庄重 · 温金 · 精密（不是炫技霓虹，是"一台精密仪器的仪表盘"）

---

## 1. 设计语言系统（复用 token 基准）

### 1.1 金色 v2 调色板

| Token | 色值 | 用途 |
|---|---|---|
| 主金 `--color-brand-accent-blue` | `#c9a84c` | 主强调 / 边框 / 图标 |
| 亮金 `--color-brand-accent-cyan` | `#e8c547` | 高亮 / hover / 播放键 |
| 暗金 `--color-brand-accent-purple` | `#8b7536` | 弱化标签 / 编号 |
| 墨底 `--surface-abyss` | `#0f0b08` | 页面底色（非纯黑） |
| 米白 | `#f5f2ed` | 主文本 |
| 次文本 | `#a09888` | 次级说明 |
| 语义红 `--color-brand-accent-red` | `#f87171` | 危险 / 攻击 / 拦截 |
| 语义绿 `--color-brand-accent-green` | `#34d399` | 成功 / 达标 |
| 语义琥珀 | `#fbbf24` | 警告 |

**品牌硬约束**: 无 emoji、无 em-dash、无 `#000` 大面积背景、SVG 文本 ≥11px、金色为唯一装饰强调色（绿/红仅作语义）。

### 1.2 字体

| 用途 | Font | 场景 |
|---|---|---|
| UI 正文/标题 | `--font-family-ui` | 面板、表格、按钮 |
| 代码/标签/编号 | `--font-family-code` | 代码块、`01 · Hero` 路点、eyebrow |
| 中文 | 与 UI 同体系 | zh 页面自动切换 |

### 1.3 磨砂玻璃系统（§6.1 固化）

**层级栈**（z 轴，从底到顶）:

| 层 | 元素 | z | 作用 |
|---|---|---|---|
| 基底 | `.sc-backdrop` 渐变 + 光斑 | 1 | 暖调深底 + 舞台光 |
| 玻璃 | `.sc-glass` 全屏 | 2 | blur 24px saturate 1.4 把光斑柔成色晕 + 噪点 |
| 光束 | `.sc-beam` | 3 | 玻璃表面横扫的暖光（流动感主力） |
| 氛围 | `.sc-atmo` | 5 | 渐变天空 / 顶部光 |
| 场景 | `.sc-scene` | 10 | 各镜头内容 |
| 面板 | `.sc-panel` | 2（场景内） | 内容玻璃卡片 |

**面板参数**: `blur(22px) saturate(1.35)` · 圆角 24px · 边框 `rgba(255,214,150,0.15)` · 投影 `0 24px 60px rgba(0,0,0,0.45)` · 内高光 `inset 0 1px 0 rgba(255,255,255,0.10)`。

### 1.4 间距 / 圆角 / 投影阶梯

| 层级 | 圆角 | 投影 |
|---|---|---|
| 玻璃面板 `.sc-panel` | 24px | 深投影 + 内高光 |
| 内容卡片 `.sc-card` / `.sc-tech-card` | 16px / 14px | 轻投影 + hover 抬升 2px |
| 代码块 `.sc-code-block` | 12px | 内边距 16×22 |
| Pill `.sc-eco` | 999px | hover 亮边 |
| 区块间距 | `clamp(28px,4vw,48px)` 面板 padding / 链后区块 `py-24` | — |

---

## 2. 页面架构

### 2.1 滚动蓝图（总预算 14.2vh = 6 镜头 + 5 过渡 × 0.8）

```
滚动 →
[C0 Hero]═[C1 问题]═[C2 答案]═[C3 防御]═[C4 证据]═[C5 行动]═[深潜区块]═[FAQ]
  1.8vh    1.4vh    1.8vh     1.4vh    1.8vh    2.0vh    SolutionTable
  ──────────── 0.8vh 交叉溶解 ────────────        CompetitiveTable
                                                  CtaSection
```

**连续飞行模型**: 镜头非"换页"，是整链一根 timeline 驱动——每镜头带 0.8vh 交叉溶解窗（smoothstep），过渡段两镜同屏渐变，全程无空白。

### 2.2 六镜头分镜卡

| 镜头 | 视觉 | 文案骨架 | 微动画 | 进出场 |
|---|---|---|---|---|
| **C0 Hero** 开场 | split 面板（左文右 visual）+ hero-grid 网格 | eyebrow + 主标题 + 副标题 + 双 CTA | 网格浮现、visual 慢推近 1.03→1.15、copy linger | 落地即全亮，随滚动淡出 |
| **C1 问题** 三起事故 | 3 张事故卡（idx 编号 + 标题 + 描述） | "AI 代码带漏洞上线"等 3 条 | 卡片 stagger 错峰滑入（70px 横移） | 中段全亮，逐卡激活 |
| **C2 答案** 治理状态机 | GrayCodeFSM 受控动画（10 态轨道 + 粒子） | 骨架标题 + 子进度注入 | FSM 轨道旋转 / 状态跳转 / 粒子 | 中段 linger 停留 |
| **C3 防御** 8 层穿透 | DefenseLayers 受控动画（红色攻击箭头 + 8 层 + 盾牌拦截） | 骨架标题 + 子进度注入 | 箭头逐层穿透、第 5 层拦截 + 盾牌 | 中段 linger 停留 |
| **C4 证据** 收敛曲线 | ConvergenceChart 受控动画（曲线 + 4 指标卡） | 骨架标题 + 子进度注入 | 曲线生长、FNR 下降、指标卡点亮 | 中段 linger 停留 |
| **C5 行动** 终章 | 居中面板：代码块 + 主标题 + 3 CTA + 4 技术卡 + 生态行 + 视频卡 | "pip install maref" + 行动号召 | 技术卡 hover、生态 pill hover、copy 收束保持 | 靠近淡入，保持全亮 |

### 2.3 背景与氛围层（全链贯穿，一个手势一个世界）

- **基底**: 暖调渐变 `#2a2015 → #0f0b08` + 顶部舞台光
- **光斑**: 3 个漂移 glow（gold/copper/deep），`sc-drift-a/b/c` 26s 循环
- **玻璃**: 全屏 backdrop-filter + `feTurbulence` 噪点 overlay 0.09
- **光束**: 26s 横扫暖光
- **UI 贯穿**: 顶部进度条（scaleX 同步滚动）、右侧 6 路点导航（active 高亮 + 点击平滑跳转）、首屏滚动提示、底部渐隐遮罩

### 2.4 深潜区块（链后内容，表格替代方案）

动画镜头占满视口后，深度内容（表格）落为链后独立区块 `.sc-deep`：

```
[ 深潜分隔标头 Deeper ]
[ SolutionTable  4 行 担心→解法→感受 ]
[ CompetitiveTable  7 维度 × 6 框架，MAREF 金色高亮列 ]
[ CtaSection  3 按钮 + 开源 footer ]
```

视觉延续金色玻璃：顶部金色光晕渐变衔接场景链尾部，表格复用金色 token（MAREF 列金色底）。

---

## 3. 交互与动效规范

### 3.1 滚动模型

- **预算**: 14.2vh 总滚动，`data-scene-lengths` 逐镜头分配
- **缓动**: `lingerEase(x, L=0.35)`——中段 35% 停留，两端快速进出（"停留感"）
- **跟随**: `ScrollTrigger scrub: 1`——滚动停即动画停，丝滑不失控
- **溶解**: 镜头进出用 smoothstep，过渡窗 0.8vh 无空白

### 3.2 微动画清单（每镜头 ≥3 组）

| 类型 | 实现 |
|---|---|
| 背景流动 | glow 漂移 / beam 横扫 / 噪点 |
| 元素入场 | grid 浮现 / visual 推近 / 卡片 stagger |
| 受控组件 | FSM 轨道 / Defense 穿透 / Conv 曲线粒子 |
| 静态 hover | 卡片抬升 / pill 亮边 / 播放键 |
| copy 同步 | 峰值在中段，随镜头流动 |

### 3.3 性能约束

- 只动 `transform` / `opacity` / `visibility`（GSAP `gsap.set` 全部合规）
- 场景与 copy `will-change`
- 视口外 `visibility:hidden` 惰性渲染
- 单场景 SVG ≤200 元素，全页 ≤400

### 3.4 降级规范（§8）

| 场景 | 行为 |
|---|---|
| `prefers-reduced-motion` | 关闭微动画（orbit/glow/beam/hint）；6 镜头静态顺序显示，交叉溶解平滑，内容完整可读 |
| 移动端 <860px / coarse | 纵向自然流（场景相对定位、opacity 强制可见）；blur 降低（glass 8px / panel 12px）；光斑光束静态化；tech-grid 2 列；路点触控 ≥28px；竖屏保焦 |

---

## 4. 组件复用资产清单

| 首页资产 | 来源 | 其它页面复用方式 |
|---|---|---|
| 磨砂玻璃面板 `.sc-panel` | SceneChain.astro | 各页面内容卡统一样式 |
| 金色 token `--color-brand-*` | global.css | 全局已就位，直接复用 |
| 场景链 `SceneChain` | scenechain/ | zh/en 首页共用（locale 分支） |
| GrayCodeFSM / DefenseLayers / ConvergenceChart | animations/ | Features / How It Works 深度页复用受控动画 |
| SolutionTable / CompetitiveTable / CtaSection | sections/ | 深潜区块 + 独立对比页 |
| 背景/氛围层 | SceneChain.astro | 各页面"剧场感"背景复用 |
| 生态行 / 视频卡 | SceneChain.astro C5 | 集成页 / 视频页入口 |

---

## 5. 其它页面设计指引（确认后推广）

首页定稿后，其余页面按同一设计语言落地：

| 页面 | 建议方案 |
|---|---|
| **How It Works** | 用 C2 答案镜头做首屏（FSM 动画 + 分步讲解），玻璃面板承载步骤卡 |
| **Features** | 复用 4 技术卡布局 → 升级为完整特性区，深潜表格下沉 |
| **Integrations** | 生态行扩展为完整集成矩阵（MCP/A2A/适配器 tab） |
| **Community** | 金色玻璃社区墙 + 视频卡入口 |
| **About** | C0 品牌声明延伸 + 时间线（复用 C1 stagger 手法） |
| **Blog** | 金色玻璃卡片列表，场景链式长文排版 |

**通用规则**: 一律用 1.1 调色板 + 1.3 玻璃系统 + 3.4 降级规范；首页的 6 镜头"飞行感"只在营销叙事页使用，工具型页面用静态玻璃卡 + 轻微 hover。

---

## 6. 待确认项

1. **移动端 hydration mismatch（已知项）**: GrayCodeFSM / DefenseLayers 在移动端 SSR 与 client 结构不一致，React 报错并重渲染（功能正常）。建议后续把 matchMedia 分支延迟到 hydrate 后。**是否纳入本轮处理？**
2. **C5 生态链接**: 3 个 pill 均跳 `/integrations/`（MCP/A2A/适配器锚点可后续细分）。
3. **镜头文案**: 各镜头标题/副标题如需调整，请指出镜头编号。

---

*首页设计定稿 v1 — 待用户确认。确认后：① 切回 implement ② 按 §5 推广到其它页面。*
