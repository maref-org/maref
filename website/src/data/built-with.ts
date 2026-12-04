// "Built with MAREF" 展示墙数据源。
// 空数组是默认状态：只登记使用者主动提交且经人工核验的项目，不预填、不虚构。

export interface BuiltWithEntry {
  name: string;
  url: string;
  description: string;
  since?: string;
}

export const builtWith: BuiltWithEntry[] = [];
