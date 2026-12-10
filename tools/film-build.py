#!/usr/bin/env python3
"""Schneidet pro Szene die KI-Videoclips zu einer MP4 (1920x1080, H.264) und schreibt WebVTT-Untertitel.
Erwartet Clips unter media/film-raw/<shot-id>.mp4 und optional Stimmen unter media/film-raw/voice/<szene>_<nr>.mp3.
Fehlt ein Clip, wird die Szene NICHT gebaut (nie Platzhalter als fertigen Film ausgeben).
Aufruf: python3 tools/film-build.py [szene ...]"""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'media', 'film-raw')
OUT = os.path.join(ROOT, 'media', 'film')
plan = json.load(open(os.path.join(ROOT, 'FILM_SHOTS.json')))

def probe(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)

def ts(t):
    h, m = int(t // 3600), int(t % 3600 // 60)
    return f'{h:02d}:{m:02d}:{t % 60:06.3f}'

def build(sid):
    sc = plan['szenen'][sid]
    clips = [os.path.join(RAW, s['id'] + '.mp4') for s in sc['shots']]
    missing = [c for c in clips if not os.path.exists(c)]
    if missing:
        print(sid, 'fehlt', len(missing), 'Clips – nicht gebaut'); return False
    per = sc['dauer'] / len(clips)
    os.makedirs(OUT, exist_ok=True)
    inputs, filters = [], []
    for i, c in enumerate(clips):
        inputs += ['-i', c]
        src = probe(c)
        d = per
        f = max(1.0, per / src) if src else 1.0  # zu kurze Clips minimal verlangsamen
        # Clip auf Länge, 1080p, 25 fps, sanfte Überblendung über Fades
        filters.append(f'[{i}:v]trim=0:{min(src, per):.3f},setpts=(PTS-STARTPTS)*{f:.4f},scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=25,format=yuv420p,fade=in:0:6,fade=out:st={max(0, d - 0.24):.3f}:d=0.24[v{i}]')
    filters.append(''.join(f'[v{i}]' for i in range(len(clips))) + f'concat=n={len(clips)}:v=1:a=0[v]')
    # Stimmen der Reihe nach verteilen
    lines = sc['audio']
    voice = [os.path.join(RAW, 'voice', f'{sid}_{k + 1:02d}.mp3') for k in range(len(lines))]
    amix, vtt, t = [], ['WEBVTT', ''], 0.6
    n = len(clips)
    for k, (who, text) in enumerate(lines):
        if who == 'SFX':
            continue
        start = t
        p = voice[k]
        dur = probe(p) if os.path.exists(p) else max(1.8, len(text) / 14)
        if os.path.exists(p):
            idx = n + len(amix)
            inputs += ['-i', p]
            amix.append(f'[{idx}:a]adelay={int(start * 1000)}|{int(start * 1000)}[a{len(amix)}]')
        name = '' if who == 'ERZ' else who.capitalize() + ': '
        vtt += [f'{ts(start)} --> {ts(start + dur + 0.4)}', name + text, '']
        t = start + dur + max(0.8, (sc['dauer'] - 4) / max(1, len(lines)) - dur)
    if amix:
        filters += amix
        filters.append(''.join(f'[a{i}]' for i in range(len(amix))) + f'amix=inputs={len(amix)}:normalize=0,apad[a]')
        amap = ['-map', '[a]']
    else:
        amap = []
    out = os.path.join(OUT, sid + '.mp4')
    cmd = ['ffmpeg', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[v]', *amap,
           '-t', str(sc['dauer']), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True, capture_output=True)
    open(os.path.join(OUT, sid + '.vtt'), 'w').write('\n'.join(vtt))
    print(sid, 'gebaut', out); return True

for sid in (sys.argv[1:] or plan['szenen'].keys()):
    build(sid)
