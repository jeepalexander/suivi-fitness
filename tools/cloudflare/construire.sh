#!/bin/sh
# Assemble ./site pour Cloudflare à partir des branches main et dev de GitHub (co-auteur : Claude).
set -eu
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
for b in main dev; do
  git fetch --quiet --depth 1 origin "$b"
  mkdir "$tmp/$b"
  git archive FETCH_HEAD | tar -x -C "$tmp/$b"
done
python3 "$tmp/dev/tools/assembler_site.py" "$tmp/main" "$tmp/dev" "$tmp/site" --nouvelle
rm -rf site
mv "$tmp/site" site
rm -rf "$tmp"
