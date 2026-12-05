// 金棕 diorama 背景（对齐 maref-landing / FSM 示范）——深棕渐变底 + 金色网格 + 中心光晕 + 金框

export function GoldBgDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-bg-gold`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--surface-trench)" />
        <stop offset="100%" stopColor="var(--surface-abyss)" />
      </linearGradient>
      <pattern id={`${id}-grid-gold`} width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(201,168,76,0.06)" strokeWidth="1" />
      </pattern>
      <radialGradient id={`${id}-glow-gold`} cx="50%" cy="42%" r="68%">
        <stop offset="0%" stopColor="rgba(201,168,76,0.10)" />
        <stop offset="55%" stopColor="rgba(201,168,76,0.04)" />
        <stop offset="100%" stopColor="transparent" />
      </radialGradient>
    </defs>
  );
}

export function GoldBgRect({ id, w, h }: { id: string; w: number; h: number }) {
  return (
    <g>
      <rect width={w} height={h} fill={`url(#${id}-bg-gold)`} />
      <rect width={w} height={h} fill={`url(#${id}-grid-gold)`} />
      <rect width={w} height={h} fill={`url(#${id}-glow-gold)`} />
      <rect width={w} height={h} fill="none" stroke="var(--color-brand-accent-purple)" strokeOpacity="0.25" strokeWidth="1.5" />
    </g>
  );
}

// section 级容器：深棕渐变底（随 data-theme 切换深浅）
export const DIORAMA_BG = "linear-gradient(180deg, var(--surface-trench) 0%, var(--surface-abyss) 100%)";

// 氛围层 overlay（对齐 FSM .fsm-atmo 三层金色渐变，v2 通透版——降 alpha，避免背景抢视觉）
export const DIORAMA_ATMO_BG =
  "linear-gradient(178deg, rgba(201,168,76,0.08) 0%, transparent 56%, rgba(201,168,76,0.04) 100%), radial-gradient(60% 42% at 72% 14%, rgba(201,168,76,0.10), transparent 70%), radial-gradient(46% 34% at 50% 50%, rgba(201,168,76,0.055), transparent 70%)";
