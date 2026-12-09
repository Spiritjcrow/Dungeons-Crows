#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
if [[ -x "$ROOT/WebPrototype/node_modules/.bin/tsc" ]]; then
  TSC=("$ROOT/WebPrototype/node_modules/.bin/tsc")
elif command -v tsc >/dev/null 2>&1; then
  TSC=(tsc)
else
  TSC=(npx --yes --package typescript@5.8.3 tsc)
fi
"${TSC[@]}" --version
"${TSC[@]}" --strict --target ES2022 --module commonjs --outDir "$OUT" \
  "$ROOT/WebPrototype/backend/game.ts" \
  "$ROOT/WebPrototype/backend/flight.ts" \
  "$ROOT/WebPrototype/backend/store.ts"
node "$ROOT/WebPrototype/tests/rules-regression.cjs" "$OUT"
