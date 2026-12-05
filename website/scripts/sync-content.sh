#!/usr/bin/env bash
# sync-content.sh — 从知识库和 public/maref 同步内容到网站
# 用法: ./scripts/sync-content.sh [--dry-run] [--blog]
# 频率: 每周 (WEBSITE_SPEC §10.3)
set -euo pipefail

OPENCLAW_ROOT="${OPENCLAW_ROOT:-}"
ATHENA_KB_ROOT="${ATHENA_KB_ROOT:-}"
MAREF_PUBLIC_ROOT="${MAREF_PUBLIC_ROOT:-}"
[ -n "$OPENCLAW_ROOT" ] || { echo "错误: 未设置 OPENCLAW_ROOT" >&2; exit 1; }
[ -n "$ATHENA_KB_ROOT" ] || { echo "错误: 未设置 ATHENA_KB_ROOT" >&2; exit 1; }
[ -n "$MAREF_PUBLIC_ROOT" ] || { echo "错误: 未设置 MAREF_PUBLIC_ROOT" >&2; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
WEBSITE_CONTENT="$PROJECT_DIR/src/content"
PUBLIC_MAREF="$MAREF_PUBLIC_ROOT"
KNOWLEDGE_BASE="$ATHENA_KB_ROOT"

DRY_RUN=false
SYNC_BLOG=false

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=true ;;
    --blog) SYNC_BLOG=true ;;
  esac
done

sync_file() {
  local src="$1" dst="$2" desc="$3"
  if [ ! -f "$src" ]; then
    echo "  ⚠️  Source not found: $src"
    return
  fi
  if $DRY_RUN; then
    echo "  [DRY-RUN] Would sync: $desc"
    return
  fi
  mkdir -p "$(dirname "$dst")"
  cp "$src" "$dst"
  echo "  ✅ $desc"
}

echo "=== Content Sync: $(date '+%Y-%m-%d %H:%M') ==="
echo ""

# 1. README — product description reference
echo "[1/6] Syncing product descriptions..."
sync_file \
  "$PUBLIC_MAREF/README.md" \
  "$WEBSITE_CONTENT/pages/product-overview.md" \
  "README → content/pages/product-overview.md"

# 2. CHANGELOG — release notes
echo "[2/6] Syncing changelog..."
sync_file \
  "$PUBLIC_MAREF/CHANGELOG.md" \
  "$WEBSITE_CONTENT/pages/changelog.md" \
  "CHANGELOG → content/pages/changelog.md"

# 3. CONTRIBUTING — community guide
echo "[3/6] Syncing contributing guide..."
sync_file \
  "$PUBLIC_MAREF/CONTRIBUTING.md" \
  "$WEBSITE_CONTENT/pages/contributing.md" \
  "CONTRIBUTING → content/pages/contributing.md"

# 4. Feature descriptions from knowledge base (governance/defense/crypto/evolution)
echo "[4/6] Syncing feature descriptions..."
for f in governance defense evolution cryptography; do
  src="$WEBSITE_CONTENT/features/$f.md"
  # Features are maintained directly in website content; check if source exists
  if [ -f "$src" ]; then
    echo "  ✅ Feature page exists: $f"
  else
    echo "  ⚠️  Feature page not yet created: $f (src/content/features/$f.md)"
  fi
done

# 5. Version sync — pyproject.toml（STATE.yaml 事实链基准）→ llms.txt/llms-zh.txt
echo "[5/6] Syncing version into llms.txt..."
VERSION=$(python3 -c "import tomllib; print(tomllib.load(open('$PUBLIC_MAREF/pyproject.toml','rb'))['project']['version'])")
if $DRY_RUN; then
  echo "  [DRY-RUN] Would set llms.txt / ai/summary.json version → v$VERSION"
else
  sed -i '' "s/^- Version: .*/- Version: v$VERSION/" "$PROJECT_DIR/public/llms.txt"
  sed -i '' "s/^- 版本: .*/- 版本: v$VERSION/" "$PROJECT_DIR/public/llms-zh.txt"
  sed -i '' "s/\"softwareVersion\": \"[^\"]*\"/\"softwareVersion\": \"$VERSION\"/" "$PROJECT_DIR/public/ai/summary.json"
  echo "  ✅ llms.txt / llms-zh.txt / ai/summary.json version → v$VERSION"
fi

# 6. Master-draft bridge — approved 母稿 → blog collection（叙事生成线 L3）
echo "[6/6] Bridging approved master drafts → src/content/blog/..."
DRAFTS_DIR="$(cd "$PROJECT_DIR/../../content-drafts" 2>/dev/null && pwd)" || DRAFTS_DIR=""
if [ -z "$DRAFTS_DIR" ]; then
  echo "  ⚠️  content-drafts/ not found (expected at openclaw/content-drafts/)"
else
  BRIDGE_DRY_RUN=$DRY_RUN PROJECT_DIR="$PROJECT_DIR" DRAFTS_DIR="$DRAFTS_DIR" python3 - <<'PYEOF'
import os, re
from pathlib import Path

import yaml

drafts = Path(os.environ["DRAFTS_DIR"])
out_base = Path(os.environ["PROJECT_DIR"]) / "src" / "content" / "blog"
dry = os.environ["BRIDGE_DRY_RUN"] == "true"
TRACK_TO_LANG = {"en-dev": "en", "zh-mgmt": "zh"}

count = 0
for f in sorted(drafts.glob("*.md")):
    if f.name == "TEMPLATE.md":
        continue
    text = f.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", text, re.S)
    if not m:
        print(f"  ⚠️  no frontmatter: {f.name}")
        continue
    fm, body = yaml.safe_load(m.group(1)) or {}, m.group(2)
    if fm.get("status") != "approved":
        continue
    lang = TRACK_TO_LANG.get(fm.get("track"))
    if not lang:
        print(f"  ⚠️  unknown track {fm.get('track')}: {f.name}")
        continue
    slug = f.stem
    out_fm = {
        "title": fm["title"],
        "description": fm["description"],
        "date": str(fm["date"]),
        "author": fm.get("author", "MAREF Engineering"),
        "lang": lang,
        "llm_summary": fm.get("llm_summary", ""),
        "canonical": fm.get("canonical", ""),
        "tags": fm.get("tags", []),
        "sources": fm.get("sources", []),
    }
    out = out_base / lang / f"{slug}.md"
    rendered = "---\n" + yaml.safe_dump(out_fm, allow_unicode=True, sort_keys=False) + "---\n\n" + body.strip() + "\n"
    if dry:
        print(f"  [DRY-RUN] Would bridge: {f.name} → blog/{lang}/{slug}.md")
    else:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(rendered, encoding="utf-8")
        print(f"  ✅ {f.name} → blog/{lang}/{slug}.md")
    count += 1
print(f"  bridged {count} approved draft(s)")
PYEOF
fi

echo ""
echo "=== Sync complete ==="
echo ""
echo "Next step: Run 'pnpm build' to verify content renders correctly."
