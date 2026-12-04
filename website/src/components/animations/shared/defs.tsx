import { GRID_STROKE } from "./tokens";

// 共享 SVG defs：细网格底纹 + blue→cyan 渐变描边 + blue/cyan/red 发光 filter
// id 前缀隔离不同动画实例，避免 gradient/filter 冲突
export default function CircuitDefs({ id }: { id: string }) {
  const gridId = `${id}-grid`;
  const gradId = `${id}-grad`;
  const glowBlueId = `${id}-glow-blue`;
  const glowCyanId = `${id}-glow-cyan`;
  const glowRedId = `${id}-glow-red`;
  return (
    <defs>
      <pattern id={gridId} width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M 24 0 L 0 0 0 24" fill="none" stroke={GRID_STROKE} strokeWidth="1" />
      </pattern>
      <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="var(--color-brand-accent-blue)" />
        <stop offset="100%" stopColor="var(--color-brand-accent-cyan)" />
      </linearGradient>
      <filter id={glowBlueId} x="-80%" y="-80%" width="260%" height="260%">
        <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#c9a84c" floodOpacity="0.45" />
      </filter>
      <filter id={glowCyanId} x="-80%" y="-80%" width="260%" height="260%">
        <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#e8c547" floodOpacity="0.5" />
      </filter>
      <filter id={glowRedId} x="-80%" y="-80%" width="260%" height="260%">
        <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#ef4444" floodOpacity="0.5" />
      </filter>
    </defs>
  );
}
