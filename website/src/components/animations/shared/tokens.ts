// 共享常量（P3 动画 V2）—— 全部映射品牌 token（金色 v2 后 var 解析为金棕系），禁止越界用色。
// 注意：BLUE/CYAN 为历史命名，值已随 global.css 解析为金色，勿在此层硬编码 tech-blue。
export const BLUE = "var(--color-brand-accent-blue)";
export const CYAN = "var(--color-brand-accent-cyan)";
export const GREEN = "var(--color-brand-accent-green)";
export const AMBER = "var(--color-brand-accent-amber)";
export const RED = "var(--color-brand-accent-red)";

export const TEXT_PRIMARY = "var(--color-brand-text-primary)";
export const TEXT_SECONDARY = "var(--color-brand-text-secondary)";
export const TEXT_MUTED = "var(--color-brand-text-muted)";
export const BG_CODE = "var(--color-brand-bg-code)";
export const BORDER = "var(--color-brand-border)";

export const FONT_CODE = "var(--font-family-code)";
export const FONT_UI = "var(--font-family-ui)";

// 品牌 token 的 alpha 值（金色 v2 对齐；禁止纯黑 #000）
export const GRID_STROKE = "rgba(201,168,76,0.07)"; // 细网格底纹
export const GRID_WALK = "rgba(201,168,76,0.05)"; // 走线流光
export const BLUE_TINT = "rgba(201,168,76,0.14)"; // 已到达填充
export const RED_TINT = "rgba(239,68,68,0.15)"; // HALT/违规填充
