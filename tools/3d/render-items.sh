#!/bin/zsh
# Rendert 3D-Szenen und macht Videos mit Lichtschein (Bloom): zsh tools/3d/render-items.sh [szene ...]
cd "$(dirname $0)/../.."; mkdir -p public/media/fx media/fx
typeset -A OUT; OUT=(titel intro koffer koffer geschenk gift pokal trophy)
L=(titel geschenk koffer pokal gifts gameshow missions escape apero fondue songs book film prayer dessert netflix reveal); [ $# -gt 0 ] && L=($@)
for s in $L; do
  echo "$(date '+%H:%M:%S') $s …"; d=media/3d-frames/item_$s; rm -rf $d
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/3d/items.py -- obj=$s 2>&1 | grep -E "Error|line [0-9]+"
  n=${OUT[$s]:-a_$s}; first=$(ls $d | head -1 | tr -dc 0-9)
  ffmpeg -y -loglevel error -framerate 24 -start_number $((10#$first)) -i $d/f_%04d.jpg -filter_complex "format=gbrp,split[a][b];[b]scale=400:-1,curves=all='0/0 0.55/0 0.85/0.6 1/1',gblur=sigma=11,scale=1600:900[g];[a][g]blend=all_mode=screen:all_opacity=0.75,format=yuv420p" -c:v libx264 -crf 21 -preset slow -movflags +faststart public/media/fx/$n.mp4 && cp public/media/fx/$n.mp4 media/fx/ && rm -rf $d && echo "$(date '+%H:%M:%S') $n.mp4 $(du -h public/media/fx/$n.mp4 | cut -f1)"
done; echo ALLES FERTIG
