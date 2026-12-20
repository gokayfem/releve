#!/usr/bin/env bash
# Generate small GPU-ready maps from the 2K Caldera archive.
set -euo pipefail
for dir in "${MATERIALS:-materials}"/[0-9][0-9]-*; do
  out="assets/preview/${dir##*/}"
  mkdir -p "$out"
  for file in BaseColor Roughness Normal Metallic Height AO; do
    format=gray
    if [[ "$file" == BaseColor || "$file" == Normal ]]; then format=rgb24; fi
    ffmpeg -loglevel error -y -i "$dir/$file.png" -vf "scale=256:256:flags=area,format=$format" -frames:v 1 -compression_level 9 "$out/$file.png"
  done
done
