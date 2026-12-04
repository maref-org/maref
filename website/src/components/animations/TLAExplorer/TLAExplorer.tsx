import { useState, useEffect, useCallback, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CircuitDefs from "../shared/defs";
import Particles from "../shared/Particles";
import { FONT_CODE, FONT_UI } from "../shared/tokens";
import {
  GOLD, GOLD_BRIGHT, GOLD_DIM, GOLD_TINT, GOLD_TINT_2, GOLD_GRID,
  GOLD_TRACK, GOLD_GLOW, BG_GRAD_TOP, BG_GRAD_BOTTOM, BG_CARD,
  INK, INK_SOFT, INK_DIM, HALT_RED, HALT_TINT, GOLD_COPY_GRAD, GOLD_SKY,
} from "../shared/gold";

interface Content {
  badge: string;
  title: string;
  subtitle: string;
  checkedLabel: string;
  blockedLabel: string;
  violations: string[];
  run: string;
  reset: string;
}

interface Props {
  content: Content;
  scrollDriven?: boolean;
}

const GRID_COLS = 6;
const GRID_ROWS = 4;
const TOTAL = GRID_COLS * GRID_ROWS;
// States that violate a constitutional invariant — TLA+ model checker flags them
const ILLEGAL = [5, 13, 22];
const CELL = 44;
const GAP = 14;
const PAD = 40;
const W = PAD * 2 + GRID_COLS * CELL + (GRID_COLS - 1) * GAP;
const H = PAD * 2 + GRID_ROWS * CELL + (GRID_ROWS - 1) * GAP + 70;

function cellPos(i: number) {
  const col = i % GRID_COLS;
  const row = Math.floor(i / GRID_COLS);
  return { x: PAD + col * (CELL + GAP) + CELL / 2, y: PAD + row * (CELL + GAP) + CELL / 2 };
}

// 氛围粒子：固定种子生成（对齐 maref-landing seedParticles），CSS tla-drift 漂移
const PARTICLE_SEEDS = [7, 23, 41, 58, 71, 88, 12, 34, 52, 66, 83, 95, 18, 29, 47, 63];
const PARTICLES = Array.from({ length: 14 }, (_, k) => {
  const kind = ["dot", "dot", "ring"][k % 3];
  const left = PARTICLE_SEEDS[k % PARTICLE_SEEDS.length];
  const top = Math.round(((PARTICLE_SEEDS[(k * 3) % PARTICLE_SEEDS.length] * 1.3) % 100) * 10) / 10;
  const sc = (0.5 + ((PARTICLE_SEEDS[(k * 5) % PARTICLE_SEEDS.length] % 60) / 60) * 1.1).toFixed(2);
  const dur = 14 + (PARTICLE_SEEDS[(k * 7) % PARTICLE_SEEDS.length] % 22);
  const delay = -((PARTICLE_SEEDS[(k * 2) % PARTICLE_SEEDS.length] % dur));
  return { kind, left, top, sc, dur, delay };
});

export default function TLAExplorer({ content, scrollDriven = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [cursor, setCursor] = useState(-1);
  const [blocked, setBlocked] = useState<number[]>([]);
  const [flash, setFlash] = useState(-1);

  const reset = useCallback(() => {
    setPhase("idle");
    setCursor(-1);
    setBlocked([]);
    setFlash(-1);
  }, []);

  const run = useCallback(() => {
    reset();
    setTimeout(() => setPhase("running"), 250);
  }, [reset]);

  useEffect(() => {
    if (phase !== "running") return;
    const iv = setInterval(() => {
      setCursor((c) => {
        const next = c + 1;
        if (next >= TOTAL) {
          setPhase("done");
          return c;
        }
        if (ILLEGAL.includes(next)) {
          setBlocked((b) => [...b, next]);
          setFlash(next);
          setTimeout(() => setFlash(-1), 950);
        }
        return next;
      });
    }, 150);
    return () => clearInterval(iv);
  }, [phase]);

  // Scroll-driven: 连续镜头飞行（scroll-world 规范）—— scrub 推进扫描 + 慢推近 + 氛围层 + 左侧 copy 流动
  useEffect(() => {
    const el = containerRef.current;
    if (!scrollDriven || !el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 860px), (pointer: coarse)").matches;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const cells = gsap.utils.toArray<SVGGElement>("[data-cell]", el);
      const checkedText = el.querySelector<SVGTextElement>("[data-tla-checked]");
      const blockedText = el.querySelector<SVGTextElement>("[data-tla-blocked]");
      const progressRect = el.querySelector<SVGRectElement>("[data-tla-progress]");
      const scanLines = gsap.utils.toArray<SVGLineElement>("[data-tla-scan]");
      const svgWrap = el.querySelector<HTMLDivElement>("[data-tla-svgwrap]");
      const copyEl = el.querySelector<HTMLDivElement>("[data-tla-copy]");
      const copyIdx = el.querySelector<HTMLElement>("[data-tla-copyidx]");
      const copyNum = el.querySelector<HTMLElement>("[data-tla-copynum]");
      const copyNum2 = el.querySelector<HTMLElement>("[data-tla-copynum2]");
      const progressBar = el.querySelector<HTMLElement>("[data-tla-progressbar]");
      const hintEl = el.querySelector<HTMLDivElement>("[data-tla-hint]");
      const particlesEl = el.querySelector<HTMLDivElement>("[data-tla-particles]");
      const barW = W - PAD * 2 - 12;
      const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
      // linger 缓动（scroll-world 规范 §3）：中段（x≈0.5）斜率小 → 镜头停留，两端快
      const lingerEase = (x: number, L = 0.35) => {
        L = Math.min(Math.max(L, 0), 1);
        const c = x - 0.5;
        return (1 - L) * x + L * (4 * c * c * c + 0.5);
      };

      const applyScan = (n: number) => {
        cells.forEach((g) => {
          const i = Number(g.getAttribute("data-cell"));
          const scanned = g.querySelector('[data-tla="scanned"]');
          const current = g.querySelector('[data-tla="current"]');
          const blockedRect = g.querySelector('[data-tla="blocked"]');
          const illegal = g.querySelector('[data-tla="illegal"]');
          const badge = g.querySelector('[data-tla="badge"]');
          const isScanned = i < n;
          const isCurrent = i === n && n < TOTAL;
          const isBlocked = isScanned && ILLEGAL.includes(i);
          const isIllegalUnseen = ILLEGAL.includes(i) && !isScanned && !isCurrent;
          if (scanned) gsap.to(scanned, { opacity: isCurrent ? 0 : isScanned && !isBlocked ? 1 : 0, duration: 0.25 });
          if (current) gsap.to(current, { opacity: isCurrent ? 1 : 0, duration: 0.25 });
          if (blockedRect) gsap.to(blockedRect, { opacity: isBlocked ? 1 : 0, duration: 0.25 });
          if (illegal) gsap.to(illegal, { opacity: isIllegalUnseen ? 0.55 : 0, duration: 0.25 });
          if (badge) gsap.to(badge, { opacity: isBlocked ? 1 : 0, duration: 0.25 });
        });
        const capped = Math.min(n, TOTAL);
        const bCount = ILLEGAL.filter((i) => i < n).length;
        if (checkedText) checkedText.textContent = `${capped}/${TOTAL}`;
        if (blockedText) blockedText.textContent = String(bCount);
        if (progressRect) gsap.to(progressRect, { attr: { width: (capped / TOTAL) * barW }, duration: 0.3, ease: "power2.out" });
        // 金色光带：前缘亮边 + 主线 + 2 条残影（opacity 递减）
        if (n < TOTAL) {
          const y = cellPos(n).y;
          scanLines.forEach((ln, k) => {
            const yy = k === 0 ? y : k === 1 ? y : k === 2 ? cellPos(Math.max(0, n - 1)).y : cellPos(Math.max(0, n - 2)).y;
            gsap.set(ln, { attr: { y1: yy, y2: yy } });
          });
        }
        if (ILLEGAL.includes(n) && n < TOTAL) {
          const fr = cells[n]?.querySelector('[data-tla="flash"]');
          if (fr) {
            gsap.fromTo(fr,
              { attr: { r: 10 }, opacity: 1 },
              { attr: { r: 18 }, opacity: 0, duration: 0.5, repeat: 1, yoyo: true, ease: "power2.out" });
          }
        }
        // 左侧 copy 数据同步
        if (copyIdx) copyIdx.textContent = String(capped).padStart(2, "0");
        if (copyNum) copyNum.textContent = `SCAN ${capped}/${TOTAL}`;
        if (copyNum2) copyNum2.textContent = `BLOCKED ${bCount}`;
      };

      const tl = gsap.timeline({
        // linger 缓动：推进（tl 内部 call）与 copy 同轴，中段停留
        ease: (x: number) => lingerEase(x, 0.35),
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const pr = self.progress;
            if (progressBar) progressBar.style.transform = `scaleX(${pr.toFixed(3)})`;
            if (hintEl) hintEl.style.opacity = String(1 - Math.min(1, pr / 0.05));
            if (particlesEl) particlesEl.style.transform = `translate3d(0, ${(-pr * 30).toFixed(2)}px, 0)`;
            if (reduced) return;
            // copy 随镜头连续流动：linger 映射后中段峰值 + 随镜头浮动（保留 CSS 居中基准）
            const p = lingerEase(pr, 0.35);
            if (copyEl) {
              const cop = smooth(1 - Math.abs(p - 0.5) / 0.5);
              copyEl.style.opacity = String(cop);
              copyEl.style.transform = `translateY(calc(${isMobile ? "0px" : "-50%"} + ${((0.5 - p) * 4).toFixed(3)}vh))`;
              copyEl.style.pointerEvents = cop > 0.5 ? "auto" : "none";
            }
          },
        },
      });
      tl.call(() => applyScan(0));
      for (let i = 1; i <= TOTAL; i++) {
        tl.call(() => applyScan(i), [], i / TOTAL);
      }

      // reduced-motion：静态最终态（全部扫描完 + 文案全亮），无 scrub 运动
      if (reduced) {
        applyScan(TOTAL);
        if (copyEl) gsap.set(copyEl, { opacity: 1, y: 0 });
        gsap.set(svgWrap, { scale: 1, y: 0 });
        return;
      }

      // 连续飞行推近：maref-landing still 推近（scale 1.03→1.15 + x -2vw），整链慢推
      if (svgWrap) tl.fromTo(svgWrap, { scale: 1.03 }, { scale: 1.15, x: "-2vw", ease: "none", duration: 1 }, 0);
    }, el);
    return () => ctx.revert();
  }, [scrollDriven]);

  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 非 scroll 模式扫描光带位置
  const scanY = (offset = 0) => {
    const c = cursor - offset;
    return c >= 0 && c < TOTAL ? cellPos(c).y : cellPos(0).y;
  };
  const gridCY = PAD + Math.floor(GRID_ROWS / 2) * (CELL + GAP) + CELL / 2;

  const showAtmo = scrollDriven;

  return (
    <div ref={containerRef} className={scrollDriven ? "tla-scroll-stage" : "py-24 px-6"} id="tla-explorer">
      <style>{`
        @keyframes tla-dash { to { stroke-dashoffset: -8; } }
        .tla-scan { stroke-dasharray: 5 3; animation: tla-dash 0.5s linear infinite; }
        .tla-scroll-stage { min-height: 220vh; position: relative; }
        .tla-scroll-sticky {
          position: sticky; top: 0; min-height: 100vh;
          overflow: hidden; padding: 3rem 0 2rem;
        }
        .tla-inner {
          position: relative; z-index: 1; width: 100%;
          max-width: var(--content-max); margin: 0 auto;
          display: flex; flex-direction: column; justify-content: center; align-items: center;
          min-height: 100vh;
        }
        /* —— 氛围层（scroll-world 规范 §6，maref-landing sw-sky 复刻）—— */
        .tla-atmo {
          position: absolute; inset: 0; z-index: 0; pointer-events: none;
          background:
            ${GOLD_SKY},
            radial-gradient(60% 42% at 72% 14%, ${GOLD_GLOW}, transparent 70%),
            radial-gradient(46% 34% at 50% 50%, rgba(201,168,76,0.07), transparent 70%);
        }
        .tla-particles {
          position: absolute; inset: -6% -2%; z-index: 0; overflow: hidden;
          pointer-events: none; will-change: transform;
        }
        .tla-pt {
          position: absolute; width: 13px; height: 13px;
          transform: scale(var(--ps, 1)); opacity: 0;
          animation: tla-drift linear infinite;
        }
        .tla-pt::before { content: ""; position: absolute; inset: 0; border-radius: 50%; }
        .tla-pt--dot::before { background: radial-gradient(circle at 34% 30%, rgba(201,168,76,0.6), rgba(0, 0, 0, 0.9) 82%); }
        .tla-pt--ring::before { background: transparent; border: 2px solid rgba(201,168,76,0.55); }
        @keyframes tla-drift {
          0% { opacity: 0; transform: scale(var(--ps,1)) translate(0, 12vh) rotate(0); }
          12% { opacity: 0.5; }
          88% { opacity: 0.45; }
          100% { opacity: 0; transform: scale(var(--ps,1)) translate(4vw, -22vh) rotate(210deg); }
        }
        .tla-progress {
          position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: rgba(201,168,76,0.14); z-index: 60;
        }
        .tla-progress span {
          display: block; height: 100%; width: 100%;
          transform-origin: 0 50%; transform: scaleX(0);
          background: linear-gradient(90deg, ${GOLD}, ${GOLD_BRIGHT});
        }
        /* —— 滚动提示（maref-landing sw-hint 复刻，0.5vh 内淡出）—— */
        .tla-hint {
          position: absolute; left: 50%; bottom: calc(26px + env(safe-area-inset-bottom));
          transform: translateX(-50%); z-index: 30;
          display: flex; flex-direction: column; align-items: center; gap: 10px;
          font-family: ${FONT_CODE}; font-size: 11px; letter-spacing: 0.14em;
          text-transform: uppercase; color: ${INK_SOFT};
          opacity: 1; transition: opacity 0.3s; pointer-events: none;
        }
        .tla-hint i {
          width: 22px; height: 34px; border-radius: 12px;
          border: 2px solid rgba(160,152,136,0.28); position: relative;
        }
        .tla-hint i::after {
          content: ""; position: absolute; left: 50%; top: 7px; width: 4px; height: 7px;
          border-radius: 2px; background: ${GOLD_BRIGHT}; transform: translateX(-50%);
          animation: tla-wheel 1.7s ease-in-out infinite;
        }
        @keyframes tla-wheel {
          0% { opacity: 0; top: 6px; }
          40% { opacity: 1; }
          100% { opacity: 0; top: 17px; }
        }
        /* —— copy 面板（maref-landing 左侧四层排版 + 遮罩 + 通透感）—— */
        .tla-copy-mask {
          position: absolute; inset: 0; z-index: 24; pointer-events: none;
          background: ${GOLD_COPY_GRAD}; width: min(58vw, 780px);
        }
        .tla-copy {
          position: absolute; left: clamp(18px, 5vw, 64px); top: 50%;
          transform: translateY(-50%); width: min(42vw, 460px);
          text-align: left; opacity: 0; z-index: 25;
          will-change: opacity, transform; pointer-events: none;
        }
        .tla-copy__num {
          font-family: ${FONT_CODE}; font-size: 0.74rem; letter-spacing: 0.12em; color: ${INK_SOFT};
        }
        .tla-copy__eyebrow {
          display: block; margin-top: 18px; font-family: ${FONT_CODE}; font-weight: 700;
          font-size: 0.8rem; letter-spacing: 0.16em; text-transform: uppercase; color: ${GOLD};
        }
        .tla-copy__title {
          font-family: ${FONT_UI}; font-weight: 700; color: ${INK};
          font-size: clamp(1.9rem, 4.4vw, 3.2rem); line-height: 1.05; margin: 12px 0 0;
          letter-spacing: -0.01em; text-shadow: 0 2px 24px color-mix(in srgb, var(--surface-abyss) 85%, transparent);
        }
        .tla-copy__body {
          margin-top: 16px; font-size: clamp(0.95rem, 1.2vw, 1.08rem); line-height: 1.6;
          color: color-mix(in srgb, var(--color-snow-sheet) 78%, transparent); max-width: 40ch; text-shadow: 0 1px 12px color-mix(in srgb, var(--surface-abyss) 90%, transparent);
        }
        .tla-copy__tags {
          list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin: 22px 0 0; padding: 0;
        }
        .tla-copy__tags li {
          font-size: 0.8rem; font-weight: 600; color: rgba(201,168,76,0.92);
          padding: 6px 13px; border-radius: 999px;
          background: rgba(201,168,76,0.12); border: 1px solid rgba(201,168,76,0.3);
        }
        /* —— 移动端降级（scroll-world 规范 §8.1）：copy 锚底、遮罩切底部、关粒子 —— */
        @media (max-width: 860px), (pointer: coarse) {
          .tla-scroll-sticky { padding: 2.5rem 0.75rem 0; }
          .tla-inner { justify-content: flex-end; padding-bottom: 16dvh; }
          .tla-copy {
            left: 0; right: 0; margin: 0 auto; top: auto;
            bottom: clamp(56px, 12dvh, 110px);
            width: min(86vw, 420px); text-align: center;
          }
          .tla-copy__title { font-size: clamp(1.9rem, 7.5vw, 2.7rem); }
          .tla-copy__body { margin-inline: auto; }
          .tla-copy__tags { justify-content: center; }
          .tla-copy-mask {
            width: 100%;
            background: linear-gradient(0deg, var(--surface-abyss) 0%, color-mix(in srgb, var(--surface-abyss) 72%, transparent) 34%, transparent 70%);
          }
          .tla-particles { display: none; }
          .tla-hint { bottom: calc(14px + env(safe-area-inset-bottom)); }
        }
        @media (prefers-reduced-motion: reduce) {
          .tla-scan, .tla-hint i::after { animation: none; }
          .tla-pt, .tla-hint { display: none; }
        }
      `}</style>

      <div className={scrollDriven ? "tla-scroll-sticky" : "mx-auto max-w-(--content-max)"}>
        {/* 氛围层（scroll-world §6）：固定于 sticky 容器，随镜头贯穿 */}
        {showAtmo && <div className="tla-atmo" aria-hidden="true" />}
        {showAtmo && (
          <div className="tla-particles" data-tla-particles aria-hidden="true">
            {PARTICLES.map((p, k) => (
              <span
                key={k}
                className={`tla-pt tla-pt--${p.kind}`}
                style={{ left: `${p.left}%`, top: `${p.top}%`, "--ps": p.sc, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` } as CSSProperties}
              />
            ))}
          </div>
        )}
        {showAtmo && <div className="tla-progress" aria-hidden="true"><span data-tla-progressbar /></div>}
        {showAtmo && <div className="tla-hint" data-tla-hint>{content.badge}<i /></div>}

        <div className={scrollDriven ? "tla-inner" : "mx-auto max-w-(--content-max)"}>
          {/* Badge + Title —— 仅非 scroll 模式显示；scroll-world 由左侧 copy 承担标题（对齐 maref-landing） */}
          {!scrollDriven && (
            <div className="text-center mb-12">
              <span
                className="inline-block text-xs font-semibold tracking-widest uppercase px-3 py-1 rounded-full mb-4"
                style={{ backgroundColor: "var(--color-brand-bg-code)", border: "1px solid var(--color-brand-border)", color: "var(--color-brand-accent-blue)" }}
              >
                {content.badge}
              </span>
              <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">{content.title}</h2>
              <p className="text-lg text-brand-text-secondary max-w-2xl mx-auto">{content.subtitle}</p>
            </div>
          )}

          <div className="overflow-x-auto md:overflow-visible w-full" data-tla-svgwrap>
            <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[420px] md:min-w-0 w-full max-h-[520px]" role="img" aria-label={content.title}>
              <CircuitDefs id="tla" />
              <defs>
                {/* 金棕 diorama 背景（maref-landing：深棕渐变 + 金色网格 + 径向光晕） */}
                <linearGradient id="tla-bg-gold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BG_GRAD_TOP} />
                  <stop offset="100%" stopColor={BG_GRAD_BOTTOM} />
                </linearGradient>
                <pattern id="tla-grid-gold" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke={GOLD_GRID} strokeWidth="1" />
                </pattern>
                <radialGradient id="tla-glow-gold" cx="50%" cy="42%" r="68%">
                  <stop offset="0%" stopColor={GOLD_GLOW} />
                  <stop offset="55%" stopColor={GOLD_TINT_2} />
                  <stop offset="100%" stopColor="transparent" />
                </radialGradient>
              </defs>
              {/* 深棕渐变底 + 金色网格 + 中心光晕（通透感） */}
              <rect width={W} height={H} fill="url(#tla-bg-gold)" />
              <rect width={W} height={H} fill="url(#tla-grid-gold)" />
              <rect width={W} height={H} fill="url(#tla-glow-gold)" />
              <rect width={W} height={H} fill="none" stroke={GOLD_DIM} strokeOpacity="0.25" strokeWidth="1.5" />

              {/* 雷达场：中心渐隐同心环（金色微光） */}
              {[60, 110, 160].map((r) => (
                <circle key={r} cx={W / 2} cy={gridCY} r={r} fill="none" stroke={GOLD_TRACK} strokeWidth="1" />
              ))}

              {/* 金色扫描光带：edge(前缘亮边) / main(主线) / trail1 / trail2 */}
              {[
                { op: 0.5, sw: 2.5, cls: "" },
                { op: 0.28, sw: 1.5, cls: "tla-scan" },
                { op: 0.12, sw: 1, cls: "" },
                { op: 0.06, sw: 1, cls: "" },
              ].map((s, k) => (
                <line
                  key={k}
                  data-tla-scan
                  x1={PAD}
                  y1={scrollDriven ? cellPos(0).y : scanY(k)}
                  x2={W - PAD}
                  y2={scrollDriven ? cellPos(0).y : scanY(k)}
                  stroke={GOLD_BRIGHT}
                  strokeWidth={s.sw}
                  opacity={scrollDriven || (phase === "running" && cursor >= 0) ? s.op : 0}
                  className={s.cls}
                />
              ))}

              {/* Cells */}
              {Array.from({ length: TOTAL }, (_, i) => {
                const p = cellPos(i);
                const isIllegal = ILLEGAL.includes(i);
                const isBlocked = blocked.includes(i);
                const isCurrent = cursor === i;
                const isFlashing = flash === i;
                const isScanned = !isCurrent && !isBlocked && cursor > i;
                const isIllegalUnseen = isIllegal && !isBlocked && !isCurrent;
                return (
                  <g key={i} data-cell={i}>
                    {/* base body（深卡棕 + 金 tint 描边） */}
                    <rect
                      data-tla="body"
                      x={p.x - CELL / 2} y={p.y - CELL / 2} width={CELL} height={CELL} rx="8"
                      fill={BG_CARD} stroke={GOLD_TINT_2} strokeWidth="1"
                      opacity={scrollDriven ? 0.45 : 1}
                    />
                    {/* scanned: 金 tint 淡入填充 + 金描边 */}
                    <rect
                      data-tla="scanned"
                      x={p.x - CELL / 2} y={p.y - CELL / 2} width={CELL} height={CELL} rx="8"
                      fill={GOLD_TINT} stroke={GOLD} strokeWidth="1"
                      opacity={scrollDriven ? 0 : isScanned ? 0.9 : 0}
                      style={scrollDriven ? undefined : { transition: "opacity 0.3s" }}
                    />
                    {/* current: 亮金环 */}
                    <rect
                      data-tla="current"
                      x={p.x - CELL / 2} y={p.y - CELL / 2} width={CELL} height={CELL} rx="8"
                      fill="none" stroke={GOLD_BRIGHT} strokeWidth="2"
                      opacity={scrollDriven ? 0 : isCurrent ? 1 : 0}
                      style={scrollDriven ? undefined : { transition: "opacity 0.3s" }}
                    />
                    {/* illegal 未命中: 暗红虚线环（禁航区） */}
                    <rect
                      data-tla="illegal"
                      x={p.x - CELL / 2} y={p.y - CELL / 2} width={CELL} height={CELL} rx="8"
                      fill="none" stroke="rgba(239,68,68,0.6)" strokeWidth="1"
                      strokeDasharray="4,2"
                      opacity={scrollDriven ? 0 : isIllegalUnseen ? 0.55 : 0}
                      style={scrollDriven ? undefined : { transition: "opacity 0.3s" }}
                    />
                    {/* blocked: 红实心（HALT tint） */}
                    <rect
                      data-tla="blocked"
                      x={p.x - CELL / 2} y={p.y - CELL / 2} width={CELL} height={CELL} rx="8"
                      fill={HALT_TINT} stroke={HALT_RED} strokeWidth="1.5"
                      opacity={scrollDriven ? 0 : isBlocked ? 1 : 0}
                      style={scrollDriven ? undefined : { transition: "opacity 0.3s" }}
                    />
                    {/* 白高光点（maref-landing 光泽，左上） */}
                    <circle
                      data-tla="highlight"
                      cx={p.x - 10} cy={p.y - 10} r="5"
                      fill={INK} fillOpacity="0.5"
                      opacity={scrollDriven ? 0 : isCurrent ? 0.6 : isScanned || isBlocked ? 0.28 : 0}
                      style={scrollDriven ? undefined : { transition: "opacity 0.3s" }}
                    />
                    <text
                      x={p.x} y={p.y + 1}
                      textAnchor="middle" dominantBaseline="central"
                      fontFamily={FONT_CODE} fontSize="11"
                      fill={isBlocked ? HALT_RED : INK_DIM}
                    >
                      {String(i).padStart(2, "0")}
                    </text>
                    <text
                      data-tla="badge"
                      x={p.x} y={p.y - 15}
                      textAnchor="middle" dominantBaseline="middle"
                      fontFamily={FONT_UI} fontSize="11" fontWeight="700"
                      fill={HALT_RED}
                      opacity={scrollDriven ? 0 : isBlocked ? 1 : 0}
                      style={scrollDriven ? undefined : { transition: "opacity 0.3s" }}
                    >✕</text>
                    <circle
                      data-tla="flash"
                      cx={p.x} cy={p.y} r="14"
                      fill="none" stroke={HALT_RED} strokeWidth="2"
                      opacity="0"
                    >
                      {!scrollDriven && isFlashing && (
                        <>
                          <animate attributeName="r" values="10;18;10" dur="0.5s" repeatCount="2" />
                          <animate attributeName="opacity" values="1;0.2;1" dur="0.5s" repeatCount="2" />
                        </>
                      )}
                    </circle>
                  </g>
                );
              })}

              {/* Stats bar + 金色进度填充（金棕 diorama） */}
              <g transform={`translate(${PAD}, ${H - 55})`}>
                <rect x="0" y="0" width={W - PAD * 2} height="40" rx="10" fill={BG_CARD} stroke={GOLD_TINT_2} strokeWidth="1" />
                <rect data-tla-progress x="6" y="34" width="0" height="4" rx="2" fill={GOLD_BRIGHT} opacity="0.5" />
                <text x="18" y="26" dominantBaseline="central" fontFamily={FONT_UI} fill={INK_DIM} fontSize="11">
                  {content.checkedLabel}
                </text>
                <text data-tla-checked x={W - PAD * 2 - 40} y="26" textAnchor="end" dominantBaseline="central" fill={GOLD_BRIGHT} fontSize="15" fontWeight="700" fontFamily={FONT_CODE}>
                  {scrollDriven ? "0/24" : phase === "idle" ? 0 : Math.min(cursor + 1, TOTAL)}/{TOTAL}
                </text>
                <text x={W - PAD * 2 - 200} y="26" textAnchor="end" dominantBaseline="central" fontFamily={FONT_UI} fill={INK_DIM} fontSize="11">
                  {content.blockedLabel}
                </text>
                <text data-tla-blocked x={W - PAD * 2 - 140} y="26" textAnchor="end" dominantBaseline="central" fill={blocked.length > 0 ? HALT_RED : INK_SOFT} fontSize="15" fontWeight="700" fontFamily={FONT_CODE}>
                  {blocked.length}
                </text>
              </g>

              {/* 底部 mono 标题条（maref-landing governance 复刻） */}
              <text
                x={W / 2}
                y={H - 12}
                textAnchor="middle"
                fontFamily={FONT_CODE}
                fontSize="13"
                fontWeight="500"
                fill={INK_DIM}
                letterSpacing="0.2em"
              >
                TLA+ SPEC · MODEL CHECKER · TYPESET
              </text>

              {/* 装饰粒子 */}
              <Particles width={W} height={H - 60} seed={23} count={9} color="rgba(201,168,76,0.7)" />
            </svg>
          </div>

          {/* Invariants */}
          {!scrollDriven && (
            <div className="mt-6 grid gap-2 w-full">
              {content.violations.map((v, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 px-4 py-2.5 rounded-lg text-xs"
                  style={{ backgroundColor: "var(--color-brand-bg-code)", border: "1px solid var(--color-brand-border)" }}
                >
                  <span className="font-semibold shrink-0" style={{ color: blocked.length > i ? "var(--color-brand-accent-red)" : "var(--color-brand-text-muted)" }}>
                    {blocked.length > i ? "✕" : "◇"}
                  </span>
                  <span style={{ color: blocked.length > i ? "var(--color-brand-accent-red)" : "var(--color-brand-text-secondary)", fontFamily: "var(--font-family-code)" }}>
                    {v}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Controls */}
          {!scrollDriven && !reduced && (
            <div className="flex items-center justify-center gap-4 mt-8">
              <button
                onClick={reset}
                className="px-4 py-2 text-sm rounded-lg border transition-colors hover:opacity-80"
                style={{ borderColor: "var(--color-brand-border)", color: "var(--color-brand-text-secondary)" }}
                disabled={phase === "idle"}
              >
                {content.reset}
              </button>
              <button
                onClick={run}
                className="px-5 py-2 text-sm rounded-lg font-medium transition-colors hover:opacity-90"
                style={{ backgroundColor: "var(--color-brand-accent-blue)", color: "var(--color-brand-bg-primary)" }}
                disabled={phase === "running"}
              >
                {phase === "done" ? "⟳ " : "▶ "}{content.run}
              </button>
            </div>
          )}
        </div>

        {/* copy 遮罩 + 左侧四层排版（maref-landing：num/eyebrow/title/body/tags） */}
        {showAtmo && (
          <>
            <div className="tla-copy-mask" aria-hidden="true" />
            <div className="tla-copy" data-tla-copy aria-live="polite">
              <span className="tla-copy__num"><span data-tla-copyidx>00</span> / 24</span>
              <span className="tla-copy__eyebrow" data-tla-copyeyebrow>{content.badge} · MODEL CHECKER</span>
              <h3 className="tla-copy__title" data-tla-copyname>{content.title}</h3>
              <p className="tla-copy__body" data-tla-copyblurb>{content.subtitle}</p>
              <ul className="tla-copy__tags">
                <li data-tla-copynum>SCAN 0/24</li>
                <li data-tla-copynum2>BLOCKED 0</li>
                <li>TLA+</li>
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
