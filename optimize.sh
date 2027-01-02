#!/usr/bin/env bash
# Build small, broadly decodable JPEG grids from the local originals. Requires ImageMagick 7.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p thumbs
encode() {
  magick "$1" -strip -resize "$2" -sampling-factor 4:2:0 -quality "$3" "$4"
}
encode posters/shawshank.jpg 960x 64 thumbs/cinema.jpg
encode public/hero.jpg 1344x 67 thumbs/arcade.jpg
encode public/hero.jpg 1080x 55 thumbs/arcade-mobile.jpg
for sheet in posters/[0-9]*.webp; do
  n=$(basename "$sheet" .webp)
  encode "$sheet" 640x720! 56 "thumbs/film-$n.jpg"
done
last=$(python3 -c 'import json;print(max(g["image"] for g in json.load(open("content/games.json"))))')
for ((i=0; i<=last; i+=8)); do
  photos=()
  for ((j=i; j<i+8; ++j)); do
    if [[ -f public/$j.jpg ]]; then photos+=("public/$j.jpg"); else photos+=(xc:black); fi
  done
  n=$((i/8))
  magick montage "${photos[@]}" -resize '280x132^' -gravity center -extent 280x132 \
    -background black -tile 4x2 -geometry +0+0 -strip -sampling-factor 4:2:0 -quality 61 "thumbs/game-$n.jpg"
done

# Used only after both full-resolution formats have failed.
encode covers/photo/light.webp 192x 44 thumbs/light-sm.jpg
for frame in write-python ocr tasks linux; do
  magick "covers/photo/$frame.webp" -resize 360x -strip -quality 70 "covers/photo/thumb-$frame.webp"
done
node optimize.cjs
