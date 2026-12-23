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

def has_audio(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', p], capture_output=True, text=True)
    return bool(r.stdout.strip())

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
    # Umgebungston der Clips (Wind, Schritte, Knistern) leise darunter
    amb = []
    for i, c in enumerate(clips):
        if has_audio(c):
            filters.append(f'[{i}:a]atrim=0:{per:.3f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:{per:.3f},afade=in:d=0.2,afade=out:st={max(0, per - 0.3):.3f}:d=0.3[m{i}]')
        else:
            filters.append(f'anullsrc=r=48000:cl=stereo,atrim=0:{per:.3f}[m{i}]')
        amb.append(f'[m{i}]')
    filters.append(''.join(amb) + f'concat=n={len(clips)}:v=0:a=1,volume={0.35 if any(os.path.exists(v) for v in [os.path.join(RAW, "voice", f"{sid}_{k + 1:02d}.mp3") for k in range(len(sc["audio"]))]) else 0.9}[amb]')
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
    # optionale Filmmusik: media/film-raw/music/<szene>.mp3 oder music/theme.mp3
    mus = next((m for m in [os.path.join(RAW, 'music', sid + '.mp3'), os.path.join(RAW, 'music', 'theme.mp3')] if os.path.exists(m)), None)
    if mus:
        idx = n + len(amix)
        inputs += ['-stream_loop', '-1', '-i', mus]
        filters.append(f'[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume={0.22 if amix else 0.6},afade=in:d=2,afade=out:st={max(0, sc["dauer"] - 3)}:d=3[mus]')
    filters += amix
    parts = ['[amb]'] + (['[mus]'] if mus else []) + [f'[a{i}]' for i in range(len(amix))]
    filters.append(''.join(parts) + f'amix=inputs={len(parts)}:normalize=0:duration=longest,apad[a]')
    amap = ['-map', '[a]']
    out = os.path.join(OUT, sid + '.mp4')
    cmd = ['ffmpeg', '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[v]', *amap,
           '-t', str(sc['dauer']), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True, capture_output=True)
    open(os.path.join(OUT, sid + '.vtt'), 'w').write('\n'.join(vtt))
    print(sid, 'gebaut', out); return True

for sid in (sys.argv[1:] or plan['szenen'].keys()):
    build(sid)
