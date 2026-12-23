#!/bin/zsh
# Musik pro Szene zuschneiden (gemeinfreie Aufnahmen der US Air Force / Army Bands) und in fertige Szenen mischen.
cd "$(dirname $0)/.."; M=public/media/music; R=media/film-raw/music; mkdir -p $R media/film-neu
c(){ [ -f $R/$1.ok ] || { ffmpeg -nostdin -y -loglevel error -ss $3 -i $M/$2.mp3 -t 175 -af loudnorm=I=-20:TP=-2 -ar 48000 -b:a 160k $R/$1.mp3 && touch $R/$1.ok; }; }
c c01 christian/silent-nights 0; c c02 classics/carol-of-the-bells 0; c c03 dinner/winter 0; c c04 dinner/bleak-midwinter 0; c c05 dinner/winter 200
c c06 celebration/christmas-overture 0; c e11a christian/o-holy-night 60; c e11b christian/o-holy-night 60; c e12a christian/silent-nights 0; c e12b christian/silent-nights 0
for v in a b; do c d1$v dinner/bells-of-speyer 0; c d2$v classics/carol-of-the-bells 60; c d3$v dinner/winter 360; c d4$v dinner/bleak-midwinter 120; c d5$v christian/lo-how-a-rose 10; done
for f in media/film/*.mp4; do s=$(basename $f .mp4); [ -f $R/$s.mix ] && continue; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $f)
  ffmpeg -nostdin -y -loglevel error -i $f -stream_loop -1 -i $R/$s.mp3 -filter_complex "[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.6,afade=in:d=2,afade=out:st=$((D-3)):d=3[m];[0:a]volume=2.6[x];[x][m]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.9[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t $D -movflags +faststart media/film-neu/$s.mp4 && mv media/film-neu/$s.mp4 $f && touch $R/$s.mix && echo "$s $(ffmpeg -nostdin -hide_banner -i $f -af volumedetect -vn -f null - 2>&1 | grep -oE '(mean|max)_volume.*' | tr '\n' ' ')"
done; rmdir media/film-neu; echo FERTIG
