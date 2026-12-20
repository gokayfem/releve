#!/usr/bin/env bash
set -euo pipefail
mkdir -p cache/negative reference output
if [[ ! -s reference/5897369.mp4 ]]; then
  echo 'Fetching Gustavo Fring’s original from Pexels (clip 5897369).'
  curl --fail --show-error --location --retry 2 --proto '=https' \
    'https://videos.pexels.com/video-files/5897369/5897369-hd_1920_1080_30fps.mp4' \
    -o reference/5897369.mp4.part
  mv reference/5897369.mp4.part reference/5897369.mp4
fi
ffmpeg -v error -y -ss 8.5 -i reference/5897369.mp4 -an \
  -vf 'fps=30,crop=960:1080:392:0,scale=in_range=tv:out_range=full:in_color_matrix=bt709,format=rgb24' \
  -frames:v 300 -compression_level 2 -start_number 0 cache/negative/%04d.png
test -s cache/negative/0299.png || { echo 'Expected 300 source frames' >&2; exit 1; }
