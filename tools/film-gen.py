#!/usr/bin/env python3
"""Erzeugt die Filmclips lokal mit LTX-2.3 (ltx-2-mlx) auf dem Mac.
Liest ~/weihnachten2026/FILM_SHOTS.json, rendert jeden noch fehlenden Shot nach media/film-raw/<id>.mp4.
Aufruf:  python3 film-gen.py [shot-id-praefix ...]   (z. B. c01 oder c01_03)
Stoppen: Ctrl+C – beim nächsten Start geht es beim nächsten fehlenden Clip weiter."""
import json, os, subprocess, sys, time

HOME = os.path.expanduser('~')
APP = os.path.join(HOME, 'weihnachten2026')
LTX = os.path.join(HOME, 'xmas-video', 'ltx-2-mlx')
RAW = os.path.join(APP, 'media', 'film-raw')
LOG = os.path.join(HOME, 'xmas-video', 'gen.log')
MODEL = os.path.expanduser('~/.cache/huggingface/hub/models--dgrauet--ltx-2.3-mlx-q4/snapshots/f306259444116d71927188af2fbbf7fdc1a8089a')
W, H = int(os.environ.get('W', 960)), int(os.environ.get('H', 544))
FRAMES = int(os.environ.get('FRAMES', 153))  # 8k+1, ca. 6,4 s bei 24 fps

plan = json.load(open(os.path.join(APP, 'FILM_SHOTS.json')))
STYLE = plan['style']
CAST = plan['cast']
NEG = ('cartoon, anime, illustration, CGI look, plastic skin, deformed hands, extra fingers, distorted face, '
       'text, watermark, logo, subtitles, blurry, low quality, frozen frame, static image, slideshow')

def full_prompt(p):
    used = [f'{k} is {v}' for k, v in CAST.items() if k in p]
    return (f'{p}. ' + ' '.join(used) + ' ' + STYLE +
            ' Natural realistic human motion, expressive emotional faces, real actors, 35mm film, '
            'realistic skin texture, cinematic lighting, ambient sound of the scene, no music.')

def log(msg):
    line = time.strftime('%d.%m %H:%M:%S ') + msg
    print(line, flush=True)
    open(LOG, 'a').write(line + '\n')

def main():
    os.makedirs(RAW, exist_ok=True)
    pre = sys.argv[1:]
    todo = [(sid, s) for sid, sc in plan['szenen'].items() for s in sc['shots']
            if (not pre or any(s['id'].startswith(x) for x in pre))
            and not os.path.exists(os.path.join(RAW, s['id'] + '.mp4'))]
    log(f'{len(todo)} Clips offen ({W}x{H}, {FRAMES} Frames)')
    for i, (sid, s) in enumerate(todo, 1):
        out = os.path.join(RAW, s['id'] + '.mp4')
        tmp = out + '.part.mp4'
        t0 = time.time()
        cmd = ['uv', 'run', 'ltx-2-mlx', 'generate', '-p', full_prompt(s['prompt']), '--negative-prompt', NEG,
               '--model', MODEL, '--distilled', '--nag', '--width', str(W), '--height', str(H),
               '-f', str(FRAMES), '--frame-rate', '24', '-o', tmp, '-q']
        r = subprocess.run(cmd, cwd=LTX, capture_output=True, text=True)
        if r.returncode == 0 and os.path.exists(tmp):
            os.replace(tmp, out)
            log(f'[{i}/{len(todo)}] {s["id"]} fertig in {time.time() - t0:.0f}s')
        else:
            log(f'[{i}/{len(todo)}] {s["id"]} FEHLER: {(r.stderr or r.stdout)[-400:]}')

if __name__ == '__main__':
    main()
