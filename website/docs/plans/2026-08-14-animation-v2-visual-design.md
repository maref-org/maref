# P3 动画 V2 视觉重设计 — 科技电路风

> **阶段**: design（供审查，未确认前不写代码）
> **日期**: 2026-08-14
> **范围**: 仅 P0 三个动画（GrayCodeFSM / TLAExplorer / ConvergenceChart）
> **技术栈**: 沿用 GSAP ScrollTrigger（滚动 scrub 驱动不变，仅重做视觉层）
> **上位依据**: `WEBSITE_SPEC.md` 第 2/3/5 章（品牌视觉、设计系统、动画原则）

---

## 1. 设计原则

| 原则 | 落法 |
|------|------|
| 科技感 | 细网格底纹 + 渐变描边（蓝→青）+ 发光（drop-shadow）+ 光带/流光/粒子 |
| 美感 | 统一品牌色语义、加大留白、去除拥挤（每节点单层信息）、去 emoji 换图标化文字 |
| 易懂 | 状态/扫描/收敛以「过程可见」呈现，数值大字号、标注明确，叙事线一次一条 |
| 品牌合规 | 色板仅 blue/cyan/green/amber/red；字体用 `--font-family-code/ui`；字号 ≥11px；动效优先 transform/opacity；green 仅「安全/通过」，red 仅「危险/阻断」 |

---

## 2. 通用视觉语言（三个动画共用）

### 2.1 背景底纹
- SVG 内嵌细网格：`pattern` 单元 24px，描边 `rgba(59,130,246,0.06)`（呼应 `--spacing-24`）
- 可选：网格上叠加 2–3 条极淡青色走线（`rgba(6,182,212,0.04)`），营造「电路板」纵深

### 2.2 发光 / 渐变
- 高亮元素统一 `filter: drop-shadow(0 0 8px rgba(59,130,246,0.45))`（blue）或 `rgba(6,182,212,0.5)`（cyan）
- 主走线/曲线用渐变描边：`<linearGradient>` blue `#3b82f6` → cyan `#06b6d4`（即 `--gradient-current`）

### 2.3 粒子
- 每个动画 8–12 颗低透明度圆点（r=1–2），`opacity 0.15–0.35`，缓慢漂移（GSAP 往复 `y`/`x`，`duration 6–12s`）
- 仅装饰、不影响信息层级；`prefers-reduced-motion` 时静态

### 2.4 配色语义（硬约束）
| 色 | token | 用途 |
|----|-------|------|
| 蓝 | `--color-brand-accent-blue` #3b82f6 | 主框架、已到达路径、当前态边框 |
| 青 | `--color-brand-accent-cyan` #06b6d4 | 扫描光带、数据流、次级高亮 |
| 绿 | `--color-brand-accent-green` #10b981 | **仅**「验证通过/证明成立/安全」 |
| 琥珀 | `--color-brand-accent-amber` #f59e0b | 临界、饱和、接近上限 |
| 红 | `--color-brand-accent-red` #ef4444 | **仅**危险/阻断/违规/终止 |

> 移除：FSM 状态圈不再用 amber/orange 渐变序列表示进度；不再引用 `--color-brand-accent-purple`（与 blue 同值冗余）。

### 2.5 字体与字号
- 状态/数据/编号：`--font-family-code`（JetBrains Mono）
- 标题/说明：`--font-family-ui`（Inter）
- 最小字号 **11px**（贴近 `--text-caption 12px`）；主数值 ≥ 16px；禁止 8–9px
- 对齐：SVG 文字统一 `dominantBaseline` 显式声明，避免 baseline 漂移

---

## 3. GrayCodeFSM — 电路走线状态机

**现状问题**：直线网格像教科书；圆内双层文字拥挤；amber/orange 越界用色；HALT 用 emoji。

### 3.1 布局
- 保留 10 态线性流程（易懂基线），连线改**贝塞尔弯曲走线**（控制点下垂，PCB trace 感），走线下垫一条暗色「底轨」（双线叠描）
- 状态节点：圆内**只放格雷码**（mono 18px），状态名移到**圆下方**（mono/UI 11px，`text-muted`），一行一个信息
- 节点半径 24（当前 30）

### 3.2 状态与走线配色
- 未到达：节点 `bg-code` + 暗边框；走线 `border` 色虚线
- 已到达：节点 `blue` 描边 + 淡发光；走线 `blue` 实线（渐变描边）
- 当前：节点 `cyan` 高亮环 + 呼吸脉冲（GSAP 反复 scale/opacity）；当前走线亮 `cyan`
- HALT 终点（id9）：节点 `red` 发光 + 外环；锁 emoji 替换为红色 **「HALT」** 文字（mono 10px 圆角标签）

### 3.3 位跳转可视化（汉明距离 = 1）
- 节点上 4 个 bit 方块保留（底部面板），但跳转时**翻转位用 cyan 闪一下**（GSAP `attr fill` + 回弹），替代走线上的「bit X」文字徽章（徽章会挡走线，移除）
- 走线激活时叠加**流光**：`stroke-dasharray` 虚线段沿路径流动（GSAP `stroke-dashoffset` 循环）

### 3.4 叙事
- 背景细网格 + 每态一个极淡的发光节点（已到达区域「点亮」）
- 滚动 scrub 语义不变：走线逐段亮起、节点逐个激活

---

## 4. TLAExplorer — 雷达扫描状态空间

**现状问题**：24 格方阵像表格；扫描线朴素；数字小。

### 4.1 布局
- 保持 6×4 = 24 格（状态空间计数是核心），格子改**圆角节点 + 发光描边**
- 节点编号 mono 11px，弱色
- 背景细网格 + 中心渐隐的同心环（`stroke rgba(6,182,212,0.05)`，半径 60/120/180）营造雷达场

### 4.2 扫描推进
- 扫描线改**青色光带**：主线 + 前缘亮边 + 2 条残影线（opacity 递减），像雷达扫过
- 已扫描节点：`blue` 淡入填充 + 微发光；当前节点：`cyan` 亮环
- 进度 `X/24` 与违规数显示在底部 bar，bar 内加**青色进度填充**随扫描增长

### 4.3 违规阻断
- 未扫到的违规节点：预置**暗红虚线环**（「禁航区」标记）
- 扫描命中时：**红圈爆点**（GSAP 圆环 10→18 扩散 + opacity 衰减）→ 节点转红实心 + `✕` 持久标记
- 底部 invariants 列表：命中对应违规时，该条左侧标记点亮为红（强化关联）

---

## 5. ConvergenceChart — 信号频谱收敛

**现状问题**：朴素折线；公式孤悬；饱和点不明显。

### 5.1 曲线
- FNR/FPR 曲线改**渐变描边**（blue→cyan）+ `drop-shadow` 发光
- 曲线到 x 轴之间加**渐变面积填充**（同色系 alpha 0.12→0），像信号频谱
- 滚动 scrub 语义不变：dashoffset 绘制两条曲线（fpr 略滞后）

### 5.2 抖动 → 收敛叙事
- 前段（0–60 轮）叠加**噪点粒子**（沿曲线小幅抖动），随收敛粒子淡出，体现「从抖动到平滑」
- 饱和点 ~175：**琥珀色里程碑发光节点**（圆环 + 标签「饱和」），曲线进入稳态后节点常亮
- 终点标注：曲线尾端小标签 `FNR 2%` / `FPR 1%`（mono 11px）

### 5.3 公式与达标
- 公式卡片：等号右侧随滚动**逐段浮现**（cyan 高亮），保留 Lyapunov 证明叙事
- 加一条**阈值虚线**（如 FNR 5% 目标线，`text-muted`），曲线穿越后显示 green **「达标」** 标记（green 语义合规）

---

## 6. 品牌合规检查单（实现时逐项过）

- [ ] FSM 移除 amber/orange 渐变状态序列、移除 purple token 引用
- [ ] 所有 SVG 文字改用 `--font-family-code` / `--font-family-ui`，字号 ≥ 11px
- [ ] green 仅用于「安全/通过/证明成立」；red 仅用于「危险/阻断/终止」；amber 仅用于「临界/饱和」
- [ ] 动效优先 `transform`/`opacity`；`stroke-dashoffset`、`attr r` 保留但减少
- [ ] 背景网格/发光/粒子均用品牌 token 的 alpha 值，不用纯黑 `#000`
- [ ] 移除 emoji（🔒）改用图标化文字（HALT）
- [ ] 尊重 `prefers-reduced-motion`（粒子和流光关闭，保留静态高亮）
- [ ] 保持滚动 scrub（GSAP timeline）驱动方式不变

---

## 7. 实现顺序（确认设计后）

1. 建共享视觉模块：网格 pattern、渐变 defs、发光 filter、粒子组件、配色常量（`animations/shared/`）
2. FSM 重设计 → 3. TLA 重设计 → 4. Convergence 重设计
5. Playwright 验证：滚动 scrub 正常 + 品牌 token 全引用 + 无文字溢出
6. 三张视口截图供肉眼复查（`p3-proto/` 目录）

## 8. 待确认
- 三个动画的具体视觉方向（本稿为推荐方案）
- 饱和点是否用琥珀「里程碑」或蓝「稳态」标记
- TLA 雷达同心环是否保留（偏装饰，可删）
