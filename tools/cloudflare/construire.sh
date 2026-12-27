#!/bin/sh
# Assemble ./site pour Cloudflare à partir des branches main et dev de GitHub (co-auteur : Claude).
set -eu
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
# Dépôt privé : le secret de fabrication CLE_GITHUB (clé GitHub en lecture seule, réglée dans Cloudflare) sert à aller
# chercher les deux branches. Sans lui, on passe par « origin », ce qui suffit tant que le dépôt est public.
lire() {
  if [ -n "${CLE_GITHUB:-}" ]; then
    entete=$(printf 'x-access-token:%s' "$CLE_GITHUB" | base64 | tr -d '\n')
    git -c "http.https://github.com/.extraheader=AUTHORIZATION: basic $entete" \
      fetch --quiet --depth 1 https://github.com/jeepalexander/suivi-fitness.git "$1"
  else
    git fetch --quiet --depth 1 origin "$1"
  fi
}
if [ -n "${CLE_GITHUB:-}" ]; then echo "Lecture de GitHub avec la clé"; else echo "Lecture de GitHub sans clé"; fi
for b in main dev; do
  lire "$b"
  mkdir "$tmp/$b"
  git archive FETCH_HEAD | tar -x -C "$tmp/$b"
done
python3 "$tmp/dev/tools/assembler_site.py" "$tmp/main" "$tmp/dev" "$tmp/site" --nouvelle
rm -rf site
mv "$tmp/site" site
rm -rf "$tmp"
