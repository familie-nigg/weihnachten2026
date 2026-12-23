#!/bin/zsh
# Rendert alle 3D-Animationen und macht daraus MP4s für die Webseite (public/media/fx/).
# Aufruf: zsh tools/3d/render-all.sh [szene ...]
cd "$(dirname $0)/../.."
B=/Applications/Blender.app/Contents/MacOS/Blender
mkdir -p public/media/fx
typeset -A START; START=(trophy 151 gift 1 intro 121 sting 1 vault 1)
for s in ${@:-trophy gift intro sting vault}; do
  echo "$(date '+%H:%M:%S') $s rendern …"
  rm -rf media/3d-frames/$s
  nice -n 5 $B -b --factory-startup --python tools/3d/$s.py 2>&1 | grep -E "Error|Traceback"
  ffmpeg -y -loglevel error -framerate 30 -start_number ${START[$s]} -i media/3d-frames/$s/f_%04d.jpg \
    -c:v libx264 -crf 21 -preset slow -pix_fmt yuv420p -movflags +faststart public/media/fx/$s.mp4 \
    && mkdir -p media/fx && cp public/media/fx/$s.mp4 media/fx/ && echo "$(date '+%H:%M:%S') $s fertig: $(du -h public/media/fx/$s.mp4 | cut -f1)"
done
