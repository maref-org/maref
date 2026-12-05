/**
 * MAREF 设计令牌系统
 * 基于 DTCG (Design Tokens Community Group) 标准
 * 来源: ux-ui-agent-skills
 */

import colors from "../design-tokens/colors.json";
import typography from "../design-tokens/typography.json";
import spacing from "../design-tokens/spacing.json";
import shadows from "../design-tokens/shadows.json";
import borders from "../design-tokens/borders.json";
import motion from "../design-tokens/motion.json";
import breakpoints from "../design-tokens/breakpoints.json";

export const tokens = {
  colors,
  typography,
  spacing,
  shadows,
  borders,
  motion,
  breakpoints,
} as const;

/**
 * 获取颜色令牌
 */
export function getColor(path: string): string {
  const parts = path.split(".");
  let value: unknown = colors;
  for (const part of parts) {
    if (typeof value === "object" && value !== null && part in value) {
      value = (value as Record<string, unknown>)[part];
    } else {
      return "";
    }
  }
  return typeof value === "string" ? value : "";
}

/**
 * 获取间距令牌
 */
export function getSpacing(path: string): string {
  const parts = path.split(".");
  let value: unknown = spacing;
  for (const part of parts) {
    if (typeof value === "object" && value !== null && part in value) {
      value = (value as Record<string, unknown>)[part];
    } else {
      return "";
    }
  }
  return typeof value === "string" ? value : "";
}

export type TokenType = "color" | "typography" | "spacing" | "shadow" | "border" | "motion" | "breakpoint";

/**
 * 通用令牌获取函数
 */
export function getToken(type: TokenType, path: string): string {
  const tokenMap: Record<TokenType, unknown> = {
    color: colors,
    typography,
    spacing,
    shadow: shadows,
    border: borders,
    motion,
    breakpoint: breakpoints,
  };
  const parts = path.split(".");
  let value: unknown = tokenMap[type];
  for (const part of parts) {
    if (typeof value === "object" && value !== null && part in value) {
      value = (value as Record<string, unknown>)[part];
    } else {
      return "";
    }
  }
  return typeof value === "string" ? value : "";
}
