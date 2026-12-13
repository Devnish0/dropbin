#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Static export cannot contain server route handlers or the arbitrary dynamic
# /[code] route. Move them aside for the mobile build and always restore them.
BACKUP="$(mktemp -d)"
restore() {
  if [ -d "$BACKUP/api" ]; then
    mv "$BACKUP/api" src/app/api
  fi
  if [ -d "$BACKUP/code" ]; then
    mv "$BACKUP/code" "src/app/[code]"
  fi
  rm -rf "$BACKUP"
}
trap restore EXIT

mv src/app/api "$BACKUP/api"
mv "src/app/[code]" "$BACKUP/code"

# Generated route validators from an earlier web/dev run reference the routes
# that were just moved, so type checking would fail on missing modules.
rm -rf .next/types .next/dev/types

CAP_BUILD=1 \
NEXT_PUBLIC_API_BASE_URL="${NEXT_PUBLIC_API_BASE_URL:-https://dropbin.vercel.app}" \
NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-https://dropbin.vercel.app}" \
bun x next build
