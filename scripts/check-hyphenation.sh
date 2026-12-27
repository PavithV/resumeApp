#!/bin/sh
# Finds reads behind the hyphenation table. They only crash on some devices:
# scripts/check-hyphenation.sh <program> <bundle> <formats>
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
if ! valgrind --quiet --error-exitcode=9 --num-callers=6 --undef-value-errors=no \
  "$1" --source "$root/testdata/hyphenation.tex" --bundle "$2" --formats "$3" \
  --output "$out/out.pdf" --log "$out/out.log" --trace "$out/files" >"$out/messages" 2>&1; then
  tail -40 "$out/messages"
  exit 1
fi
echo "hyphenation stays inside its table"
