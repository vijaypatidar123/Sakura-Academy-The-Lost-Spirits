#!/bin/zsh
set -eu
cd "${0:A:h}/.."
enc=${FFMPEG:-ffmpeg}
out=game/assets
for n in key portrait; do
 if [ -f concept/art/$n.png ]; then
  "$enc" -loglevel error -y -i concept/art/$n.png -c:v libwebp -quality 90 "$out/$n.webp"
 fi
done
for n in worlds story ending journey; do
 for i in 0 1 2 3; do
  "$enc" -loglevel error -y -i concept/art/$n.png -vf "crop=830:464:$((i%2*836+3)):$((i/2*470+3))" -c:v libwebp -quality 87 "$out/$n$i.webp"
 done
done
for n in kaushan-script fraunces nunito-sans; do
 f=concept/production/node_modules/@fontsource/$n
 cp "$f/LICENSE" "game/licenses/$n.txt"
done
cp concept/production/node_modules/@fontsource/kaushan-script/files/kaushan-script-latin-400-normal.woff2 $out/script.woff2
cp concept/production/node_modules/@fontsource/fraunces/files/fraunces-latin-900-normal.woff2 $out/title.woff2
cp concept/production/node_modules/@fontsource/nunito-sans/files/nunito-sans-latin-900-normal.woff2 $out/ui.woff2
cp concept/production/node_modules/@fontsource/nunito-sans/files/nunito-sans-latin-700-normal.woff2 $out/body.woff2
"$enc" -loglevel error -y -i concept/production/music-120*.wav -t 77.9 -af 'afade=t=in:d=0.5,afade=t=out:st=75.5:d=2.4' -ac 1 -ar 24000 -b:a 48k -compression_level 0 "$out/spring.mp3"
"$enc" -loglevel error -y -i concept/production/music-16*.wav -ac 1 -ar 44100 -b:a 96k "$out/tones.mp3"
"$enc" -loglevel error -y -ss 96 -i concept/production/music-120*.wav -af 'afade=t=in:d=0.5' -ac 2 -ar 44100 -b:a 112k "$out/finale.mp3"
du -sh "$out"; du -ah "$out" | sort -hr | head
