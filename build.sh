#!/usr/bin/env bash
# Build dist/site.tar.gz for the README Card Space template.
#
# Usage: ./build.sh
# Requires: bash, tar, grep, node (runs test/ against the built space.js).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST="$HERE/dist"
SITE="$DIST/site"

rm -rf "$DIST"
mkdir -p "$SITE"
cp -R "$HERE/src/." "$SITE/"

missing=0
checked=0
while IFS= read -r ref; do
  case "$ref" in http:*|https:*|//*|data:*|\#*|"") continue ;; esac
  checked=$((checked + 1))
  if [ ! -f "$SITE/${ref#./}" ]; then
    echo "missing: $ref" >&2
    missing=$((missing + 1))
  fi
done < <(grep -oE '(src|href)="[^"]+"' "$SITE/index.html" | sed -E 's/^(src|href)="//; s/"$//')
[ "$missing" -eq 0 ] || { echo "[readme] $missing local reference(s) missing" >&2; exit 1; }
[ "$checked" -gt 0 ] || { echo "[readme] found no local references to check" >&2; exit 1; }
echo "[readme] verified $checked local reference(s) resolve"

command -v node >/dev/null || { echo "[readme] node is required to test space.js" >&2; exit 1; }
SPACE_JS="$SITE/space.js" node --test "$HERE"/test/*.cjs >/dev/null \
  || { echo "[readme] space.js tests failed on the built site" >&2; exit 1; }
echo "[readme] space.js frontmatter and safe-render tests pass on the built site"

tar -czf "$DIST/site.tar.gz" -C "$SITE" .

listed="$(tar -tzf "$DIST/site.tar.gz" | sed 's#^\./##' | grep -v '^$' | sort | tr '\n' ' ')"
[ "$listed" = "favicon.svg index.html space.css space.js " ] \
  || { echo "[readme] unexpected tarball contents: $listed" >&2; exit 1; }
echo "[readme] wrote $DIST/site.tar.gz ($(wc -c < "$DIST/site.tar.gz") bytes, $(find "$SITE" -type f | wc -l) files)"
