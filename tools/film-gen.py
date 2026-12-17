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

INDOOR = set()  # drinnen/draussen wird pro Shot erkannt (Inside / Outside im Prompt)
FAM_NAMES = ['MAMA', 'PAPA', 'JOEL', 'LEVIN', 'TIMON', 'MICHA']

def look(name, indoor):
    v = CAST[name]
    m = re.search(r', ([^,]*) \(outdoors: ([^)]*)\)', v)
    if not m:
        return v
    return v[:m.start()] + ', ' + (m.group(1) if indoor else m.group(2)) + v[m.end():]

def full_prompt(p, sid):
    low = p.lower()
    indoor = (low.startswith('inside') or ' inside ' in low[:60] or 'living room' in low or 'clock tower:' in low and 'inside' in low) and not low.startswith('outside')
    extras = any(w in low for w in ('villagers', 'frozen people', 'travellers', 'passengers', 'crowd', 'frost guardians', 'faceless hooded', 'carol singers', 'people in old-fashioned'))
    fam = 'family of six' in p
    p = re.sub(r'the family of six \([^)]*\)', 'the whole family of six', p)
    if fam and extras:
        used = 'The family of six is seen from behind in the foreground, faces not visible; the frozen strangers around them are clearly different people.'
        count = ''
    elif fam:
        out = not indoor
        row = ('a blond mother around 48 in a ' + ('camel coat' if out else 'cream sweater') +
               ', a dark-haired father around 52 with grey stubble in a ' + ('navy coat' if out else 'dark green sweater') +
               ', a dark-blond son around 21 in a ' + ('black parka' if out else 'grey hoodie') +
               ', a blond son around 19 in a ' + ('olive jacket and burgundy beanie' if out else 'burgundy sweater') +
               ', a blond son around 15 in a ' + ('blue puffer jacket' if out else 'blue sweater') +
               ', a small ash-blond boy around 12 in a ' + ('red jacket' if out else 'red sweater'))
        extra = [k for k in ('NORA', 'ANTON') if k in p]
        used = (f'Only {6 + len(extra)} people in the whole frame, side by side in one single row, left to right: {row}'
                + ''.join(f', and {look(k, indoor)}' for k in extra)
                + '. Nobody else in the room, empty background, no other people.')
        count = ''
    else:
        names = [k for k in CAST if k in p]
        used = ' '.join(f'{k} is {look(k, indoor)}.' for k in names)
        n = len(names)
        count = (f' Exactly {n} {"person" if n == 1 else "people"} in the shot, no extra people.' if n and not extras
                 else ' The named people are in the foreground; the strangers in the background look clearly different and never resemble them.' if n else '')
        if not n and ('family' in p.lower() or 'all six' in p.lower() or 'everyone' in p.lower()):
            count = ' The group is seen from behind or far away, faces not visible.'
    place = 'Indoors, inside a cosy wooden living room.' if indoor and 'living room' in low else ''
    full_prompt.neg = NEG.replace('extra people, seventh person, crowd, ', '') if extras else NEG.replace('seventh person, ', '') if fam and ('NORA' in p or 'ANTON' in p or 'little girl' in p) else NEG
    return (f'{place} {p}. {used}{count} {STYLE} Single continuous shot without cuts, natural realistic human motion, '
            'expressive emotional faces, real actors, 35mm film, realistic skin texture, cinematic lighting, '
            'ambient sound of the scene only, nobody speaks, no music.').strip()

# Rücksicht auf den Benutzer: rendert nur, wenn der Mac nicht benutzt wird.
# Sobald jemand Maus/Tastatur benutzt, wird die KI sofort angehalten (SIGSTOP) und läuft nach 2 Min. Ruhe weiter.
import signal, threading
ACTIVE_S, RESUME_S = 20, 120
def idle_seconds():
    try:
        out = subprocess.run(['ioreg', '-c', 'IOHIDSystem'], capture_output=True, text=True, timeout=5).stdout
        m = re.search(r'"HIDIdleTime" = (\d+)', out); return int(m.group(1)) / 1e9 if m else 9999
    except Exception: return 9999
def run_polite(cmd, cwd):
    if os.environ.get('ALWAYS') == '1': return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    pr = subprocess.Popen(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)
    paused = [False]
    def watch():
        while pr.poll() is None:
            idle = idle_seconds()
            try:
                if idle < ACTIVE_S and not paused[0]: os.killpg(pr.pid, signal.SIGSTOP); paused[0] = True; log('Pause – Mac wird benutzt')
                elif idle > RESUME_S and paused[0]: os.killpg(pr.pid, signal.SIGCONT); paused[0] = False; log('Weiter – Mac ist frei')
            except ProcessLookupError: return
            time.sleep(3)
    threading.Thread(target=watch, daemon=True).start()
    out, err = pr.communicate()
    return subprocess.CompletedProcess(cmd, pr.returncode, out, err)

def log(msg):
    line = time.strftime('%d.%m %H:%M:%S ') + msg
    print(line, flush=True)
    open(LOG, 'a').write(line + '\n')

BG = os.path.join(APP, 'media', 'bg')
BG_STYLE = ('Photorealistic live-action cinematography, real location, no people, nobody in the frame, warm golden candlelight, '
            'deep shadows, shallow depth of field, anamorphic 16:9, soft film grain, single continuous shot without cuts, ambient sound only.')

def make_loop(src, dst, x=1.5):
    # Nahtlose Schleife: Ende weich in den Anfang überblenden
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout or 0)
    if d < 3: return False
    f = (f'[0:v]split[a][b];[a]trim=0:{d:.3f},setpts=PTS-STARTPTS,fps=24[a1];[b]trim=0:{d:.3f},setpts=PTS-STARTPTS,fps=24[b1];'
         f'[a1][b1]xfade=transition=fade:duration={x}:offset={d - x:.3f},trim={x}:{d:.3f},setpts=PTS-STARTPTS,format=yuv420p[v]')
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-filter_complex', f, '-map', '[v]', '-an', '-c:v', 'libx264',
                        '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', dst + '.tmp.mp4'], capture_output=True, text=True)
    if r.returncode: log('Loop FEHLER ' + r.stderr[-300:]); return False
    os.replace(dst + '.tmp.mp4', dst); return True

def backgrounds():
    os.makedirs(os.path.join(BG, 'raw'), exist_ok=True)
    for k, p in plan.get('hintergruende', {}).items():
        out = os.path.join(BG, k + '.mp4'); raw = os.path.join(BG, 'raw', k + '.mp4')
        if os.path.exists(out): continue
        if not os.path.exists(raw):
            t0 = time.time(); tmp = raw + '.part.mp4'
            cmd = ['uv', 'run', 'ltx-2-mlx', 'generate', '-p', f'{p}. {BG_STYLE}', '--negative-prompt', NEG + ', people, person, face, hands',
                   '--model', MODEL, '--distilled', '--nag', '--width', str(W), '--height', str(H), '-f', str(FRAMES), '--frame-rate', '24', '-o', tmp, '-q']
            r = run_polite(cmd, LTX)
            if r.returncode or not os.path.exists(tmp): log(f'Hintergrund {k} FEHLER: {(r.stderr or r.stdout)[-300:]}'); continue
            os.replace(tmp, raw); log(f'Hintergrund {k} fertig in {time.time() - t0:.0f}s')
        make_loop(raw, out)

def main():
    os.makedirs(RAW, exist_ok=True)
    pre = sys.argv[1:]
    if not pre or 'bg' in pre:
        backgrounds()
        if pre == ['bg']: return
    todo = [(sid, s) for sid, sc in plan['szenen'].items() for s in sc['shots']
            if (not pre or any(s['id'].startswith(x) for x in pre))
            and not os.path.exists(os.path.join(RAW, s['id'] + '.mp4'))]
    log(f'{len(todo)} Clips offen ({W}x{H}, {FRAMES} Frames)')
    for i, (sid, s) in enumerate(todo, 1):
        out = os.path.join(RAW, s['id'] + '.mp4')
        tmp = out + '.part.mp4'
        t0 = time.time()
        cmd = ['uv', 'run', 'ltx-2-mlx', 'generate', '-p', full_prompt(s['prompt'], sid), '--negative-prompt', getattr(full_prompt, 'neg', NEG),
               '--model', MODEL, '--distilled', '--nag', '--width', str(W), '--height', str(H),
               '-f', str(FRAMES), '--frame-rate', '24', '-o', tmp, '-q']
        r = run_polite(cmd, LTX)
        if r.returncode == 0 and os.path.exists(tmp):
            os.replace(tmp, out)
            log(f'[{i}/{len(todo)}] {s["id"]} fertig in {time.time() - t0:.0f}s')
        else:
            log(f'[{i}/{len(todo)}] {s["id"]} FEHLER: {(r.stderr or r.stdout)[-400:]}')

if __name__ == '__main__':
    main()
