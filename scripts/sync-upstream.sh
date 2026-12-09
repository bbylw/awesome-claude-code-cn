#!/usr/bin/env bash
# Fetch latest upstream and regenerate CN README + site data.
# Usage: bash scripts/sync-upstream.sh [upstream-dir-or-url]
set -euo pipefail
cd "$(dirname "$0")/.."

UP="${1:-https://github.com/hesreallyhim/awesome-claude-code}"
DEST="/tmp/up/repo"

if [ -d "$UP" ]; then
  python3 scripts/sync.py "$UP"
else
  rm -rf "$DEST"
  git clone --depth 1 "$UP" "$DEST"
  python3 scripts/sync.py "$DEST"
fi
echo "Now run: corepack pnpm install && corepack pnpm run build"
