import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CircuitDefs from "../shared/defs";
import Particles from "../shared/Particles";
import {
  CYAN, RED, TEXT_MUTED,
  BG_CODE, BORDER, FONT_CODE, FONT_UI,
} from "../shared/tokens";

interface Content {
  ariaLabel: string;
  nodeLabels: string[];
}

interface Props {
  content: Content;
}

const W = 960;
const H = 480;
const CORE_X = 480;
const CORE_Y = 240;
const RX = 330;
const RY = 150;
const NODE_R = 8;

function nodePos(i: number) {
  const ang = ((-90 + i * 72) * Math.PI) / 180;
  return {
    x: CORE_X + RX * Math.cos(ang),
    y: CORE_Y + RY * Math.sin(ang),
  };
}

// PCB trace 走线：控制点水平居中、垂向比两端更低，形成下垂弧度
function tracePath(i: number) {
  const { x, y } = nodePos(i);
  const midX = (x + CORE_X) / 2;
  const dipY = Math.max(y, CORE_Y) + 24;
  return `M ${x} ${y} Q ${midX} ${dipY} ${CORE_X} ${CORE_Y}`;
}

export default function HeroCore({ content }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labels = content.nodeLabels;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const ringGrp = el.querySelector<SVGGElement>("[data-hero='ring-grp']");
      const orbitGrp = el.querySelector<SVGGElement>("[data-hero='orbit-grp']");
      const traces = gsap.utils.toArray<SVGPathElement>("[data-hero='trace']", el);
      const flows = gsap.utils.toArray<SVGPathElement>("[data-hero='flow']", el);
      const nodes = gsap.utils.toArray<SVGGElement>("[data-hero='node']", el);
      const nodeActives = gsap.utils.toArray<SVGCircleElement>("[data-hero='node-active']", el);
      const nodeGlows = gsap.utils.toArray<SVGCircleElement>("[data-hero='node-glow']", el);
      const nodeReds = gsap.utils.toArray<SVGCircleElement>("[data-hero='node-red']", el);
      const labelsEl = gsap.utils.toArray<SVGTextElement>("[data-hero='node-label']", el);

      const lenFn = (_: number, t: SVGPathElement) => t.getTotalLength() || 0;

      if (reduced) {
        gsap.set(traces, { opacity: 1 });
        gsap.set(flows, { opacity: 0.8 });
        gsap.set([...nodeActives, ...nodeGlows, ...labelsEl], { opacity: 1 });
        return;
      }

      let interceptIdx = 0;
      const intercept = (i: number) => {
        const red = nodeReds[i];
        if (red) gsap.fromTo(red, { opacity: 1 }, { opacity: 0, duration: 0.7, ease: "power2.inOut" });
        if (orbitGrp) gsap.fromTo(orbitGrp, { scale: 1 }, { scale: 1.35, duration: 0.5, yoyo: true, repeat: 1, ease: "power2.out" });
      };

      // 入场 timeline：觉醒 → 走线接通 → 节点接管 → 首次拦截（进入视口时播放）
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
      tl.fromTo(ringGrp, { scale: 0.9 }, { scale: 1, duration: 0.7 }, 0);
      gsap.set(traces, { strokeDasharray: lenFn, strokeDashoffset: lenFn });
      tl.to(traces, { strokeDashoffset: 0, opacity: 1, duration: 0.6, stagger: 0.18, ease: "power2.inOut" }, 0.7);
      tl.to(flows, { opacity: 0.8, duration: 0.4, stagger: 0.15 }, 1.2);
      tl.to(nodeActives, { opacity: 1, duration: 0.3, stagger: 0.15 }, 2.0);
      tl.to(nodeGlows, { opacity: 0.35, duration: 0.4, stagger: 0.15 }, 2.0);
      tl.to(labelsEl, { opacity: 0.9, duration: 0.3, stagger: 0.15 }, 2.0);
      tl.call(() => intercept(0), [], 3.4);

      // 稳态循环 + 拦截轮换：入场完成后启动
      let iv: number | undefined;
      tl.eventCallback("onComplete", () => {
        gsap.to(flows, { strokeDashoffset: -240, duration: 2.4, repeat: -1, ease: "none" });
        gsap.to(orbitGrp, { rotate: 360, duration: 14, repeat: -1, ease: "none" });
        gsap.to(nodes, { scale: 1.12, duration: 1.4, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: 0.2, transformOrigin: "0 0" });
        iv = setInterval(() => {
          interceptIdx = (interceptIdx + 1) % nodeReds.length;
          intercept(interceptIdx);
        }, 8000);
      });

      ScrollTrigger.create({
        trigger: el,
        start: "top 85%",
        once: true,
        onEnter: () => tl.play(),
      });

      return () => { if (iv) clearInterval(iv); };
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef}>
      <style>{`
        .hero-flow { animation: heroDash 1.2s linear infinite; }
        @keyframes heroDash { to { stroke-dashoffset: -240; } }
      `}</style>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label={content.ariaLabel}
      >
        <CircuitDefs id="hero" />
        {/* 电路板底纹 */}
        <rect width={W} height={H} fill="url(#hero-grid)" />
        {/* 雷达环 */}
        {[100, 170].map((r) => (
          <circle key={r} cx={CORE_X} cy={CORE_Y} r={r} fill="none" stroke="rgba(6,182,212,0.05)" strokeWidth="1" />
        ))}

        {/* 走线：暗底轨 + 渐变亮线 + 流光 */}
        {labels.map((_, i) => {
          const d = tracePath(i);
          return (
            <g key={i}>
              <path d={d} fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="5" strokeLinecap="round" />
              <path
                data-hero="trace"
                d={d}
                fill="none"
                stroke="url(#hero-grad)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0"
              />
              <path
                data-hero="flow"
                d={d}
                fill="none"
                stroke={CYAN}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray="10 14"
                className="hero-flow"
                opacity="0"
              />
            </g>
          );
        })}

        {/* Agent 节点 + 中文标签 */}
        {labels.map((label, i) => {
          const p = nodePos(i);
          return (
            <g key={i}>
              <g data-hero="node" transform={`translate(${p.x} ${p.y})`}>
                <circle r={NODE_R + 6} fill="none" stroke={CYAN} strokeWidth="1" data-hero="node-glow" opacity="0" />
                <circle r={NODE_R} fill={BG_CODE} stroke={BORDER} strokeWidth="1" />
                <circle r={NODE_R} fill="none" stroke={CYAN} strokeWidth="1.5" data-hero="node-active" opacity="0" />
                <circle r={NODE_R} fill="none" stroke={RED} strokeWidth="2" data-hero="node-red" opacity="0" />
              </g>
              <text
                data-hero="node-label"
                x={p.x}
                y={p.y + NODE_R + 16}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={FONT_UI}
                fontSize="11"
                fill={TEXT_MUTED}
                opacity="0"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* 装饰粒子（核心之下） */}
        <Particles width={W} height={H} seed={7} count={9} />

        {/* 治理核心 */}
        <g transform={`translate(${CORE_X} ${CORE_Y})`}>
          <circle r={62} fill="none" stroke={CYAN} strokeWidth="1" opacity="0.12" />
          <g data-hero="ring-grp">
            <circle r={44} fill={BG_CODE} stroke="url(#hero-grad)" strokeWidth="2" filter="url(#hero-glow-blue)" />
          </g>
          <g data-hero="orbit-grp">
            <circle r={34} fill="none" stroke={CYAN} strokeWidth="1" strokeDasharray="4 8" opacity="0.6" />
          </g>
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={FONT_CODE}
            fontSize="18"
            fontWeight="800"
            fill="url(#hero-grad)"
          >
            MAREF
          </text>
        </g>
      </svg>
    </div>
  );
}
