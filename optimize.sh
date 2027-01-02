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
# Keep a small inline fallback ready for each featured banner.
encode assets/1203220.webp 224x 42 thumbs/arcade-1-sm.jpg
encode assets/2357570.webp 224x 42 thumbs/arcade-2-sm.jpg
for kind in cinema arcade; do
  encode "thumbs/$kind.jpg" 256x 42 "thumbs/$kind-sm.jpg"
done
for sheet in posters/[0-9]*.webp; do
  n=$(basename "$sheet" .webp)
  encode "$sheet" 640x720! 56 "thumbs/film-$n.jpg"
  if [[ $n = 0 || $n = 1 || $n = 37 ]]; then
    encode "$sheet" 168x189! 41 "thumbs/film-$n-sm.jpg"
  fi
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
  if ((n<2)); then
    encode "thumbs/game-$n.jpg" 320x 41 "thumbs/game-$n-sm.jpg"
  fi
done

# Real photographs for the journal and portfolio are local. Only the two title
# photos and the first comparison need an embedded preview on slow connections.
for frame in journal optics light; do
  encode "covers/photo/$frame.webp" 192x 44 "thumbs/$frame-sm.jpg"
done
for frame in write-python ocr tasks linux; do
  magick "covers/photo/$frame.webp" -resize 360x -strip -quality 70 "covers/photo/thumb-$frame.webp"
done
