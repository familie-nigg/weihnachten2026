#!/usr/bin/env python3
"""Erzeugt die Filmclips lokal mit LTX-2.3 (ltx-2-mlx) auf dem Mac.
Liest ~/weihnachten2026/FILM_SHOTS.json, rendert jeden noch fehlenden Shot nach media/film-raw/<id>.mp4.
Aufruf:  python3 film-gen.py [shot-id-praefix ...]   (z. B. c01 oder c01_03)
Stoppen: Ctrl+C – beim nächsten Start geht es beim nächsten fehlenden Clip weiter."""
import json, os, re, subprocess, sys, time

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
       'text, watermark, logo, subtitles, blurry, low quality, frozen frame, static image, slideshow, scene cut, '
       'duplicate person, twins, extra people, seventh person, crowd, glasses, father looks young')

INDOOR = {'c01', 'd1a', 'd1b', 'c02', 'd2a', 'd2b', 'c08', 'd8a', 'd8b', 'c09', 'd9b', 'c10'}
FAM_NAMES = ['MAMA', 'PAPA', 'JOEL', 'LEVIN', 'TIMON', 'MICHA']

def look(name, indoor):
    v = CAST[name]
    m = re.search(r', ([^,]*) \(outdoors: ([^)]*)\)', v)
    if not m:
        return v
    return v[:m.start()] + ', ' + (m.group(1) if indoor else m.group(2)) + v[m.end():]

def full_prompt(p, sid):
    indoor = sid in INDOOR and not p.lower().startswith(('outside', 'wide establishing'))
    fam = 'family of six' in p
    p = re.sub(r'the family of six \([^)]*\)', 'the whole family of six', p)
    if fam:
        out = not indoor
        row = ('a blond mother around 48 in a ' + ('camel coat' if out else 'cream sweater') +
               ', a dark-haired father around 52 with grey stubble in a ' + ('navy coat' if out else 'dark green sweater') +
               ', a dark-blond son around 21 in a ' + ('black parka' if out else 'grey hoodie') +
               ', a blond son around 19 in a ' + ('olive jacket and burgundy beanie' if out else 'burgundy sweater') +
               ', a blond son around 15 in a ' + ('blue puffer jacket' if out else 'blue sweater') +
               ', a small ash-blond boy around 12 in a ' + ('red jacket' if out else 'red sweater'))
        extra = [k for k in ('ELIAS', 'UHRMACHER') if k in p]
        used = (f'Only {6 + len(extra)} people in the whole frame, side by side in one single row, left to right: {row}'
                + ''.join(f', and {look(k, indoor)}' for k in extra)
                + '. Nobody else in the room, empty background, no other people.')
        count = ''
    else:
        names = [k for k in CAST if k in p]
        used = ' '.join(f'{k} is {look(k, indoor)}.' for k in names)
        n = len(names)
        count = f' Exactly {n} {"person" if n == 1 else "people"} in the shot, no extra people.' if n else ''
        if not n and ('family' in p.lower() or 'all six' in p.lower() or 'everyone' in p.lower()):
            count = ' The group is seen from behind or far away, faces not visible.'
    place = 'Indoors, inside a cosy wooden living room.' if indoor else ''
    return (f'{place} {p}. {used}{count} {STYLE} Single continuous shot without cuts, natural realistic human motion, '
            'expressive emotional faces, real actors, 35mm film, realistic skin texture, cinematic lighting, '
            'ambient sound of the scene only, nobody speaks, no music.').strip()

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
        cmd = ['uv', 'run', 'ltx-2-mlx', 'generate', '-p', full_prompt(s['prompt'], sid), '--negative-prompt', NEG,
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
