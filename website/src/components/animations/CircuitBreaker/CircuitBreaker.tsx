import { useState, useEffect, useCallback } from "react";
import {
  GOLD, GOLD_BRIGHT, GOLD_TRACK, BG_CARD, BG_ELEV, BG_DEEP,
  INK_DIM, INK_SOFT, HALT_RED,
} from "../shared/gold";
import { GoldBgDefs, GoldBgRect, DIORAMA_BG, DIORAMA_ATMO_BG } from "../shared/GoldDiorama";

interface Content {
  badge: string;
  title: string;
  subtitle: string;
  normal: string;
  fail1: string;
  fail2: string;
  halt: string;
  cooldown: string;
  recover: string;
  failuresLabel: string;
  cooldownUnit: string;
  run: string;
  reset: string;
}

interface Props {
  content: Content;
}

const PHASE_ORDER = ["normal", "fail1", "fail2", "halt", "cooldown", "recover"] as const;
type Phase = (typeof PHASE_ORDER)[number];

const TIMING: Record<Phase, number> = {
  normal: 1600,
  fail1: 1300,
  fail2: 1300,
  halt: 1700,
  cooldown: 4000, // 30s simulated, accelerated for demo
  recover: 2200,
};

const LABELS: Record<Phase, string> = {
  normal: "CLOSED",
  fail1: "1 FAIL",
  fail2: "2 FAIL",
  halt: "HALT",
  cooldown: "COOLDOWN",
  recover: "HALF-OPEN → CLOSED",
};

const DESCS: Record<Phase, string> = {
  normal: "normal",
  fail1: "1 failure",
  fail2: "2 failures",
  halt: "3 failures — absorbing",
  cooldown: "cooling down",
  recover: "probing… recovered",
};

function failCount(p: Phase): number {
  switch (p) {
    case "normal": return 0;
    case "fail1": return 1;
    case "fail2": return 2;
    default: return 3;
  }
}

function phaseColor(p: Phase): string {
  switch (p) {
    case "normal":
    case "recover": return GOLD_BRIGHT;
    case "fail1": return GOLD;
    case "fail2": return HALT_RED;
    default: return HALT_RED;
  }
}

export default function CircuitBreaker({ content }: Props) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [cd, setCd] = useState(30);
  const phase = PHASE_ORDER[phaseIdx];
  const color = phaseColor(phase);
  const fails = failCount(phase);

  const reset = useCallback(() => {
    setPhaseIdx(0);
    setCd(30);
  }, []);

  const run = useCallback(() => {
    reset();
    setTimeout(() => setPhaseIdx(0), 50);
  }, [reset]);

  useEffect(() => {
    const p = PHASE_ORDER[phaseIdx];
    if (p === "cooldown") {
      const total = TIMING.cooldown;
      const start = performance.now();
      const iv = setInterval(() => {
        const elapsed = performance.now() - start;
        const remain = Math.max(0, Math.ceil(30 * (1 - elapsed / total)));
        setCd(remain);
        if (remain <= 0) clearInterval(iv);
      }, 50);
      return () => clearInterval(iv);
    }
    if (phaseIdx >= PHASE_ORDER.length - 1) return;
    const t = setTimeout(() => setPhaseIdx((i) => i + 1), TIMING[p]);
    return () => clearTimeout(t);
  }, [phaseIdx]);

  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cx = 340;
  const cy = 170;
  const R = 78;

  return (
    <div className="py-24 px-6" id="circuit-breaker" style={{ background: DIORAMA_BG, position: "relative", overflow: "hidden" }}>
      <div className="absolute inset-0 pointer-events-none" style={{ background: DIORAMA_ATMO_BG }} aria-hidden="true" />
      <style>{`
        @keyframes cb-ring {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes cb-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.25; }
        }
        .cb-blink { animation: cb-blink 0.6s ease-in-out infinite; }
        .cb-ring { transform-origin: ${cx}px ${cy}px; animation: cb-ring 2.4s linear infinite; }
      `}</style>
      <div className="mx-auto max-w-(--content-max)" style={{ position: "relative", zIndex: 1 }}>
        <div className="text-center mb-12">
          <span
            className="inline-block text-xs font-semibold tracking-widest uppercase px-3 py-1 rounded-full mb-4"
            style={{ backgroundColor: BG_CARD, border: `1px solid ${GOLD_TRACK}`, color: GOLD_BRIGHT }}
          >
            {content.badge}
          </span>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">{content.title}</h2>
          <p className="text-lg text-brand-text-secondary max-w-2xl mx-auto">{content.subtitle}</p>
        </div>

        <div className="overflow-x-auto md:overflow-visible">
          <svg viewBox="0 0 680 360" className="min-w-[480px] md:min-w-0 w-full max-h-[400px]" role="img" aria-label={content.title}>
            <GoldBgDefs id="cb" />
            <GoldBgRect id="cb" w={680} h={360} />
            {/* Connecting lanes to the 3 failure lamps */}
            <line x1="80" y1="170" x2="230" y2="170" stroke={GOLD_TRACK} strokeWidth="2" strokeDasharray="6 4" />
            <line x1="450" y1="170" x2="600" y2="170" stroke={GOLD_TRACK} strokeWidth="2" strokeDasharray="6 4" />

            {/* Failure lamps (inputs) */}
            {[0, 1, 2].map((i) => {
              const ly = 170 + (i - 1) * 64;
              const lit = fails > i;
              return (
                <g key={i}>
                  <circle
                    cx={70}
                    cy={ly}
                    r="16"
                    fill={lit ? color : BG_CARD}
                    stroke={lit ? color : GOLD_TRACK}
                    strokeWidth="2"
                    style={{ transition: "fill 0.4s, stroke 0.4s" }}
                  />
                  {lit && phase === "halt" && <circle cx={70} cy={ly} r="22" fill="none" stroke={color} strokeWidth="1.5" opacity="0.5"><animate attributeName="r" values="16;26;16" dur="1s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.5;0;0.5" dur="1s" repeatCount="indefinite" /></circle>}
                </g>
              );
            })}

            {/* Failure count labels */}
            <text x={70} y={170 - 2 * 64 - 26} textAnchor="middle" fill={INK_DIM} fontSize="9">{content.failuresLabel} 1</text>
            <text x={70} y={170 - 64 - 26} textAnchor="middle" fill={INK_DIM} fontSize="9">{content.failuresLabel} 2</text>
            <text x={70} y={170 - 26} textAnchor="middle" fill={INK_DIM} fontSize="9">{content.failuresLabel} 3</text>

            {/* Breaker core */}
            <circle cx={cx} cy={cy} r={R} fill={BG_ELEV} stroke={color} strokeWidth="3" style={{ transition: "stroke 0.5s" }} />
            {/* Rotating arc during cooldown */}
            {(phase === "cooldown") && (
              <path
                d={`M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 1} ${cy - R}`}
                fill="none" stroke={color} strokeWidth="3" strokeLinecap="round"
                className="cb-ring"
              />
            )}
            {/* Core label */}
            <text x={cx} y={cy - 8} textAnchor="middle" dominantBaseline="central" fill={color} fontSize="16" fontWeight="800" fontFamily="var(--font-family-code)">{LABELS[phase]}</text>
            <text x={cx} y={cy + 16} textAnchor="middle" dominantBaseline="central" fill={INK_DIM} fontSize="10">
              {DESCS[phase]}
            </text>
            {/* HALT is absorbing */}
            {phase === "halt" && (
              <text x={cx} y={cy + 46} textAnchor="middle" dominantBaseline="central" fill={color} fontSize="9" fontWeight="700" className="cb-blink">ABSORBING</text>
            )}
            {/* Cooldown countdown */}
            {phase === "cooldown" && (
              <text x={cx} y={cy + 46} textAnchor="middle" dominantBaseline="central" fill={color} fontSize="14" fontWeight="700">{cd}s</text>
            )}

            {/* Output: PROTECTED / BYPASSED */}
            <circle cx="640" cy="170" r="22" fill={BG_CARD} stroke={phase === "normal" || phase === "recover" ? GOLD_BRIGHT : GOLD_TRACK} strokeWidth="2" />
            <text x="640" y="170" textAnchor="middle" dominantBaseline="central" fill={phase === "normal" || phase === "recover" ? GOLD_BRIGHT : INK_DIM} fontSize="8" fontWeight="700">PROTECT</text>
          </svg>
        </div>

        {/* Status line */}
        <div
          className="mt-6 px-5 py-3.5 rounded-lg text-center text-sm"
          style={{ backgroundColor: BG_CARD, border: `1px solid ${GOLD_TRACK}` }}
        >
          <span style={{ color }}>■ {content.statusLabel}</span>
          <span className="mx-2 text-brand-text-muted">→</span>
          <span className="text-brand-text-secondary">{content[phase as keyof Content]}</span>
        </div>

        {/* Controls */}
        {!reduced && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button
              onClick={reset}
              className="px-4 py-2 text-sm rounded-lg border transition-colors hover:opacity-80"
              style={{ borderColor: GOLD_TRACK, color: INK_SOFT }}
              disabled={phaseIdx === 0}
            >
              {content.reset}
            </button>
            <button
              onClick={run}
              className="px-5 py-2 text-sm rounded-lg font-medium transition-colors hover:opacity-90"
              style={{ backgroundColor: GOLD, color: BG_DEEP }}
              disabled={phaseIdx !== 0 && phaseIdx < PHASE_ORDER.length - 1}
            >
              {phaseIdx === 0 ? "▶ " : "⟳ "}{content.run}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
