#!/bin/zsh
# Rendert die 3D-Berghütte (Endlos-Schleife) nach den anderen Szenen → public/media/bg/hut.mp4
cd "$(dirname $0)/../.."; while pgrep -f "zsh tools/3d/render-items.sh" >/dev/null; do sleep 5; done
echo "$(date '+%H:%M:%S') hut …"; d=media/3d-frames/hut; rm -rf $d
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/3d/hut.py 2>&1 | grep -E "Error|line [0-9]+"
ffmpeg -nostdin -y -loglevel error -framerate 24 -start_number 1 -i $d/f_%04d.jpg -filter_complex "format=gbrp,split[a][b];[b]scale=400:-1,curves=all='0/0 0.6/0 0.9/0.6 1/1',gblur=sigma=9,scale=1600:900[g];[a][g]blend=all_mode=screen:all_opacity=0.7,format=yuv420p" -c:v libx264 -crf 20 -preset slow -movflags +faststart public/media/bg/hut.mp4 && cp public/media/bg/hut.mp4 media/bg/ && echo "$(date '+%H:%M:%S') hut.mp4 $(du -h public/media/bg/hut.mp4 | cut -f1)"
