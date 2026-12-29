#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
encoder=${FFMPEG:-ffmpeg}
mkdir -p render
file="render/part-$1.mp4"
printf 'Bounded video render, zsh %s, section %s-%s\n' "$$" "$1" "$2"
node scene.mjs film "$1" "$2" | "$encoder" -hide_banner -loglevel error -nostdin -y -f rawvideo -pixel_format rgba -video_size 1920x1080 -framerate 30 -i pipe:0 -c:v libx264 -pix_fmt yuv420p -preset veryfast -threads 6 -crf 16 -g 60 -bf 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709 "$file"
