import { useState, useEffect, useCallback, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CircuitDefs from "../shared/defs";
import Particles from "../shared/Particles";
import { BLUE, RED, FONT_CODE, FONT_UI } from "../shared/tokens";

// 金棕 diorama palette（对齐 maref-landing 视觉基准 — 语义色映射品牌 token，随 data-theme 切换深浅）
const GOLD = "var(--color-brand-accent-blue)";
const GOLD_BRIGHT = "var(--color-ice-mist)";
const GOLD_DIM = "var(--color-brand-accent-purple)";
const GOLD_TINT = "rgba(201,168,76,0.14)";
const GOLD_TINT_2 = "rgba(201,168,76,0.20)";
const BG_CARD = "var(--surface-trench)";
const INK = "var(--color-snow-sheet)";
const INK_SOFT = "var(--color-brand-text-secondary)";
const INK_DIM = "var(--color-brand-text-muted)";
const HALT_RED = "#ef4444";
const HALT_TINT = "rgba(239,68,68,0.16)";

interface Content {
  badge: string;
  title: string;
  subtitle: string;
  scrollHint: string;
  stateNames: string[];
  stateBlurbs: string[];
  copyOf: string;
  legendCurrent: string;
  legendPath: string;
  legendHalt: string;
  legendHamming: string;
  autoPlay: string;
  step: string;
  reset: string;
  bottomBar: string;
}

interface Props {
  content: Content;
  scrollDriven?: boolean;
  /** 受控模式：不建 ScrollTrigger，由首页场景链总线注入 0..1 进度（方案 A） */
  controlled?: boolean;
}

const STATES = [
  { id: 0, grayCode: "0000", isHalt: false },
  { id: 1, grayCode: "0001", isHalt: false },
  { id: 2, grayCode: "0011", isHalt: false },
  { id: 3, grayCode: "0010", isHalt: false },
  { id: 4, grayCode: "0110", isHalt: false },
  { id: 5, grayCode: "0111", isHalt: false },
  { id: 6, grayCode: "0101", isHalt: false },
  { id: 7, grayCode: "0100", isHalt: false },
  { id: 8, grayCode: "1100", isHalt: false },
  { id: 9, grayCode: "1101", isHalt: true },
];

function getChangedBit(from: string, to: string): number {
  for (let i = 0; i < 4; i++) {
    if (from[i] !== to[i]) return i;
  }
  return -1;
}

/** Layout grid positions (grid units, not pixels) */
const LAYOUT_POSITIONS = [
  { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 },
  { x: 0.5, y: 1 }, { x: 1.5, y: 1 }, { x: 2.5, y: 1 }, { x: 3.5, y: 1 },
  { x: 4.5, y: 0.5 },
];

// 氛围粒子：固定种子生成（对齐 maref-landing seedParticles），CSS fsm-drift 漂移
const PARTICLE_SEEDS = [7, 23, 41, 58, 71, 88, 12, 34, 52, 66, 83, 95, 18, 29, 47, 63];
const PARTICLES = Array.from({ length: 16 }, (_, k) => {
  const kind = ["dot", "dot", "ring"][k % 3];
  const left = PARTICLE_SEEDS[k % PARTICLE_SEEDS.length];
  const top = Math.round(((PARTICLE_SEEDS[(k * 3) % PARTICLE_SEEDS.length] * 1.3) % 100) * 10) / 10;
  const sc = (0.5 + ((PARTICLE_SEEDS[(k * 5) % PARTICLE_SEEDS.length] % 60) / 60) * 1.1).toFixed(2);
  const dur = 14 + (PARTICLE_SEEDS[(k * 7) % PARTICLE_SEEDS.length] % 22);
  const delay = -((PARTICLE_SEEDS[(k * 2) % PARTICLE_SEEDS.length] % dur));
  return { kind, left, top, sc, dur, delay };
});

export default function GrayCodeFSM({ content, scrollDriven = false, controlled = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stRef = useRef<{ start: number; end: number } | null>(null);
  const [current, setCurrent] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [flash, setFlash] = useState(-1);
  // 首渲染恒 false（SSR 无 window），hydrate 后经 useEffect 检测系统 reduced-motion → 避免 hydration mismatch
  const [prefersReduced, setPrefersReduced] = useState(false);

  // 路点跳转：平滑滚动到对应状态进度（scroll-world 规范 §6）
  const jumpTo = (i: number) => {
    const st = stRef.current;
    if (!st) return;
    const top = st.start + (i / (STATES.length - 1)) * (st.end - st.start);
    window.scrollTo({ top, behavior: "smooth" });
  };

  const stepForward = useCallback(() => {
    const next = current < 9 ? current + 1 : 9;
    if (next > current) {
      const cb = getChangedBit(STATES[current].grayCode, STATES[next].grayCode);
      setFlash(cb);
      setTimeout(() => setFlash(-1), 700);
    }
    setCurrent(next); // HALT is absorbing
  }, [current]);

  const reset = useCallback(() => {
    setCurrent(0);
    setFlash(-1);
    setAutoPlay(true);
  }, []);

  const handleStep = () => {
    setAutoPlay(false);
    stepForward();
  };

  useEffect(() => {
    if (!autoPlay || current >= 9) return;
    const t = setTimeout(() => stepForward(), 2600);
    return () => clearTimeout(t);
  }, [autoPlay, current, stepForward]);

  // reduced-motion 监听：延迟应用到 hydrate 后（SSR 首渲染与 client 首渲染统一）
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setPrefersReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Scroll-driven / 受控（方案 A）: 连续镜头飞行—— scrub 或总线注入推进状态 + 慢推近 + copy 流动 + 氛围层
  useEffect(() => {
    const el = containerRef.current;
    if ((!scrollDriven && !controlled) || !el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 860px), (pointer: coarse)").matches;
    setAutoPlay(false);
    setCurrent(0);
    setFlash(-1);
    gsap.registerPlugin(ScrollTrigger);

    const bus = (window as any).__marefBus ??= {};

    const ctx = gsap.context(() => {
      const states = gsap.utils.toArray<SVGGElement>("[data-state]", el);
      const arrows = gsap.utils.toArray<SVGGElement>("[data-arrow]", el);
      const bits = gsap.utils.toArray<SVGRectElement>("[data-fsm-bit]", el);
      const bitFlashes = gsap.utils.toArray<SVGRectElement>("[data-fsm-bitflash]", el);
      const rings = gsap.utils.toArray<SVGCircleElement>('[data-fsm="ring"]', el);
      const currentText = el.querySelector<SVGTextElement>("[data-fsm-current]");
      const svgWrap = el.querySelector<HTMLDivElement>("[data-fsm-svgwrap]");
      const copyEl = el.querySelector<HTMLDivElement>("[data-fsm-copy]");
      const copyNum = el.querySelector<HTMLElement>("[data-fsm-copynum]");
      const copyName = el.querySelector<HTMLElement>("[data-fsm-copyname]");
      const copyBlurb = el.querySelector<HTMLParagraphElement>("[data-fsm-copyblurb]");
      const copyIdx = el.querySelector<HTMLSpanElement>("[data-fsm-copyidx]");
      const copyEyebrow = el.querySelector<HTMLElement>("[data-fsm-copyeyebrow]");
      const progressBar = el.querySelector<HTMLSpanElement>("[data-fsm-progress]");
      const hintEl = el.querySelector<HTMLDivElement>("[data-fsm-hint]");
      const particlesEl = el.querySelector<HTMLDivElement>("[data-fsm-particles]");
      const routeDots = gsap.utils.toArray<HTMLButtonElement>("[data-fsm-route-dot]", el);
      let lastApplied = -1;
      let lastCopy = -1;
      const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
      // linger 缓动（scroll-world 规范 §3）：中段（pr≈0.5）斜率小 → 镜头停留，两端快
      const lingerEase = (x: number, L = 0.35) => {
        L = Math.min(Math.max(L, 0), 1);
        const c = x - 0.5;
        return (1 - L) * x + L * (4 * c * c * c + 0.5);
      };

      // 统一进度应用：scrollDriven（scrub）与受控（总线注入）共用同一映射，保证节点/文案/路点严格同步
      const applyProgress = (pr: number) => {
        if (progressBar) progressBar.style.transform = `scaleX(${pr.toFixed(3)})`;
        if (hintEl) hintEl.style.opacity = String(1 - Math.min(1, pr / 0.05));
        if (particlesEl) particlesEl.style.transform = `translate3d(0, ${(-pr * 30).toFixed(2)}px, 0)`;
        if (reduced) return;
        // linger 手感：镜头/文案走 lingerEase（中段停留），滚动条/氛围走原始 pr
        const p = lingerEase(pr, 0.35);
        // 状态推进：统一以 p 为唯一来源，保证节点/文案/路点严格同步
        const raw = p * (STATES.length - 1);
        const idx = Math.min(STATES.length - 1, Math.round(raw));
        if (idx !== lastApplied) {
          lastApplied = idx;
          applyState(idx);
          routeDots.forEach((d, k) => d.classList.toggle("is-active", k === idx));
        }
        // copy 随镜头连续流动：描述在状态切换点更新（切换处 opacity 极低 → 连续过渡），
        // 容器 opacity/位移用 maref-landing 连续函数驱动（中段峰值 + 随镜头浮动）
        if (copyEl) {
          if (idx !== lastCopy) {
            lastCopy = idx;
            const label = String(idx + 1).padStart(2, "0");
            if (copyNum) copyNum.textContent = STATES[idx].grayCode;
            if (copyName) copyName.textContent = content.stateNames[idx];
            if (copyBlurb) copyBlurb.textContent = content.stateBlurbs[idx];
            if (copyIdx) copyIdx.textContent = label;
            if (copyEyebrow) copyEyebrow.textContent = `GRAY CODE · STATE ${label}`;
          }
          const dist = Math.abs(raw - idx); // 0..0.5，状态中点最亮
          const cop = smooth(1 - dist / 0.6);
          copyEl.style.opacity = String(cop);
          // 保留 CSS 垂直居中基准（桌面 -50% / 移动端 0），叠加随镜头浮动量
          copyEl.style.transform = `translateY(calc(${isMobile ? "0px" : "-50%"} + ${((0.5 - p) * 4).toFixed(3)}vh))`;
          copyEl.style.pointerEvents = cop > 0.5 ? "auto" : "none";
        }
        // 受控推近：慢推近跟随进度（scrollDriven 由下方 tl.fromTo 承担）
        if (controlled && svgWrap) {
          gsap.set(svgWrap, { scale: 1.03 + 0.12 * p, x: `${(-2 * p).toFixed(3)}vw` });
        }
      };

      const applyState = (n: number) => {
        rings.forEach((r) => r.classList.remove("fsm-pulse"));

        states.forEach((g) => {
          const i = Number(g.getAttribute("data-state"));
          const base = g.querySelector('[data-fsm="base"]');
          const reached = g.querySelector('[data-fsm="reached"]');
          const cur = g.querySelector('[data-fsm="cur"]');
          const ring = g.querySelector('[data-fsm="ring"]');
          const glow = g.querySelector('[data-fsm="glow"]');
          const halt = g.querySelector('[data-fsm="halt"]');
          const highlight = g.querySelector('[data-fsm="highlight"]');
          const isCurrent = i === n;
          const isReached = i <= n;
          const isHalt = i === STATES.length - 1;
          const rr = isCurrent ? 26 : 24;

          [base, reached, cur].forEach((c) => c && gsap.to(c, { attr: { r: rr }, duration: 0.3, ease: "power2.out" }));
          if (base) gsap.to(base, { opacity: 1, duration: 0.3 });
          if (reached) gsap.to(reached, { opacity: isReached ? 1 : 0, duration: 0.3 });
          if (cur) gsap.to(cur, { opacity: isCurrent ? 1 : 0, duration: 0.3 });
          if (ring) gsap.to(ring, { opacity: isCurrent ? 1 : isHalt && isReached ? 1 : 0, duration: 0.3 });
          if (glow) gsap.to(glow, { opacity: isCurrent ? 0.45 : isReached ? (isHalt ? 0.5 : 0.2) : 0, duration: 0.3 });
          if (halt) gsap.to(halt, { opacity: isHalt && isReached ? 1 : 0, duration: 0.3 });
          if (highlight) gsap.to(highlight, { opacity: isCurrent ? 0.6 : isReached ? 0.28 : 0, duration: 0.3 });
          // 场景生命感：已点亮节点发光层持续呼吸（transform scale，不动 opacity）
          glow?.classList.toggle("fsm-glow-breathe", isReached);
        });

        // 呼吸脉冲：仅当前非 HALT 节点
        if (n < STATES.length - 1) {
          states[n]?.querySelector('[data-fsm="ring"]')?.classList.add("fsm-pulse");
        }

        arrows.forEach((g) => {
          const i = Number(g.getAttribute("data-arrow"));
          const base = g.querySelector('[data-fsm="arrow-base"]');
          const reached = g.querySelector('[data-fsm="arrow-reached"]');
          const live = g.querySelector('[data-fsm="arrow-live"]');
          const flow = g.querySelector('[data-fsm="arrow-flow"]');
          const isLive = n === i + 1;
          const isReached = n > i;
          if (base) gsap.to(base, { opacity: isReached ? 0 : 1, duration: 0.3 });
          if (reached) gsap.to(reached, { opacity: isReached && !isLive ? 0.55 : 0, duration: 0.3 });
          if (live) gsap.to(live, { opacity: isLive ? 1 : 0, duration: 0.3 });
          // 已点亮走线：弱流光持续流动（场景生命感）
          if (flow) gsap.to(flow, { opacity: isReached && !isLive ? 0.3 : 0, duration: 0.3 });
        });

        if (currentText) currentText.textContent = STATES[n].grayCode;

        // 位方块：翻转位用 cyan 叠加闪（opacity 闪，动效优先 opacity）
        const prevCode = n > 0 ? STATES[n - 1].grayCode : null;
        bits.forEach((b, idx) => {
          const on = STATES[n].grayCode[idx] === "1";
          gsap.to(b, { opacity: on ? 0.85 : 0.18, duration: 0.25 });
        });
        bitFlashes.forEach((f, idx) => {
          const flipped = !!prevCode && prevCode[idx] !== STATES[n].grayCode[idx];
          if (flipped) {
            gsap.fromTo(f, { opacity: 0.75 }, { opacity: 0, duration: 0.6, ease: "power2.out", immediateRender: true });
          } else {
            gsap.to(f, { opacity: 0, duration: 0.1, overwrite: true });
          }
        });
      };

      // 滚动锚点：仅 scrollDriven 分支建立（受控分支不产生滚动空间，锚点由首页整链掌控）
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyProgress(self.progress),
        },
      });

      if (controlled) {
        // 受控模式：注册到场景链总线，进度由首页整链 timeline 统一注入
        if (reduced) {
          // reduced-motion 受控：静态最终态（HALT）全亮，无推进运动
          applyState(STATES.length - 1);
          const label = String(STATES.length).padStart(2, "0");
          if (copyNum) copyNum.textContent = STATES[STATES.length - 1].grayCode;
          if (copyName) copyName.textContent = content.stateNames[STATES.length - 1];
          if (copyBlurb) copyBlurb.textContent = content.stateBlurbs[STATES.length - 1];
          if (copyIdx) copyIdx.textContent = label;
          if (copyEyebrow) copyEyebrow.textContent = `GRAY CODE · STATE ${label}`;
          if (copyEl) gsap.set(copyEl, { opacity: 1, y: 0 });
          gsap.set(svgWrap, { scale: 1, y: 0 });
        } else {
          bus.fsm = applyProgress;
        }
        stRef.current = null;
        return;
      }

      // reduced-motion：静态最终态（HALT）全亮，无推近/无 scrub 运动
      if (reduced) {
        // 静态最终态：HALT 全亮 + 文案全亮，无 scrub/推近运动
        applyState(STATES.length - 1);
        const label = String(STATES.length).padStart(2, "0");
        if (copyNum) copyNum.textContent = STATES[STATES.length - 1].grayCode;
        if (copyName) copyName.textContent = content.stateNames[STATES.length - 1];
        if (copyBlurb) copyBlurb.textContent = content.stateBlurbs[STATES.length - 1];
        if (copyIdx) copyIdx.textContent = label;
        if (copyEyebrow) copyEyebrow.textContent = `GRAY CODE · STATE ${label}`;
        if (copyEl) gsap.set(copyEl, { opacity: 1, y: 0 });
        gsap.set(svgWrap, { scale: 1, y: 0 });
        stRef.current = null;
        return;
      }

      stRef.current = tl.scrollTrigger ?? null;

      // 连续飞行推近：maref-landing still 推近（scale 1.03→1.15 + x -2vw），整链慢推，非逐段
      if (svgWrap) tl.fromTo(svgWrap, { scale: 1.03 }, { scale: 1.15, x: "-2vw", ease: "none", duration: 1 }, 0);
    }, el);
    return () => { stRef.current = null; ctx.revert(); if (bus.fsm) delete bus.fsm; };
  }, [scrollDriven, controlled]);

  const reduced = prefersReduced;

  const baseW = 1000;
  const baseH = 460;
  const cx = 300;
  const cy = 96;
  const gapX = 130;
  const gapY = 136;

  function pos(id: number): { x: number; y: number } {
    const l = LAYOUT_POSITIONS[id];
    return { x: cx + l.x * gapX, y: cy + l.y * gapY };
  }

  // 贝塞尔弯曲走线，控制点下垂（PCB trace 感）
  function tracePath(from: { x: number; y: number }, to: { x: number; y: number }) {
    const mx = (from.x + to.x) / 2;
    const dipY = Math.max(from.y, to.y) + 28;
    return `M ${from.x} ${from.y} Q ${mx} ${dipY} ${to.x} ${to.y}`;
  }

  // scrollDriven 时渲染中性态（全部未激活），由 GSAP 从 scroll 0 点亮
  const vCur = scrollDriven || controlled ? -1 : current;

  const showAtmo = scrollDriven || controlled;

  return (
    <div ref={containerRef} className={controlled ? "fsm-ctrl-stage" : scrollDriven ? "fsm-scroll-stage" : "py-24 px-6"} id="gray-code-fsm">
      <style>{`
        @keyframes fsm-flow { to { stroke-dashoffset: -24; } }
        .fsm-live-flow { stroke-dasharray: 10 14; animation: fsm-flow 1.2s linear infinite; }
        .fsm-weak-flow { stroke-dasharray: 6 14; animation: fsm-flow 2.2s linear infinite; }
        @keyframes fsm-pulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.12); opacity: 0.3; }
        }
        .fsm-pulse {
          animation: fsm-pulse 1.8s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes fsm-glow-breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.18); }
        }
        .fsm-glow-breathe {
          animation: fsm-glow-breathe 3.6s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .fsm-scroll-stage {
          min-height: 220vh;
          position: relative;
        }
        .fsm-ctrl-stage {
          height: 100vh;
          position: relative;
          overflow: hidden;
          padding: 3rem 0 2rem;
        }
        .fsm-scroll-sticky {
          position: sticky;
          top: 0;
          min-height: 100vh;
          overflow: hidden;
          padding: 3rem 0 2rem;
        }
        .fsm-inner {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: var(--content-max);
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
        }
        /* 视觉主体右移，给左侧 copy 让出独立区（版面通透，避免叠压）。
           宽度收窄为 calc(100% - gap)：右边界与父容器对齐，防止 w-full + margin-left 向右溢出 stage。 */
        .fsm-inner [data-fsm-svgwrap] {
          --fsm-gap: clamp(0px, 17vw, 240px);
          margin-left: var(--fsm-gap);
          width: calc(100% - var(--fsm-gap));
        }
        /* —— 氛围层（scroll-world 规范 §6，maref-landing sw-sky 复刻）—— */
        .fsm-atmo {
          position: absolute;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background:
            linear-gradient(178deg, rgba(201,168,76,0.06) 0%, transparent 58%, rgba(201,168,76,0.03) 100%),
            radial-gradient(60% 42% at 72% 14%, rgba(201,168,76,0.07), transparent 72%),
            radial-gradient(46% 34% at 50% 50%, rgba(201,168,76,0.04), transparent 72%);
        }
        .fsm-particles {
          position: absolute;
          inset: -6% -2%;
          z-index: 0;
          overflow: hidden;
          pointer-events: none;
          will-change: transform;
        }
        .fsm-pt {
          position: absolute;
          width: 13px;
          height: 13px;
          transform: scale(var(--ps, 1));
          opacity: 0;
          animation: fsm-drift linear infinite;
        }
        .fsm-pt::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 50%;
        }
        .fsm-pt--dot::before {
          background: radial-gradient(circle at 34% 30%, rgba(201,168,76,0.42), rgba(0, 0, 0, 0.9) 82%);
        }
        .fsm-pt--ring::before {
          background: transparent;
          border: 2px solid rgba(201,168,76,0.38);
        }
        @keyframes fsm-drift {
          0% { opacity: 0; transform: scale(var(--ps,1)) translate(0, 12vh) rotate(0); }
          12% { opacity: 0.38; }
          88% { opacity: 0.34; }
          100% { opacity: 0; transform: scale(var(--ps,1)) translate(4vw, -22vh) rotate(210deg); }
        }
        .fsm-progress {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: rgba(201,168,76,0.14);
          z-index: 60;
        }
        .fsm-progress span {
          display: block; height: 100%; width: 100%;
          transform-origin: 0 50%; transform: scaleX(0);
          background: linear-gradient(90deg, #c9a84c, #e8c547);
        }
        .fsm-route {
          position: absolute;
          right: 10px; top: 50%;
          transform: translateY(-50%);
          display: flex; flex-direction: column; gap: 10px;
          padding: 14px 8px;
          z-index: 50;
        }
        .fsm-route::before {
          content: ""; position: absolute; left: 50%; top: 16px; bottom: 16px;
          width: 1px; transform: translateX(-50%);
          background: #c9a84c; opacity: 0.18;
        }
        .fsm-route__dot {
          position: relative; border: 0; background: transparent; cursor: pointer;
          width: 14px; height: 14px; display: grid; place-items: center;
          padding: 0;
        }
        .fsm-route__dot i {
          width: 7px; height: 7px; border-radius: 50%;
          background: rgba(160,152,136,0.35);
          transition: transform 0.3s, background 0.3s, box-shadow 0.3s;
        }
        .fsm-route__dot:hover i { transform: scale(1.25); background: #e8c547; }
        .fsm-route__dot.is-active i {
          background: #e8c547;
          transform: scale(1.5);
          box-shadow: 0 0 0 4px rgba(232,197,71,0.2);
        }
        .fsm-route__label {
          position: absolute; right: 20px; top: 50%;
          transform: translateY(-50%) translateX(6px);
          white-space: nowrap; font-size: 11px; font-weight: 600;
          color: ${INK_DIM};
          background: color-mix(in srgb, var(--surface-abyss) 85%, transparent);
          padding: 3px 9px; border-radius: 999px;
          opacity: 0; pointer-events: none;
          transition: opacity 0.25s, transform 0.25s;
          border: 1px solid rgba(201,168,76,0.25);
        }
        .fsm-route__dot:hover .fsm-route__label,
        .fsm-route__dot.is-active .fsm-route__label { opacity: 1; transform: translateY(-50%) translateX(0); }
        /* —— copy 面板（maref-landing 左侧四层排版 + 遮罩 + 通透感）—— */
        .fsm-copy-mask {
          position: absolute;
          inset: 0;
          z-index: 24;
          pointer-events: none;
          background: linear-gradient(90deg, var(--surface-abyss) 0%, color-mix(in srgb, var(--surface-abyss) 72%, transparent) 40%, color-mix(in srgb, var(--surface-abyss) 28%, transparent) 68%, transparent 100%);
          width: min(46vw, 560px);
        }
        .fsm-copy {
          position: absolute;
          left: clamp(18px, 5vw, 64px);
          top: 50%;
          transform: translateY(-50%);
          width: min(42vw, 460px);
          text-align: left;
          opacity: 0;
          z-index: 25;
          will-change: opacity, transform;
          pointer-events: none;
        }
        .fsm-copy__num {
          font-family: var(--font-family-code);
          font-size: 0.74rem;
          letter-spacing: 0.12em;
          color: ${INK_DIM};
        }
        .fsm-copy__eyebrow {
          display: block;
          margin-top: 18px;
          font-family: var(--font-family-code);
          font-weight: 700;
          font-size: 0.8rem;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: ${GOLD};
        }
        .fsm-copy__title {
          font-family: var(--font-family-ui);
          font-weight: 700;
          color: ${INK};
          font-size: clamp(1.9rem, 4.4vw, 3.2rem);
          line-height: 1.05;
          margin: 12px 0 0;
          letter-spacing: -0.01em;
          text-shadow: 0 2px 24px color-mix(in srgb, var(--surface-abyss) 85%, transparent);
        }
        .fsm-copy__body {
          margin-top: 16px;
          font-size: clamp(0.95rem, 1.2vw, 1.08rem);
          line-height: 1.6;
          color: color-mix(in srgb, var(--color-snow-sheet) 78%, transparent);
          max-width: 40ch;
          text-shadow: 0 1px 12px color-mix(in srgb, var(--surface-abyss) 90%, transparent);
        }
        .fsm-copy__tags {
          list-style: none;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin: 22px 0 0;
          padding: 0;
        }
        .fsm-copy__tags li {
          font-size: 0.8rem;
          font-weight: 600;
          color: rgba(201,168,76,0.92);
          padding: 6px 13px;
          border-radius: 999px;
          background: rgba(201,168,76,0.12);
          border: 1px solid rgba(201,168,76,0.3);
        }
        /* —— 滚动提示（maref-landing sw-hint 复刻，0.5vh 内淡出）—— */
        .fsm-hint {
          position: absolute;
          left: 50%;
          bottom: calc(26px + env(safe-area-inset-bottom));
          transform: translateX(-50%);
          z-index: 30;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          font-family: var(--font-family-code);
          font-size: 11px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: ${INK_DIM};
          opacity: 1;
          transition: opacity 0.3s;
          pointer-events: none;
        }
        .fsm-hint i {
          width: 22px;
          height: 34px;
          border-radius: 12px;
          border: 2px solid rgba(160, 152, 136, 0.28);
          position: relative;
        }
        .fsm-hint i::after {
          content: "";
          position: absolute;
          left: 50%;
          top: 7px;
          width: 4px;
          height: 7px;
          border-radius: 2px;
          background: #e8c547;
          transform: translateX(-50%);
          animation: fsm-wheel 1.7s ease-in-out infinite;
        }
        @keyframes fsm-wheel {
          0% { opacity: 0; top: 6px; }
          40% { opacity: 1; }
          100% { opacity: 0; top: 17px; }
        }
        /* —— 移动端降级（scroll-world 规范 §8.1）：copy 锚底、遮罩切底部、关粒子、路点触控加大 —— */
        @media (max-width: 860px), (pointer: coarse) {
          .fsm-scroll-sticky { padding: 2.5rem 0.75rem 0; }
          .fsm-inner [data-fsm-svgwrap] { margin-left: 0; width: 100%; }
          .fsm-inner { justify-content: flex-end; padding-bottom: 16dvh; }
          .fsm-copy {
            left: 0;
            right: 0;
            margin: 0 auto;
            top: auto;
            bottom: clamp(56px, 12dvh, 110px);
            width: min(86vw, 420px);
            text-align: center;
          }
          .fsm-copy__title { font-size: clamp(1.9rem, 7.5vw, 2.7rem); }
          .fsm-copy__body { margin-inline: auto; }
          .fsm-copy__tags { justify-content: center; }
          .fsm-copy-mask {
            width: 100%;
            background: linear-gradient(0deg, var(--surface-abyss) 0%, color-mix(in srgb, var(--surface-abyss) 72%, transparent) 34%, transparent 70%);
          }
          .fsm-particles { display: none; }
          .fsm-route { right: 4px; gap: 6px; padding: 10px 6px; }
          .fsm-route__dot { width: 28px; height: 28px; }
          .fsm-route__label { display: none; }
          .fsm-hint { bottom: calc(14px + env(safe-area-inset-bottom)); }
        }
        @media (prefers-reduced-motion: reduce) {
          .fsm-glow-breathe, .fsm-weak-flow, .fsm-live-flow, .fsm-hint i::after { animation: none; }
          .fsm-pt, .fsm-hint { display: none; }
        }
      `}</style>

      <div className={controlled ? "" : scrollDriven ? "fsm-scroll-sticky" : "mx-auto max-w-(--content-max)"}>
        {/* 氛围层（scroll-world §6）：固定于 sticky 容器，随镜头贯穿 */}
        {showAtmo && <div className="fsm-atmo" aria-hidden="true" />}
        {showAtmo && (
          <div className="fsm-particles" data-fsm-particles aria-hidden="true">
            {PARTICLES.map((p, k) => (
              <span
                key={k}
                className={`fsm-pt fsm-pt--${p.kind}`}
                style={{ left: `${p.left}%`, top: `${p.top}%`, "--ps": p.sc, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` } as CSSProperties}
              />
            ))}
          </div>
        )}
        {showAtmo && !controlled && <div className="fsm-progress" aria-hidden="true"><span data-fsm-progress /></div>}
        {showAtmo && !controlled && (
          <nav className="fsm-route" aria-label={content.title}>
            {content.stateNames.map((name, i) => (
              <button key={i} className="fsm-route__dot" data-fsm-route-dot aria-label={name} onClick={() => jumpTo(i)}>
                <i />
                <span className="fsm-route__label">{String(i + 1).padStart(2, "0")} · {name}</span>
              </button>
            ))}
          </nav>
        )}
        {showAtmo && !controlled && <div className="fsm-hint" data-fsm-hint>{content.scrollHint}<i /></div>}
        <div className={scrollDriven || controlled ? "fsm-inner" : ""}>
        {/* Badge + Title —— 仅非 scroll / 非受控模式显示；scroll-world 由左侧 copy 承担标题（对齐 maref-landing） */}
        {!scrollDriven && !controlled && (
          <div className="text-center mb-8">
            <span
              className="inline-block text-xs font-semibold tracking-widest uppercase px-3 py-1 rounded-full mb-4"
              style={{ backgroundColor: "var(--color-brand-bg-code)", border: "1px solid var(--color-brand-border)", color: "var(--color-brand-accent-green)" }}
            >
              {content.badge}
            </span>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">{content.title}</h2>
            <p className="text-lg text-brand-text-secondary max-w-2xl mx-auto">{content.subtitle}</p>
          </div>
        )}

        {/* SVG */}
        <div className="overflow-x-auto md:overflow-visible w-full" data-fsm-svgwrap>
          <svg
            viewBox={`0 0 ${baseW} ${baseH}`}
            className="min-w-[540px] md:min-w-0 w-full max-h-[400px]"
            role="img"
            aria-label={content.title}
          >
            <CircuitDefs id="fsm" />
            <defs>
              {/* 金棕 diorama 背景（maref-landing：深棕渐变 + 金色网格 + 径向光晕） */}
              <linearGradient id="fsm-bg-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--surface-trench)" />
                <stop offset="100%" stopColor="var(--surface-abyss)" />
              </linearGradient>
              <pattern id="fsm-grid-gold" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(201,168,76,0.035)" strokeWidth="1" />
              </pattern>
              <radialGradient id="fsm-glow-gold" cx="50%" cy="42%" r="68%">
                <stop offset="0%" stopColor="rgba(201,168,76,0.06)" />
                <stop offset="55%" stopColor="rgba(201,168,76,0.025)" />
                <stop offset="100%" stopColor="transparent" />
              </radialGradient>
            </defs>
            {/* 深棕渐变底 + 金色网格 + 中心光晕（通透感） */}
            <rect width={baseW} height={baseH} fill="url(#fsm-bg-gold)" />
            <rect width={baseW} height={baseH} fill="url(#fsm-grid-gold)" />
            <rect width={baseW} height={baseH} fill="url(#fsm-glow-gold)" />
            <rect width={baseW} height={baseH} fill="none" stroke={GOLD_DIM} strokeOpacity="0.14" strokeWidth="1.5" />

            {/* 走线：底轨 + 虚线 base + 渐变 reached + cyan live 流光 */}
            {Array.from({ length: STATES.length - 1 }, (_, i) => {
              const from = pos(i);
              const to = pos(i + 1);
              const d = tracePath(from, to);
              const isLive = vCur === i + 1;
              const isReached = vCur > i;
              return (
                <g key={`arrow-${i}`} data-arrow={i}>
                  {/* 暗色底轨（金色微光） */}
                  <path d={d} fill="none" stroke="rgba(201,168,76,0.07)" strokeWidth="6" strokeLinecap="round" />
                  <path data-fsm="arrow-base" d={d} fill="none" stroke={GOLD_DIM} strokeWidth="2" strokeDasharray="5,7" opacity={isReached ? 0 : 0.4} style={scrollDriven ? undefined : { transition: "opacity 0.4s" }} />
                  <path data-fsm="arrow-reached" d={d} fill="none" stroke={GOLD} strokeWidth="2" opacity={isReached && !isLive ? 0.6 : 0} style={scrollDriven ? undefined : { transition: "opacity 0.4s" }} />
                  <path data-fsm="arrow-live" d={d} fill="none" stroke={GOLD_BRIGHT} strokeWidth="3" strokeLinecap="round" opacity={isLive ? 1 : 0} className="fsm-live-flow" style={scrollDriven ? undefined : { transition: "opacity 0.4s" }} />
                  {/* 已点亮走线：弱流光持续流动（场景生命感） */}
                  <path data-fsm="arrow-flow" d={d} fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" strokeDasharray="6 14" opacity={scrollDriven ? 0 : 0} className="fsm-weak-flow" />
                </g>
              );
            })}

            {/* 状态节点 */}
            {STATES.map((state, i) => {
              const p = pos(i);
              const isCurrent = vCur === i;
              const isReached = vCur >= i;
              const isHalt = state.isHalt;
              const reachedColor = isHalt ? RED : BLUE;
              return (
                <g key={`state-${i}`} data-state={i}>
                  {/* 呼吸光环（maref-landing halo：当前金 / HALT reached 红常亮） */}
                  <circle
                    data-fsm="ring"
                    cx={p.x} cy={p.y} r="34"
                    fill={isHalt ? HALT_RED : GOLD}
                    fillOpacity="0.14"
                    opacity={scrollDriven ? 0 : isCurrent ? 1 : isHalt && isReached ? 1 : 0}
                    className={scrollDriven ? undefined : isCurrent && !isHalt ? "fsm-pulse" : undefined}
                    style={scrollDriven ? undefined : { transition: "opacity 0.4s" }}
                  />
                  {/* 发光层（金晕） */}
                  <circle
                    data-fsm="glow"
                    cx={p.x} cy={p.y} r="30"
                    fill={reachedColor}
                    opacity={scrollDriven ? 0 : isCurrent ? 0.38 : isReached ? (isHalt ? 0.5 : 0.16) : 0}
                    style={scrollDriven ? undefined : { transition: "opacity 0.4s" }}
                  />
                  {/* 节点本体（深卡棕底） */}
                  <circle
                    data-fsm="base"
                    cx={p.x} cy={p.y} r={scrollDriven ? 24 : isCurrent ? 26 : 24}
                    fill={BG_CARD} stroke={GOLD_TINT_2} strokeWidth="1.5"
                    opacity="1"
                    style={scrollDriven ? undefined : { transition: "r 0.4s ease-in-out" }}
                  />
                  {/* 已到达叠层（金 tint，HALT 红 tint） */}
                  <circle
                    data-fsm="reached"
                    cx={p.x} cy={p.y} r="24"
                    fill={isHalt ? HALT_TINT : GOLD_TINT}
                    stroke={reachedColor} strokeWidth="1.5"
                    opacity={scrollDriven ? 0 : isReached ? 1 : 0}
                    style={scrollDriven ? undefined : { transition: "opacity 0.4s" }}
                  />
                  {/* 当前态描边叠层（亮金） */}
                  <circle
                    data-fsm="cur"
                    cx={p.x} cy={p.y} r="26"
                    fill="none" stroke={GOLD_BRIGHT} strokeWidth="2.5"
                    opacity={scrollDriven ? 0 : isCurrent ? 1 : 0}
                    style={scrollDriven ? undefined : { transition: "opacity 0.4s" }}
                  />
                  {/* 白高光点（maref-landing 光泽，左上） */}
                  <circle
                    data-fsm="highlight"
                    cx={p.x - 7} cy={p.y - 8} r="6"
                    fill={INK} fillOpacity="0.5"
                    opacity={scrollDriven ? 0 : isCurrent ? 0.6 : isReached ? 0.28 : 0}
                    style={scrollDriven ? undefined : { transition: "opacity 0.4s" }}
                  />
                  {/* 格雷码（圆内，亮金） */}
                  <text
                    x={p.x} y={p.y}
                    textAnchor="middle" dominantBaseline="central"
                    fontFamily={FONT_CODE} fontSize="18" fontWeight="600"
                    fill={isReached ? GOLD_BRIGHT : INK_DIM}
                    opacity={isReached ? 1 : 0.45}
                  >
                    {state.grayCode}
                  </text>
                  {/* 状态名（圆下方） */}
                  <text
                    x={p.x} y={p.y + 42}
                    textAnchor="middle" dominantBaseline="middle"
                    fontFamily={FONT_UI} fontSize="11"
                    fill={isReached ? INK_SOFT : INK_DIM}
                    opacity={isReached ? 1 : 0.5}
                  >
                    {content.stateNames[i]}
                  </text>
                  {/* HALT 文字标签 */}
                  {isHalt && (
                    <g data-fsm="halt" opacity={scrollDriven ? 0 : isReached ? 1 : 0} style={scrollDriven ? undefined : { transition: "opacity 0.4s" }}>
                      <rect x={p.x + 26} y={p.y - 9} width="46" height="18" rx="9" fill={HALT_TINT} stroke={HALT_RED} strokeWidth="1" />
                      <text x={p.x + 49} y={p.y + 1} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_CODE} fontSize="11" fontWeight="700" fill={HALT_RED}>HALT</text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 位面板（金棕） */}
            <g transform={`translate(14, ${baseH - 88})`}>
              <text x="0" y="0" fontFamily={FONT_UI} fontSize="12" fill={INK_SOFT} fontWeight="600">
                Current: <tspan data-fsm-current fontFamily={FONT_CODE} fill={GOLD_BRIGHT} fontWeight="700">{scrollDriven ? "0000" : STATES[current].grayCode}</tspan>
              </text>
              <g transform="translate(0, 12)">
                {Array.from({ length: 4 }, (_, b) => (
                  <g key={b}>
                    <rect
                      data-fsm-bit
                      x={b * 24} y="0" width="20" height="20" rx="4"
                      fill={scrollDriven ? INK_DIM : STATES[current].grayCode[b] === "1" ? GOLD : INK_DIM}
                      opacity={scrollDriven ? 0.18 : STATES[current].grayCode[b] === "1" ? 0.85 : 0.18}
                      style={scrollDriven ? undefined : { transition: "fill 0.3s, opacity 0.3s" }}
                    />
                    {/* 翻转位亮金闪（scroll 模式由 GSAP 控制 opacity） */}
                    <rect
                      data-fsm-bitflash
                      x={b * 24} y="0" width="20" height="20" rx="4"
                      fill={GOLD_BRIGHT}
                      opacity={scrollDriven ? 0 : flash === b ? 0.7 : 0}
                      style={scrollDriven ? undefined : { transition: "opacity 0.6s" }}
                    />
                  </g>
                ))}
                <text x="106" y="14" fontFamily={FONT_UI} fontSize="11" fill={INK_DIM}>{content.legendHamming}</text>
              </g>
            </g>

            {/* Legend（金棕） */}
            <g transform={`translate(${baseW - 214}, ${baseH - 94})`}>
              <circle cx="0" cy="0" r="5" fill={GOLD} />
              <text x="12" y="4" fontFamily={FONT_UI} fontSize="11" fill={INK_SOFT}>{content.legendCurrent}</text>
              <line x1="0" y1="20" x2="16" y2="20" stroke={GOLD} strokeWidth="2" />
              <text x="22" y="24" fontFamily={FONT_UI} fontSize="11" fill={INK_SOFT}>{content.legendPath}</text>
              <rect x="0" y="40" width="46" height="18" rx="9" fill={HALT_TINT} stroke={HALT_RED} strokeWidth="1" />
              <text x="54" y="49" fontFamily={FONT_UI} fontSize="11" fill={INK_SOFT}>{content.legendHalt}</text>
            </g>

            {/* 底部 mono 大标题条（maref-landing governance 复刻） */}
            <text
              x={baseW / 2}
              y={baseH - 18}
              textAnchor="middle"
              fontFamily={FONT_CODE}
              fontSize="15"
              fontWeight="500"
              fill={INK_DIM}
              letterSpacing="0.2em"
            >
              {content.bottomBar}
            </text>

            {/* 装饰粒子 */}
            <Particles width={baseW} height={baseH} seed={11} count={10} color="rgba(201,168,76,0.7)" />
          </svg>
        </div>

        {/* copy 面板已移至 sticky 直属（左侧四层排版） */}

        {/* Controls */}
        {!scrollDriven && !reduced && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button
              onClick={reset}
              className="px-4 py-2 text-sm rounded-lg border transition-colors hover:opacity-80"
              style={{ borderColor: "var(--color-brand-border)", color: "var(--color-brand-text-secondary)" }}
              disabled={current === 0 && autoPlay}
            >
              {content.reset}
            </button>

            <button
              onClick={() => setAutoPlay(!autoPlay)}
              className={`px-4 py-2 text-sm rounded-lg border transition-colors ${
                autoPlay
                  ? "border-brand-accent-green text-brand-accent-green"
                  : "text-brand-text-secondary border-brand-border hover:opacity-80"
              }`}
            >
              {autoPlay ? "⏸" : "▶"} {content.autoPlay}
            </button>

            <button
              onClick={handleStep}
              className="px-4 py-2 text-sm rounded-lg border text-brand-accent-blue border-brand-border hover:opacity-80 transition-colors"
              disabled={current >= 9}
              style={{ opacity: current >= 9 ? 0.4 : 1 }}
            >
              {content.step}
            </button>
          </div>
        )}
        </div>

        {/* copy 遮罩 + 左侧四层排版（maref-landing：num/eyebrow/title/body/tags） */}
        {showAtmo && (
          <>
            <div className="fsm-copy-mask" aria-hidden="true" />
            <div className="fsm-copy" data-fsm-copy aria-live="polite">
              <span className="fsm-copy__num"><span data-fsm-copyidx>1</span>{content.copyOf}</span>
              <span className="fsm-copy__eyebrow" data-fsm-copyeyebrow>GRAY CODE · STATE 01</span>
              <h3 className="fsm-copy__title" data-fsm-copyname>{content.stateNames[0]}</h3>
              <p className="fsm-copy__body" data-fsm-copyblurb>{content.stateBlurbs[0]}</p>
              <ul className="fsm-copy__tags">
                <li data-fsm-copynum>{STATES[0].grayCode}</li>
                <li>HD = 1</li>
                <li>TLA+</li>
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
