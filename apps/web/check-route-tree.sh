#!/usr/bin/env bash
# Fails when src/routeTree.gen.ts doesn't match src/routes/. It regenerates the file, so committing
# it fixes the failure; the pre-commit hook does that on its own (lefthook.yml).
set -euo pipefail
cd "$(dirname "$0")"

tree=src/routeTree.gen.ts
before=$(cat "$tree")
pnpm exec tsr generate > /dev/null

if [[ $(cat "$tree") != "$before" ]]; then
  echo "$tree was out of date with src/routes/. It is regenerated now: commit it."
  exit 1
fi
