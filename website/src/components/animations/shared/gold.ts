// 金棕奢华 diorama palette（对齐 maref-landing 视觉基准 — 深棕底 + 金色奢华）
// 语义色映射品牌 token：深色模式 = 深棕底 + 金色；浅色模式 = 米白底 + 深金（随 data-theme 自动切换）。
// 低透明度金丝/光晕保持固定 rgba（深、浅两色下均成立，且兼容 SVG stopColor 等不解析 color-mix 的场合）。
export const GOLD = "var(--color-brand-accent-blue)";
export const GOLD_BRIGHT = "var(--color-ice-mist)";
export const GOLD_DIM = "var(--color-brand-accent-purple)";
export const GOLD_TINT = "rgba(201,168,76,0.14)";
export const GOLD_TINT_2 = "rgba(201,168,76,0.20)";
export const GOLD_GRID = "rgba(201,168,76,0.07)";
export const GOLD_TRACK = "rgba(201,168,76,0.12)";
export const GOLD_GLOW = "rgba(201,168,76,0.12)";
export const GOLD_BRIGHT_TINT = "rgba(232,197,71,0.2)";
export const BG_GRAD_TOP = "var(--surface-trench)";
export const BG_GRAD_BOTTOM = "var(--surface-abyss)";
export const BG_DEEP = "var(--surface-abyss)";
export const BG_CARD = "var(--surface-trench)";
export const BG_ELEV = "var(--surface-reef)";
export const INK = "var(--color-snow-sheet)";
export const INK_SOFT = "var(--color-brand-text-secondary)";
export const INK_DIM = "var(--color-brand-text-muted)";
export const HALT_RED = "#ef4444";
export const HALT_TINT = "rgba(239,68,68,0.16)";

// 左侧 copy 渐变遮罩 + 氛围渐变 sky（对齐 maref-landing sw-copylayer / sw-sky）
export const GOLD_COPY_GRAD =
  "linear-gradient(90deg, var(--surface-abyss) 0%, color-mix(in srgb, var(--surface-abyss) 82%, transparent) 34%, color-mix(in srgb, var(--surface-abyss) 40%, transparent) 62%, transparent 100%)";
export const GOLD_SKY = `linear-gradient(178deg, rgba(201,168,76,0.10) 0%, transparent 55%, rgba(201,168,76,0.05) 100%)`;
