cd /Users/levinnigg/weihnachten2026/media; O=test-tmp/cs; T=$O/t; mkdir -p $T
for s in c01 c02 c03 c04 c05 c06 d1 d2 d3 d4 d5 e11 e12; do rm -f $T/*; i=0
 for f in film-raw/${s}*_*.mp4; do b=$(basename $f .mp4); ffmpeg -nostdin -y -loglevel error -i $f -vf "fps=1/2,scale=256:-1,tile=3x1:padding=2" -frames:v 1 $T/$b.jpg; done
 ffmpeg -nostdin -y -loglevel error -pattern_type glob -i "$T/*.jpg" -vf "tile=3x8:padding=8:color=red" -frames:v 1 $O/$s.jpg; echo $s; done; echo FERTIG
