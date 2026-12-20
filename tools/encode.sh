#!/bin/bash
set -euo pipefail
mkdir -p output
size=1920:1080
name=Releve-Release-1080p
level=4.2
crf=15
maxrate=21M
preset=fast
if [[ "${1:-}" = "4K" ]]; then
  size=3840:2160
  name=Releve-Release-4K
  level=5.2
  crf=15.5
  maxrate=54M
  preset=veryfast
fi
ffmpeg -v error -y -framerate 60 -start_number 0 -i cache/master/%05d.jpg -i cache/music.m4a -vf "scale=$size:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1" -c:v libx264 -profile:v high -level "$level" -crf "$crf" -preset "$preset" -g 120 -maxrate "$maxrate" -bufsize "$maxrate" -colorspace bt709 -color_trc bt709 -color_primaries bt709 -metadata title="Relevé · Original and ten Caldera materials" -metadata comment="Original ballet footage filmed by Gustavo Fring, Pexels 5897369. Hand-keyed dance with Caldera materials, Shader Skills and an adaptation of Kevin Ngo’s Nightglass Kestrel." -movflags +faststart -c:a copy -t 20 "output/$name.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,display_aspect_ratio,r_frame_rate,duration,nb_frames:format=size -of compact "output/$name.mp4"
