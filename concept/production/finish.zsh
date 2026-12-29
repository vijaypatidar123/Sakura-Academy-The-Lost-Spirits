#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
encoder=${FFMPEG:-ffmpeg}
for idx in {0..110..10}; do printf "file 'part-%s.mp4'\n" "$idx"; done > render/list.ffconcat
"$encoder" -hide_banner -nostdin -loglevel error -f concat -safe 0 -i render/list.ffconcat -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 224k -movflags +faststart -metadata title="Sakura Academy • The Lost Spirits" -metadata comment="Animated game concept trailer" -t 120 -y ../Sakura-Academy.mp4
