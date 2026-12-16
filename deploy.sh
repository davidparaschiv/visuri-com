#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "$#" in
  0) mode=publish ;;
  1) [ "$1" = "--dry-run" ] || { echo "Utilizare: ./deploy.sh [--dry-run]" >&2; exit 2; }
     mode=test ;;
  *) exit 2 ;;
esac
test -d .git && test "$(git rev-parse --show-toplevel)" = "$(pwd -P)" || {
  echo "Rulează din proiectul Git al site-ului." >&2; exit 1;
}
if [ "$mode" = publish ] && [ "$(git branch --show-current)" != main ]; then
  echo "Publicarea Visuri Web se face din main." >&2
  exit 1
fi
node build.mjs
node --check dist/assets/main.js
# Build the Pages tree in an isolated index, leaving the source branch untouched.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export GIT_DIR="$(pwd -P)/.git" GIT_WORK_TREE="$(pwd -P)/dist" GIT_INDEX_FILE="$tmp/index"
(
  cd dist
  git read-tree --empty
  git add -f --all -- .
)
tree=$(git write-tree)
git ls-tree --name-only "$tree"
if [ "$mode" = test ]; then
  echo "Simulare încheiată. Nimic trimis."
  exit 0
fi
git remote get-url origin >/dev/null || {
  echo "Adaugă repository-ul site-ului prin git remote add origin URL." >&2; exit 1;
}
ref=refs/heads/gh-pages
git ls-remote --symref origin HEAD "$ref" > "$tmp/refs"
if grep -q '^ref: refs/heads/gh-pages[[:space:]]' "$tmp/refs"; then
  echo "gh-pages este branch-ul implicit. Setează main ca branch implicit pentru surse." >&2; exit 1
fi
old=$(awk '$2 == "refs/heads/gh-pages" {print $1}' "$tmp/refs")
commit=$(git commit-tree "$tree" -m "Publicare $(cat dist/CNAME) $(date -u +%FT%TZ)")
git push --force-with-lease="$ref:$old" origin "$commit:$ref"
echo "Publicat pe gh-pages. Verifică Pages și DNS pentru $(cat dist/CNAME)."
