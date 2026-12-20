#!/usr/bin/env bash
set -euo pipefail
bash tools/prepare.sh
if [[ -z "${MATERIALS:-}" ]]; then python3 tools/materials.py; fi
python3 tools/score.py
ffmpeg -v error -y -i cache/score.wav -af loudnorm=I=-16:TP=-1.5:LRA=9 -ar 48000 -c:a aac -b:a 256k cache/music.m4a
FRAMES=cache/master WIDTH=3840 HEIGHT=2160 node tools/render.cjs
bash tools/encode.sh
bash tools/encode.sh 4K
