#!/usr/bin/env bash
# sync-versions.sh — 从 pyproject.toml 同步版本号到网站所有位置
# 用法: ./scripts/sync-versions.sh [--dry-run]
# 依赖: python3 (tomllib)
set -euo pipefail

MAREF_PUBLIC_ROOT="${MAREF_PUBLIC_ROOT:-}"
[ -n "$MAREF_PUBLIC_ROOT" ] || { echo "错误: 未设置 MAREF_PUBLIC_ROOT" >&2; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PUBLIC_MAREF="$MAREF_PUBLIC_ROOT"

DRY_RUN=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=true ;;
  esac
done

# 从 pyproject.toml 读取版本号（单一事实源）
if [ ! -f "$PUBLIC_MAREF/pyproject.toml" ]; then
  echo "❌ pyproject.toml not found at $PUBLIC_MAREF/pyproject.toml"
  exit 1
fi

# 使用 grep 提取版本号（兼容 Python 3.10+）
VERSION=$(grep -E '^version\s*=\s*"' "$PUBLIC_MAREF/pyproject.toml" | head -1 | sed 's/version *= *"\([^"]*\)"/\1/')
if [ -z "$VERSION" ]; then
  echo "❌ Could not extract version from pyproject.toml"
  exit 1
fi
echo "📦 Source version from pyproject.toml: v$VERSION"

# 定义需要同步的位置
# 格式: "文件路径|搜索模式|替换模板"
# 版本号格式: 主版本.次版本 (如 v0.54) 用于 About 页
MAJOR_MINOR=$(echo "$VERSION" | sed 's/\([0-9]*\.[0-9]*\).*/\1/')
declare -a SYNC_TARGETS=(
  # llms.txt (英文)
  "$PROJECT_DIR/public/llms.txt|^- Version: .*|- Version: v$VERSION"
  # llms-zh.txt (中文)
  "$PROJECT_DIR/public/llms-zh.txt|^- 版本: .*|- 版本: v$VERSION"
  # ai/summary.json
  "$PROJECT_DIR/public/ai/summary.json|\"softwareVersion\": \"[^\"]*\"|\"softwareVersion\": \"$VERSION\""
  # About 页 (英文) - 主版本号显示
  "$PROJECT_DIR/src/pages/en/about.astro|color: var\\(--color-brand-accent-blue\\);\">v[0-9]+\\.[0-9]+</div>|color: var(--color-brand-accent-blue);\">v$MAJOR_MINOR</div>"
  # About 页 (中文) - 主版本号显示
  "$PROJECT_DIR/src/pages/zh/about.astro|color: var\\(--color-brand-accent-blue\\);\">v[0-9]+\\.[0-9]+</div>|color: var(--color-brand-accent-blue);\">v$MAJOR_MINOR</div>"
  # CompetitiveTable - MAREF 版本名
  "$PROJECT_DIR/src/components/sections/CompetitiveTable.astro|fullName: \"MAREF v[0-9.]*\"|fullName: \"MAREF v$VERSION\""
  # 白皮书索引页 (英文) - 只更新技术白皮书的 meta
  "$PROJECT_DIR/src/pages/en/whitepaper/index.astro|meta: \"v[0-9]+\.[0-9]+\.[0-9]+-beta · 2026-05-25\"|meta: \"v$VERSION · 2026-05-25\""
  # 白皮书索引页 (中文) - 只更新技术白皮书的 meta
  "$PROJECT_DIR/src/pages/zh/whitepaper/index.astro|meta: \"v[0-9]+\.[0-9]+\.[0-9]+-beta · 2026-05-25\"|meta: \"v$VERSION · 2026-05-25\""
  # 技术白皮书 (英文)
  "$PROJECT_DIR/src/pages/en/whitepaper/technical.md|\\*\\*Version\\*\\*: v[0-9.-]*|**Version**: v$VERSION"
  # 技术白皮书 (中文)
  "$PROJECT_DIR/src/pages/zh/whitepaper/technical.md|\\*\\*版本\\*\\*: v[0-9.-]*|**版本**: v$VERSION"
)

UPDATED=0
SKIPPED=0

for target in "${SYNC_TARGETS[@]}"; do
  IFS='|' read -r file pattern replacement <<< "$target"
  
  if [ ! -f "$file" ]; then
    echo "  ⚠️  File not found: $file"
    ((SKIPPED++)) || true
    continue
  fi
  
  # 检查是否需要更新
  if grep -qE "$pattern" "$file" 2>/dev/null; then
    # 提取当前值
    current=$(grep -oE "$pattern" "$file" | head -1)
    if $DRY_RUN; then
      echo "  [DRY-RUN] Would update: $(basename "$file")"
      echo "    Current: $current"
      echo "    New: v$VERSION"
    else
      sed -i '' "s|$pattern|$replacement|g" "$file"
      echo "  ✅ Updated: $(basename "$file")"
    fi
    ((UPDATED++)) || true
  else
    echo "  ℹ️  Already up-to-date or pattern not matched: $(basename "$file")"
    ((SKIPPED++)) || true
  fi
done

echo ""
echo "=== Version sync complete ==="
echo "  Updated: $UPDATED files"
echo "  Skipped: $SKIPPED files"
echo "  Version: v$VERSION"

if $DRY_RUN; then
  echo ""
  echo "Run without --dry-run to apply changes."
fi
