#!/usr/bin/env bash
# Gera frontend/src/lib/content-dates.json — datas REAIS (git log) para o
# lastmod do sitemap. Correr antes do docker build: dentro da imagem nao ha
# .git, e os mtimes do checkout nao sao fiaveis (o git reset --hard da VPS
# achata-os todos para a hora do deploy).
#
# Granularidade: por pagina estatica (4) + por manual (6). Os topicos herdam
# a data do manual. Sem data disponivel a entrada e omitida (o sitemap omite
# o lastModified nesse caso — honesto em vez de mentir com a data do build).
#
# Uso: bash scripts/content-dates.sh   (idempotente; sem .git nao faz nada)
set -euo pipefail
cd "$(dirname "$0")/.."

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  echo "AVISO: sem .git — a manter o content-dates.json existente"
  exit 0
fi

git_date() { git log -1 --format=%cs -- "$1" 2>/dev/null || true; }

OUT="frontend/src/lib/content-dates.json"

{
  printf '{\n'
  printf '  "_generated_by": "scripts/content-dates.sh",\n'
  printf '  "static": {\n'
  first=1
  for entry in "/:frontend/src/app/page.tsx" \
               "/sobre:frontend/src/app/sobre/page.tsx" \
               "/manuals:frontend/src/app/manuals/page.tsx" \
               "/changelog:frontend/src/app/changelog/page.tsx"; do
    route="${entry%%:*}"
    file="${entry#*:}"
    d=$(git_date "$file")
    [ -z "$d" ] && continue
    [ "$first" -eq 0 ] && printf ',\n'
    printf '    "%s": "%s"' "$route" "$d"
    first=0
  done
  printf '\n  },\n'
  printf '  "manuals": {\n'
  first=1
  for dir in frontend/src/content/manuals/*/; do
    [ -d "$dir" ] || continue
    code=$(basename "$dir")
    d=$(git_date "$dir")
    [ -z "$d" ] && continue
    [ "$first" -eq 0 ] && printf ',\n'
    printf '    "%s": "%s"' "$code" "$d"
    first=0
  done
  printf '\n  }\n}\n'
} > "$OUT"

echo "content-dates gerado: $OUT"
