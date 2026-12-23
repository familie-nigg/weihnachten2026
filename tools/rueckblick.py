"""Macht aus Fotos und Videos (media/review) den Jahresrückblick media/film/rueckblick.mp4.
Aufruf auf dem Mac: uv run --with opencv-python-headless --with pillow --with numpy python tools/rueckblick.py
Sortiert nach Aufnahmedatum, bewegt Fotos sanft, nimmt aus Videos den besten Ausschnitt samt Ton, blendet weich über, Monats-Titel, Musik."""
import os, sys, json, re, glob, subprocess, tempfile, datetime, random, shutil, numpy as np, cv2
from PIL import Image, ImageOps, ImageCms, ImageDraw, ImageFont, ImageFilter
import io
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.environ.get('SRC', R + '/media/review'); OUT = os.environ.get('OUT', R + '/media/film/rueckblick.mp4')
W, H, FPS = 1920, 1080, 24; XF = 20; PHOTO = 3.7; VIDEO = 5.5; MAX = int(os.environ.get('MAX', 80)); TITLE = 5.0; END = 7.0
MUSIC = [R + '/public/media/music/' + m for m in ('christian/o-holy-night.mp3', 'classics/joy-to-the-world.mp3', 'celebration/christmas-overture.mp3')]
MON = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(); TMP = tempfile.mkdtemp(prefix='rueckblick_')
IMG, VID = ('.jpg', '.jpeg', '.png', '.heic', '.heif', '.webp', '.tif', '.tiff'), ('.mov', '.mp4', '.m4v', '.avi', '.mkv')
run = lambda *a: subprocess.run(a, capture_output=True, text=True)

def font(size):
    p = TMP + '/cinzel.ttf'
    if not os.path.exists(p):
        try: from fontTools.ttLib import TTFont; f = TTFont(R + '/public/fonts/Cinzel.woff2'); f.flavor = None; f.save(p)
        except Exception: shutil.copy(R + '/public/fonts/Montserrat.ttf', p)
    return ImageFont.truetype(p, size)

def photo_date(p):
    try:
        e = Image.open(p).getexif(); d = e.get_ifd(0x8769).get(0x9003) or e.get(0x0132)
        if d: return datetime.datetime.strptime(str(d)[:19], '%Y:%m:%d %H:%M:%S')
    except Exception: pass
    m = re.search(r'(20\d\d)[-_]?([01]\d)[-_]?([0-3]\d)', os.path.basename(p))
    if m:
        try: return datetime.datetime(*map(int, m.groups()))
        except ValueError: pass
    return None

def probe(p):
    j = json.loads(run('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', p).stdout or '{}'); v = next((s for s in j.get('streams', []) if s['codec_type'] == 'video'), None)
    if not v: return None
    t = (j['format'].get('tags') or {}); d = t.get('com.apple.quicktime.creationdate') or t.get('creation_time') or ''
    try: when = datetime.datetime.strptime(d[:19], '%Y-%m-%dT%H:%M:%S')
    except ValueError: when = None
    return dict(dur=float(j['format'].get('duration', 0)), audio=any(s['codec_type'] == 'audio' for s in j['streams']), hdr=v.get('color_transfer') in ('arib-std-b67', 'smpte2084'), when=when)

def scan():
    files = [f for f in glob.glob(SRC + '/**/*', recursive=True) if os.path.isfile(f) and not os.path.basename(f).startswith('.')]; items = []; stems = {os.path.splitext(f)[0] for f in files if f.lower().endswith(IMG)}
    for f in files:
        low = f.lower(); mt = datetime.datetime.fromtimestamp(os.path.getmtime(f))
        if low.endswith(IMG):
            p = f
            if low.endswith(('.heic', '.heif')):
                p = f'{TMP}/{len(items)}.jpg'; run('sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '92', f, '--out', p)
                if not os.path.exists(p): print('übersprungen (HEIC):', os.path.basename(f)); continue
            try: im = Image.open(p); im.verify()
            except Exception: print('übersprungen (kaputt):', os.path.basename(f)); continue
            d = photo_date(p); items.append(dict(k='p', f=p, n=os.path.basename(f), d=d or mt, known=bool(d)))
        elif low.endswith(VID):
            q = probe(f)
            if not q or q['dur'] < 1 or (os.path.splitext(f)[0] in stems and q['dur'] < 4): continue  # Live-Foto
            items.append(dict(k='v', f=f, n=os.path.basename(f), d=q['when'] or mt, known=bool(q['when']), **{a: q[a] for a in ('dur', 'audio', 'hdr')}))
    return sorted(items, key=lambda x: x['d'])

def load(p):
    im = Image.open(p); icc = im.info.get('icc_profile'); im = ImageOps.exif_transpose(im)
    if im.mode in ('RGBA', 'LA', 'P'): im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (12, 10, 9, 255)); bg.alpha_composite(im); im = bg
    im = im.convert('RGB')
    if icc:
        try: im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'))
        except Exception: pass
    im.thumbnail((3400, 3400), Image.LANCZOS); return np.asarray(im)

sharp = lambda a: cv2.Laplacian(cv2.cvtColor(cv2.resize(a, (640, int(640 * a.shape[0] / a.shape[1])), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY), cv2.CV_64F).var()

def choose(items):
    out = []
    for it in items:  # Serienbilder: nur das schärfste behalten
        if it['k'] == 'p': it['s'] = sharp(load(it['f']))
        last = out[-1] if out else None
        if last and it['k'] == last['k'] == 'p' and it['known'] and last['known'] and (it['d'] - last['d']).total_seconds() < 12:
            if it['s'] > last['s']: out[-1] = it
            continue
        out.append(it)
    if len(out) > MAX: out = [out[int(i * len(out) / MAX)] for i in range(MAX)]  # gleichmässig übers Jahr
    return out

def cover(a, w, h, bias=.42):
    s = max(w / a.shape[1], h / a.shape[0]); b = cv2.resize(a, (max(w, round(a.shape[1] * s)), max(h, round(a.shape[0] * s))), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    x = (b.shape[1] - w) // 2; y = int((b.shape[0] - h) * bias); return b[y:y + h, x:x + w]

def frame_fit(a, w, h):
    """Hochformat: unscharfer Hintergrund, Bild gross in der Mitte mit Schatten."""
    small = cover(a, w // 8, h // 8, .5); bg = cv2.resize(cv2.GaussianBlur(small, (0, 0), 9), (w, h), interpolation=cv2.INTER_CUBIC); bg = cv2.convertScaleAbs(bg, alpha=.42)
    s = min(h * .9 / a.shape[0], w * .9 / a.shape[1]); fw, fh = round(a.shape[1] * s), round(a.shape[0] * s); f = cv2.resize(a, (fw, fh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); x, y = (w - fw) // 2, (h - fh) // 2
    m = np.zeros((h // 4, w // 4), np.uint8); cv2.rectangle(m, (x // 4, y // 4 + 5), ((x + fw) // 4, (y + fh) // 4 + 5), 170, -1); m = cv2.resize(cv2.GaussianBlur(m, (0, 0), 10), (w, h)); inv = cv2.merge([255 - m] * 3); bg = cv2.multiply(bg, inv, scale=1 / 255)
    bg[y:y + fh, x:x + fw] = f; cv2.rectangle(bg, (x, y), (x + fw - 1, y + fh - 1), (232, 214, 176), 2); return bg

def text_img(lines, y0, shade=False, x=None):
    """[(Text, Grösse, Farbe, Sperrung)] → RGB + Alpha"""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); y = y0
    for t, size, col, sp in lines:
        f = font(size); tw = sum(d.textlength(c, font=f) + sp for c in t) - sp; cx = (W - tw) / 2 if x is None else x
        for c in t: d.text((cx, y), c, font=f, fill=col); cx += d.textlength(c, font=f) + sp
        y += size * 1.55
    if shade: sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sh.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, int(v * 2.2)))); sh.alpha_composite(im); im = sh
    a = np.asarray(im); return a[..., :3], a[..., 3]

def blend(fr, txt, k):
    if k <= 0: return fr
    rgb, al = txt; ys, xs = np.where(al > 0)
    if not len(ys): return fr
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; a = cv2.merge([cv2.convertScaleAbs(al[y0:y1, x0:x1], alpha=k)] * 3); reg = fr[y0:y1, x0:x1]
    fr[y0:y1, x0:x1] = cv2.add(cv2.multiply(reg, 255 - a, scale=1 / 255), cv2.multiply(rgb[y0:y1, x0:x1].copy(), a, scale=1 / 255)); return fr

class Photo:
    def __init__(s, it, i):
        a = load(it['f']); ar = a.shape[1] / a.shape[0]; s.n = round(PHOTO * FPS) + XF; w, h = int(W * 1.16), int(H * 1.16); s.c = cover(a, w, h) if ar >= 1.3 else frame_fit(a, w, h)
        r = random.Random(i); z = (1.0, 1.1) if i % 2 == 0 else (1.1, 1.0); s.z = z; s.p = [(r.uniform(-.5, .5), r.uniform(-.4, .3)) for _ in 'ab']
        if ar < 1.3: s.z = (1.02, 1.08) if i % 2 == 0 else (1.08, 1.02); s.p = [(0, 0), (0, 0)]
    def get(s, j):
        t = j / max(1, s.n - 1); t = t * t * (3 - 2 * t) * .35 + t * .65; z = s.z[0] + (s.z[1] - s.z[0]) * t; ch, cw = s.c.shape[:2]; k = W / cw * z; mx, my = (cw * k - W) / 2, (ch * k - H) / 2
        px = (s.p[0][0] + (s.p[1][0] - s.p[0][0]) * t) * mx; py = (s.p[0][1] + (s.p[1][1] - s.p[0][1]) * t) * my
        return cv2.warpAffine(s.c, np.float32([[k, 0, -mx + px], [0, k, -my + py]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

class Video:
    def __init__(s, it, i):
        s.f = it['f']
        if it['hdr'] and shutil.which('avconvert'):
            q = f'{TMP}/{i}.mov'; run('avconvert', '--preset', 'Preset1920x1080', '--source', it['f'], '--output', q, '--replace'); s.f = q if os.path.exists(q) else s.f
        L = min(VIDEO, it['dur']); s.start = max(0, (it['dur'] - L) * .4); s.n = int(min(L, it['dur'] - s.start) * FPS) - 1; s.len = s.n / FPS; s.audio = it['audio']; s.last = None
        pr = json.loads(run('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation:stream_tags=rotate', '-of', 'json', s.f).stdout)['streams'][0]
        rot = abs(int(float(next((x['rotation'] for x in pr.get('side_data_list', []) if 'rotation' in x), (pr.get('tags') or {}).get('rotate', 0))))); w, h = pr['width'], pr['height']; w, h = (h, w) if rot % 180 == 90 else (w, h)
        s.fit = w / h < 1.3; k = min(1, 1080 / h) if s.fit else min(1, 1920 / w); s.w, s.h = int(w * k) // 2 * 2, int(h * k) // 2 * 2
        s.p = subprocess.Popen(['ffmpeg', '-nostdin', '-loglevel', 'error', '-ss', f'{s.start:.2f}', '-i', s.f, '-an', '-vf', f'fps={FPS},scale={s.w}:{s.h}:flags=bicubic', '-frames:v', str(s.n), '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    def get(s, j):
        b = s.p.stdout.read(s.w * s.h * 3)
        if len(b) == s.w * s.h * 3: a = np.frombuffer(b, np.uint8).reshape(s.h, s.w, 3); s.last = frame_fit(a, W, H) if s.fit else cover(a, W, H, .5)
        return s.last.copy() if s.last is not None else np.zeros((H, W, 3), np.uint8)

class Card:
    def __init__(s, lines, sec, y): s.n = round(sec * FPS) + XF; s.t = text_img(lines, y); yy, xx = np.mgrid[0:H // 8, 0:W // 8]; g = np.clip(1 - np.hypot((xx - W / 16) / (W / 11), (yy - H / 16) / (H / 9)), 0, 1)[..., None] * np.array([34, 24, 14]) + np.array([5, 8, 7]); s.bg = cv2.resize(g.astype(np.float32), (W, H)).astype(np.uint8); r = np.random.default_rng(4); s.sp = [(r.uniform(0, W), r.uniform(0, H), r.uniform(.3, 1), r.uniform(1, 2.6)) for _ in range(90)]
    def get(s, j):
        f = s.bg.copy(); lay = np.zeros_like(f)
        for x, y, v, rad in s.sp: cv2.circle(lay, (int((x + 6 * v * np.sin(j / 40 + x)) * 8), int(((y - j * v * .9) % H) * 8)), int(rad * 8), (int(212 * v), int(175 * v), int(112 * v)), -1, cv2.LINE_AA, 3)
        return blend(cv2.add(f, cv2.convertScaleAbs(lay, alpha=.7)), s.t, min(1, max(0, (j - 14) / 26)))

def main():
    items = scan(); print(len(items), 'Dateien gefunden'); items = choose(items); print(len(items), 'ausgewählt')
    if not items: sys.exit('Keine Fotos oder Videos in ' + SRC)
    gold, soft = (240, 215, 160, 255), (225, 215, 195, 235); same = {x['d'].year for x in items if x['known']}
    clips = [('c', None)] + [(it['k'], it) for it in items] + [('e', None)]; make = lambda k, it, i: Card([('FAMILIE NIGG', 38, soft, 14), ('2026', 230, gold, 18), ('Ein Jahr voller Erinnerungen', 60, soft, 5)], TITLE, 290) if k == 'c' else Card([('Danke für dieses Jahr.', 84, gold, 5), ('Danke, dass wir einander haben.', 56, soft, 4)], END, 400) if k == 'e' else (Photo if k == 'p' else Video)(it, i)
    silent = TMP + '/v.mp4'; mac = sys.platform == 'darwin'; enc = ['-c:v', 'h264_videotoolbox', '-b:v', '7M', '-maxrate', '10M'] if mac else ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-maxrate', '10M', '-bufsize', '16M']
    out = subprocess.Popen(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', *enc, '-g', '48', '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', silent], stdin=subprocess.PIPE)
    pos = 0; snd = []; prev = None; month = None; total = 0
    for i, (k, it) in enumerate(clips):
        try: cur = make(k, it, i)
        except Exception as e: print('übersprungen:', it and it['n'], e); continue
        if cur.n < XF * 2 + 4: continue
        lab = None
        if it and it['known'] and (it['d'].year, it['d'].month) != month: month = (it['d'].year, it['d'].month); lab = text_img([(MON[month[1] - 1] + ('' if len(same) == 1 else f' {month[0]}'), 74, gold, 5)], H - 175, True, 110)
        if k == 'v' and cur.audio: snd.append((cur.f, cur.start, cur.len, pos))
        body = cur.n - XF
        for j in range(body):
            f = cur.get(j)
            if lab: f = blend(f, lab, min(1, max(0, (j - 12) / 14), ) * min(1, max(0, (84 - j) / 18)))
            if prev is not None and j < XF: a = (j + 1) / (XF + 1); a = a * a * (3 - 2 * a); f = cv2.addWeighted(f, a, prev.get(prev.n - XF + j), 1 - a, 0)
            elif prev is None and j < 18: f = cv2.convertScaleAbs(f, alpha=j / 18)
            if k == 'e' and j > body - 40: f = cv2.convertScaleAbs(f, alpha=max(0, (body - 1 - j) / 40))
            out.stdin.write(f.tobytes()); total += 1
        if prev is not None and hasattr(prev, 'p') and not isinstance(prev.p, list): prev.p.stdout.close(); prev.p.wait()
        prev = cur; pos += body
        if i % 10 == 0: print(f'{i}/{len(clips)}', flush=True)
    out.stdin.close(); out.wait(); D = total / FPS; print('Bild fertig', round(D), 's')
    # Ton: Musikstücke aneinander, Originalton der Videos darüber (Musik wird dabei leiser)
    args = []; fc = []; ms = [m for m in MUSIC if os.path.exists(m)]
    for m in ms: args += ['-i', m]
    for n in range(len(ms)): fc.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-18:TP=-2,aresample=48000[m{n}]')
    last = 'm0'
    for n in range(1, len(ms)): fc.append(f'[{last}][m{n}]acrossfade=d=4[x{n}]'); last = f'x{n}'
    fc.append(f'[{last}]aloop=loop=-1:size=2e9,atrim=0:{D:.2f},afade=t=out:st={D - 5:.2f}:d=5[mus]'); mix = 'mus'
    if snd:
        for n, (f, st, ln, p) in enumerate(snd):
            args += ['-ss', f'{st:.2f}', '-t', f'{ln:.2f}', '-i', f]; o = int(p / FPS * 1000); fc.append(f'[{len(ms) + n}:a]aresample=48000,aformat=channel_layouts=stereo,dynaudnorm=p=0.5:m=6,volume=0.8,afade=t=in:d=0.6,afade=t=out:st={max(0, ln - .8):.2f}:d=0.8,adelay={o}|{o}[s{n}]')
        fc.append(f'anullsrc=r=48000:cl=stereo,atrim=0:{D:.2f}[sil]'); fc.append('[sil]' + ''.join(f'[s{n}]' for n in range(len(snd))) + f'amix=inputs={len(snd) + 1}:normalize=0:duration=first,asplit[o1][o2]'); fc.append('[mus][o1]sidechaincompress=threshold=0.03:ratio=5:attack=200:release=900[md]'); fc.append('[md][o2]amix=inputs=2:normalize=0:duration=longest[mm]'); mix = 'mm'
    fc.append(f'[{mix}]alimiter=limit=0.89:level=0[a]'); os.makedirs(os.path.dirname(OUT), exist_ok=True)
    r = run('ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', silent, *args, '-filter_complex', ';'.join(re.sub(r'\[(\d+):a\]', lambda m: f'[{int(m[1]) + 1}:a]', x) for x in fc), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', f'{D:.2f}', '-movflags', '+faststart', OUT)
    if r.returncode: sys.exit(r.stderr[-800:])
    shutil.rmtree(TMP, ignore_errors=True); print('RÜCKBLICK FERTIG', round(D), 's', round(os.path.getsize(OUT) / 1e6), 'MB')
main()
