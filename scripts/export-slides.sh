#!/usr/bin/env bash
# Export a PDF deck for the slide player: one SVG per page, and the PDF itself.
#
# Usage: scripts/export-slides.sh DECK.pdf NAME
#
# The pages go to public/presentation/NAME/01.svg, 02.svg, and so on, and the
# PDF goes to public/presentation/NAME.pdf. pdfinfo and pdftocairo come from
# poppler-utils, which the Nix development shell provides.
set -euo pipefail

usage="usage: scripts/export-slides.sh DECK.pdf NAME"
pdf=${1:?$usage}
name=${2:?$usage}
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
pages_dir=$root/public/presentation/$name

rm -rf "$pages_dir"
mkdir -p "$pages_dir"
pages=$(pdfinfo "$pdf" | awk '/^Pages:/ { print $2 }')
for ((page = 1; page <= pages; page++)); do
    pdftocairo -svg -f "$page" -l "$page" "$pdf" "$pages_dir/$(printf '%02d' "$page").svg"
done
cp "$pdf" "$root/public/presentation/$name.pdf"
