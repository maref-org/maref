// P0'-1 组织归属识别测试 —— 政府/机构访客高价值线索的前置校验
//
// 判定依据只用服务端信号（Cloudflare ASN 组织名 + referrer 域名），
// 无任何客户端探测 —— 该边界写进了隐私政策，测试即合规契约。
//
// 运行：node --test apps/maref-cc/analytics-worker/test/org-classify.test.js

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  OrgKind,
  classifyOrg,
  hostnameFromReferrer,
  isHighValueOrg,
  normalizeOrgName,
} from "../src/org-classify.js";

// ── normalizeOrgName ─────────────────────────────────────────────────

test("normalizeOrgName 清洗控制字符并压缩空白", () => {
  assert.equal(normalizeOrgName("  Ministry  of   Justice\u0007 "), "Ministry of Justice");
});

test("normalizeOrgName 拒绝非字符串与空值", () => {
  for (const bad of [undefined, null, 42, {}, [], "", "   ", "\u0000\u0000"]) {
    assert.equal(normalizeOrgName(bad), "", `应拒绝: ${JSON.stringify(bad)}`);
  }
});

test("normalizeOrgName 超长截断（防写库膨胀）", () => {
  assert.equal(normalizeOrgName("x".repeat(200)).length, 128);
});

// ── hostnameFromReferrer ─────────────────────────────────────────────

test("hostnameFromReferrer 提取小写 hostname", () => {
  assert.equal(
    hostnameFromReferrer("https://Moe.gov.cn/page?q=1"),
    "moe.gov.cn"
  );
});

test("hostnameFromReferrer 对非法输入返回空串", () => {
  for (const bad of ["", null, undefined, 42, "not a url", "javascript:alert(1)"]) {
    assert.equal(hostnameFromReferrer(bad), "", `应拒绝: ${bad}`);
  }
});

// ── 域名规则（受注册限制，权威）──────────────────────────────────────

test("gov 域名判为 government", () => {
  assert.equal(classifyOrg("anything", "https://www.whitehouse.gov/"), OrgKind.GOVERNMENT);
});

test("gov.cn 域名判为 government（国内政府）", () => {
  assert.equal(classifyOrg("", "https://www.moe.gov.cn/"), OrgKind.GOVERNMENT);
});

test("mil 域名判为 military（含国别后缀）", () => {
  assert.equal(classifyOrg("", "https://defense.gov/"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("", "https://www.army.mil/"), OrgKind.MILITARY);
  assert.equal(classifyOrg("", "https://jcs.mil.us/"), OrgKind.MILITARY);
});

test("edu 域名判为 education", () => {
  assert.equal(classifyOrg("", "https://www.mit.edu/"), OrgKind.EDUCATION);
});

test("ac.uk / ac.cn 等学术后缀判为 education", () => {
  assert.equal(classifyOrg("", "https://www.cam.ac.uk/"), OrgKind.EDUCATION);
  assert.equal(classifyOrg("", "https://www.tsinghua.edu.cn/"), OrgKind.EDUCATION);
});

test("gouv.fr / gc.ca / go.jp 判为 government", () => {
  assert.equal(classifyOrg("", "https://www.gouv.fr/"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("", "https://www.canada.gc.ca/"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("", "https://www.kantei.go.jp/"), OrgKind.GOVERNMENT);
});

test("域名优先于 ASN 组织名（域名更可信）", () => {
  // 即便 ASN 登记名像企业，gov 域名仍胜出
  assert.equal(
    classifyOrg("State Grid Corporation", "https://www.moe.gov.cn/"),
    OrgKind.GOVERNMENT
  );
});

// ── ASN 组织名规则（启发式，仅当无权威域名时使用）───────────────────

test("含 government/ministry 的 ASN 名判为 government", () => {
  assert.equal(classifyOrg("Government of Finland"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("Ministry of Digital Affairs"), OrgKind.GOVERNMENT);
});

test("中文政府登记名判为 government", () => {
  assert.equal(classifyOrg("中华人民共和国国务院办公厅"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("北京市人民政府"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("国家市场监督管理总局"), OrgKind.GOVERNMENT);
});

test("军队相关 ASN 名判为 military 且优先于 education", () => {
  assert.equal(classifyOrg("National Defense University"), OrgKind.MILITARY);
  assert.equal(classifyOrg("U.S. Army Corps of Engineers"), OrgKind.MILITARY);
});

test("大学/学院 ASN 名判为 education", () => {
  assert.equal(classifyOrg("Stanford University"), OrgKind.EDUCATION);
  assert.equal(classifyOrg("清华大学"), OrgKind.EDUCATION);
  assert.equal(classifyOrg("Hubei Education Network"), OrgKind.EDUCATION);
  assert.equal(classifyOrg("Ministry of Education"), OrgKind.GOVERNMENT, "教育主管部门优先判为政府");
});

test("央行 ASN 名判为 government（监管机构是政府 AI 治理采购方）", () => {
  assert.equal(classifyOrg("Peoples Bank of China"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("European Central Bank"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("Federal Reserve System"), OrgKind.GOVERNMENT);
  assert.equal(classifyOrg("中国人民银行"), OrgKind.GOVERNMENT);
});

test("研究院 ASN 名判为 research", () => {
  assert.equal(classifyOrg("Chinese Academy of Sciences"), OrgKind.RESEARCH);
  assert.equal(classifyOrg("中国科学院计算机网络信息中心"), OrgKind.RESEARCH);
  assert.equal(classifyOrg("Fraunhofer-Gesellschaft"), OrgKind.RESEARCH);
});

test("医院 ASN 名判为 healthcare", () => {
  assert.equal(classifyOrg("NHS Digital"), OrgKind.HEALTHCARE);
  assert.equal(classifyOrg("Boston Children's Hospital"), OrgKind.HEALTHCARE);
});

// ── 云厂商 / 机房：出口不可信，判为 hosting 而非高价值 ──────────────

test("云厂商 ASN 判为 hosting（服务器出口，非机构访问者）", () => {
  assert.equal(classifyOrg("Amazon.com, Inc."), OrgKind.HOSTING);
  assert.equal(classifyOrg("Google LLC"), OrgKind.HOSTING);
  assert.equal(classifyOrg("Microsoft Azure"), OrgKind.HOSTING);
  assert.equal(classifyOrg("Cloudflare, Inc."), OrgKind.HOSTING);
  assert.equal(classifyOrg("阿里云"), OrgKind.HOSTING);
  assert.equal(classifyOrg("Tencent Cloud Computing"), OrgKind.HOSTING);
});

// ── 无信号与默认值 ──────────────────────────────────────────────────

test("无 ASN 名且无 referrer 时判为 unknown", () => {
  assert.equal(classifyOrg(""), OrgKind.UNKNOWN);
  assert.equal(classifyOrg(undefined), OrgKind.UNKNOWN);
});

test("有 ASN 名但未命中任何规则时判为 enterprise（非 unknown）", () => {
  assert.equal(classifyOrg("Acme Manufacturing Co."), OrgKind.ENTERPRISE);
  assert.equal(classifyOrg("全球股份有限公司"), OrgKind.ENTERPRISE);
});

test("非机构 referrer 不影响 ASN 判定", () => {
  assert.equal(
    classifyOrg("Federal Reserve System", "https://news.ycombinator.com/"),
    OrgKind.GOVERNMENT
  );
});

// ── 高价值线索判定 ──────────────────────────────────────────────────

test("公共部门/科教医是高价值，企业/机房/未知不是", () => {
  for (const kind of [
    OrgKind.GOVERNMENT,
    OrgKind.MILITARY,
    OrgKind.EDUCATION,
    OrgKind.RESEARCH,
    OrgKind.HEALTHCARE,
  ]) {
    assert.equal(isHighValueOrg(kind), true, `${kind} 应为高价值`);
  }
  for (const kind of [OrgKind.ENTERPRISE, OrgKind.HOSTING, OrgKind.UNKNOWN]) {
    assert.equal(isHighValueOrg(kind), false, `${kind} 不应为高价值`);
  }
});

test("enterprise 类目最宽泛，避免将 hosting 误判为 enterprise 带来的信号淹没", () => {
  // hosting 必须被明确排除在"高价值"之外
  assert.equal(isHighValueOrg(OrgKind.HOSTING), false);
});
