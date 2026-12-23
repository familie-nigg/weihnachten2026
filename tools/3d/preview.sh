#!/bin/zsh
# Vorschau-Kontaktbogen: zsh tools/3d/preview.sh <frame> obj1 obj2 ...
cd "$(dirname $0)/../.."; f=$1; shift; rm -f media/3d-frames/pv/sheet.jpg
for x in $@; do echo "== $x"; /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/3d/items.py -- obj=$x frame=$f 2>&1 | grep -E "Error|line [0-9]+" | cut -c1-200 | tail -4; done
cd media/3d-frames/pv && ffmpeg -y -loglevel error -pattern_type glob -i '*_[0-9]*.jpg' -vf "scale=640:360,tile=3x5" -frames:v 1 sheet.jpg; echo FERTIG
