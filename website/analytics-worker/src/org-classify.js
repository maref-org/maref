// 访客组织归属识别 —— 政府/机构访客是最高价值线索（P0'-1 人类裁决附加要求）
//
// 判定依据**只用服务端已有的网络信号**（Cloudflare 在每个请求上自带的
// `cf.asOrganization` / `cf.asn`）与 referrer 域名后缀 —— 不新增任何客户端探测，
// 不做设备指纹。这条边界写进了 /zh/privacy 与 /en/privacy 第 1、3 节。
//
// 为什么值得单列：MAREF 是开源 Agent 治理框架，政府与监管机构对 AI Agent
// 合规治理有真实采购需求。这类访客若混在匿名流量里会被当作普通 PV 丢掉。
//
// ⚠️ 归属判定是**启发式**，非权威判据 —— ASN 组织名由运营商自行登记，
// 可能缺失或含混。故：命中 = 值得人工核查的线索，不等于身份证明。
// 下游收入域一律按"待人工确认"处理（cold lane 恒 STRATEGIC）。

/** 组织类型。unknown 表示无可用信号，不代表"非机构"。 */
export const OrgKind = {
  GOVERNMENT: "government",
  MILITARY: "military",
  EDUCATION: "education",
  RESEARCH: "research",
  HEALTHCARE: "healthcare",
  ENTERPRISE: "enterprise",
  HOSTING: "hosting",
  UNKNOWN: "unknown",
};

// 判定顺序即优先级：先匹配者胜。军队/政府优先于教育，避免
// "National Defense University" 被归为 education。
const ORG_PATTERNS = [
  [OrgKind.MILITARY, /\b(army|navy|air\s*force|military|defen[cs]e|dod|nato)\b/i],
  [
    OrgKind.GOVERNMENT,
    /\b(gov(ernment)?|ministry|ministerial|federal|municipal|county|state\s+of|dept\.?\s+of|department\s+of|bureau|agency|administration|parliament|senate|congress|commission|authority|council|customs|tax|police|court|judiciary|regulator|regulatory)\b/i,
  ],
  // 中文与拼音登记名（国内 ASN 常见）
  [OrgKind.GOVERNMENT, /(政府|人民政府|国家|国务院|部委|监管|税务|海关|公安|法院|检察|管理局|委员会)/],
  // 央行/监管机构 —— 明确的高价值信号（政府 AI 治理采购方）
  [OrgKind.GOVERNMENT, /(peoples\s+bank|central\s+bank|中国人民银行|人民银行|reserve\s+bank)/i],
  [OrgKind.HEALTHCARE, /\b(hospital|health\s*(service|system|care)|nhs|clinic|medical\s+cent(er|re))\b/i],
  [
    OrgKind.RESEARCH,
    /\b(research\s+(institute|centre|center|council)|laboratory|national\s+lab|academy\s+of\s+sciences|cnrs|max\s*planck|fraunhofer)\b/i,
  ],
  [OrgKind.RESEARCH, /(研究院|研究所|科学院)/],
  [
    OrgKind.EDUCATION,
    /\b(universit(y|é|at|ät|eit)|college|school|education|institute\s+of\s+technology|polytechnic|academic|campus|educational)\b/i,
  ],
  [OrgKind.EDUCATION, /(大学|学院|高校)/],
  // 云厂商/机房：命中即说明这是服务器出口，组织归属信息不可信
  [
    OrgKind.HOSTING,
    /\b(amazon|aws|google|gcp|microsoft\s+azure|azure|cloudflare|digitalocean|linode|vultr|hetzner|ovh|akamai|fastly|alibaba\s+cloud|aliyun|tencent\s+cloud|huawei\s+cloud|oracle\s+cloud|hosting|datacent(er|re)|colocation|vps)\b/i,
  ],
  [OrgKind.HOSTING, /(阿里云|腾讯云|华为云|机房|数据中心)/],
];

/** 权威信号：这些顶级域受注册限制，比 ASN 组织名可信度高。 */
const DOMAIN_RULES = [
  [OrgKind.MILITARY, /(^|\.)mil(\.[a-z]{2})?$/i],
  [OrgKind.GOVERNMENT, /(^|\.)gov(\.[a-z]{2})?$/i],
  [OrgKind.GOVERNMENT, /(^|\.)gouv\.fr$/i],
  [OrgKind.GOVERNMENT, /(^|\.)gc\.ca$/i],
  [OrgKind.GOVERNMENT, /(^|\.)go\.jp$/i],
  [OrgKind.EDUCATION, /(^|\.)edu(\.[a-z]{2})?$/i],
  [OrgKind.EDUCATION, /(^|\.)ac\.[a-z]{2}$/i],
];

const ORG_MAX_LENGTH = 128;

/**
 * 清洗 ASN 组织名。
 *
 * 与 `normalizeSession` 不同，这里的值来自 Cloudflare 而非客户端，但仍走
 * 参数化绑定 + 长度截断 —— 上游字段格式无契约保证，不该由下游假设。
 */
export function normalizeOrgName(raw) {
  if (typeof raw !== "string") return "";
  // 控制字符会污染日志与后续 CSV 导出
  const value = raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().replace(/\s+/g, " ");
  if (!value) return "";
  return value.slice(0, ORG_MAX_LENGTH);
}

/** 从 referrer URL 中提取 hostname；非法输入返回空串。 */
export function hostnameFromReferrer(referrer) {
  if (typeof referrer !== "string" || !referrer) return "";
  try {
    return new URL(referrer).hostname.toLowerCase();
  } catch (e) {
    return "";
  }
}

/**
 * 判定组织类型。
 *
 * @param {string} orgName  Cloudflare `cf.asOrganization`
 * @param {string} referrer 上报的 referrer（仅取站外来源）
 * @returns {string} OrgKind 之一
 */
export function classifyOrg(orgName, referrer = "") {
  // 域名后缀受注册限制，优先于自登记的 ASN 名称
  const host = hostnameFromReferrer(referrer);
  if (host) {
    for (const [kind, pattern] of DOMAIN_RULES) {
      if (pattern.test(host)) return kind;
    }
  }

  const org = normalizeOrgName(orgName);
  if (!org) return OrgKind.UNKNOWN;

  for (const [kind, pattern] of ORG_PATTERNS) {
    if (pattern.test(org)) return kind;
  }
  return OrgKind.ENTERPRISE;
}

/**
 * 是否为值得人工核查的高价值线索。
 *
 * 只含公共部门与科教医 —— enterprise 太宽泛（几乎所有非机房流量都会落进去），
 * 当作高价值会淹没真实信号。hosting 明确排除：那是服务器出口不是人。
 */
const HIGH_VALUE_KINDS = new Set([
  OrgKind.GOVERNMENT,
  OrgKind.MILITARY,
  OrgKind.EDUCATION,
  OrgKind.RESEARCH,
  OrgKind.HEALTHCARE,
]);

export function isHighValueOrg(orgKind) {
  return HIGH_VALUE_KINDS.has(orgKind);
}

export const _internals = { ORG_MAX_LENGTH, HIGH_VALUE_KINDS, ORG_PATTERNS, DOMAIN_RULES };
