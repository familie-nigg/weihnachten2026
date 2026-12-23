"""Filmstimmen lokal, Schritt 2: laute Referenzen, beste Kandidaten wählen, alle Sätze sprechen, mit Whisper prüfen und schlechte wiederholen.
Ergebnis: media/film-raw/voice/<szene>_<nr>.mp3 (nr ab 01 wie in FILM_SHOTS.json)"""
import os, sys, json, re, glob, difflib, subprocess, importlib.util, gc, numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = os.path.expanduser('~/xmas-video/tts'); O = T + '/refs'; W = T + '/lines'; V = R + '/media/film-raw/voice'; os.makedirs(W, exist_ok=True); os.makedirs(V, exist_ok=True)
src = open(R + '/tools/tts-design.py').read(); ns = {}; exec(src[src.index('V = {'):src.index('m = load_model')], ns); DES = ns['V']
LOUD = {'JOEL': 'Achtung! Passt auf! Alle zu mir, sofort! Haltet euch fest, ich komme!', 'LEVIN': 'Da drüben! Schnell, haltet euch fest! Jetzt oder nie, los, los, los!', 'TIMON': 'Hilfe! Ich rutsche ab! Helft mir, schnell! Oh nein, bitte nicht!', 'MICHA': 'Hier! Hier bin ich! Papi, schau, ich habe es geschafft! Juhu!', 'MAMA': 'Micha! Vorsicht! Komm sofort zu mir! Nein! Pass auf, mein Schatz!', 'PAPA': 'Weg da! Schnell, lauft! Alle weg vom Rand, sofort, los!', 'ANTON': 'Nora! Mein Kind! Du lebst! Ich habe dich so sehr vermisst!', 'NORA': 'Nein, bitte nicht! Es geht aus! Hilfe, schnell, bitte!'}
# laut gesprochene Sätze (Index in der Dialogliste)
L = {'c01': [], 'd1a': [0, 1, 4], 'd1b': [1, 3], 'c02': [6, 7, 9, 13], 'd2a': [0, 1], 'd2b': [1, 2], 'c03': [2, 3, 5], 'd3a': [2], 'c04': [5, 6, 7, 8, 10], 'd4b': [3], 'c05': [6, 12], 'd5a': [1], 'd5b': [3], 'e11a': [4, 5, 6, 7], 'e11b': [0, 6]}
SAY = {('c02', 5): 'Die hält. Kein Problem!', ('c04', 11): 'So ein Bad … macht man eigentlich … erst an Neujahr.', ('d4a', 1): 'Määh! Ich fühle mich schon viel besser.'}
stage = sys.argv[1] if len(sys.argv) > 1 else 'all'
def wav(p):
    a, sr = sf.read(p); a = a if a.ndim == 1 else a.mean(1); return mx.array(a.astype(np.float32))
import mlx_whisper
WM = 'mlx-community/whisper-large-v3-turbo-q4'
norm = lambda s: re.sub(r'[^a-zäöüß0-9 ]', '', s.lower().replace('ß', 'ss')).split()
def pcm(p): return np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', p, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).copy()
def heard(p): return mlx_whisper.transcribe(pcm(p), path_or_hf_repo=WM, language='de', condition_on_previous_text=False)['text'].strip()
def score(p, txt): h = heard(p); return difflib.SequenceMatcher(None, ''.join(norm(txt)), ''.join(norm(h))).ratio(), h
if not os.path.exists(O + '/LOUD_NORA_2.wav'):
    m = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit')
    for who, txt in LOUD.items():
        for k in range(3):
            p = f'{O}/LOUD_{who}_{k}.wav'
            if os.path.exists(p): continue
            mx.random.seed(50 * k + 3); r = list(m.generate_voice_design(text=txt, language='German', instruct=DES[who][0].replace('calm', '') + ' Shouting urgently through a storm, full of adrenaline and real emotion.')); sf.write(p, np.concatenate([np.array(x.audio) for x in r]), 24000); print('laut', who, k, flush=True)
    del m; gc.collect(); mx.clear_cache()
m = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit')
emb = lambda p: (lambda v: v / np.linalg.norm(v))(np.array(m.extract_speaker_embedding(wav(p)).astype(mx.float32)).ravel())
pick = {}
if os.path.exists(O + '/pick.json'): pick = json.load(open(O + '/pick.json'))
else:
    for who, (_, txt) in DES.items():
        c = []
        for p in sorted(glob.glob(f'{O}/{who}_?.wav')): s, h = score(p, txt); d = sf.info(p).duration; c.append((s - .02 * max(0, d - 12), p)); print(who, os.path.basename(p), round(s, 2), round(d, 1), h[:70], flush=True)
        c.sort(reverse=True); pick[who] = [c[0][1], txt]
        if who in LOUD:
            e = emb(c[0][1]); l = []
            for p in sorted(glob.glob(f'{O}/LOUD_{who}_?.wav')): s, h = score(p, LOUD[who]); q = float(emb(p) @ e); l.append((q + .3 * s, p)); print('  laut', os.path.basename(p), 'ähnlich', round(q, 2), 'verständlich', round(s, 2), flush=True)
            l.sort(reverse=True); pick[who + '!'] = [l[0][1], LOUD[who]]
    json.dump(pick, open(O + '/pick.json', 'w'), ensure_ascii=False, indent=1)
plan = json.load(open(R + '/FILM_SHOTS.json'))['szenen']; rep = {}
if os.path.exists(W + '/bericht.json'): rep = json.load(open(W + '/bericht.json'))
refs = {k: (wav(p), t) for k, (p, t) in pick.items()}
for sid, sc in plan.items():
    if len(sys.argv) > 1 and sid not in sys.argv[1:]: continue
    for i, (who, txt) in enumerate(sc['audio']):
        n = f'{sid}_{i + 1:02d}'
        if who == 'SFX' or (n in rep and os.path.exists(f'{V}/{n}.mp3') and len(sys.argv) == 1): continue
        say = SAY.get((sid, i), txt); key = who + '!' if i in L.get(sid, []) and who + '!' in refs else who; best = None
        for k in range(4):
            mx.random.seed(1000 * k + i + 11); a = np.concatenate([np.array(x.audio) for x in m.generate(text=say, ref_audio=refs[key][0], ref_text=refs[key][1], lang_code='german', temperature=.75 + .05 * k)]).astype(np.float32); p = f'{W}/{n}_{k}.wav'
            z = np.where(np.abs(a) > .02)[0]; a = a[max(0, z[0] - 1200):z[-1] + 3600] if len(z) else a; sf.write(p, a, 24000); d = len(a) / 24000; s, h = score(p, say); exp = len(say) / 14 + .4; pen = max(0, d / exp - 2) * .3 + max(0, .45 - d / exp); q = s - pen
            if best is None or q > best[0]: best = (q, p, round(d, 2), h)
            if q > .9: break
        subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', best[1], '-af', 'highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=9', '-ar', '48000', '-b:a', '192k', f'{V}/{n}.mp3'], check=True)
        rep[n] = [who, round(best[0], 2), best[2], txt, best[3]]; json.dump(rep, open(W + '/bericht.json', 'w'), ensure_ascii=False, indent=0); print(n, key, round(best[0], 2), best[2], 's |', best[3], flush=True)
a = np.concatenate([np.array(x.audio) for x in m.generate(text='Und jetzt entscheidet ihr! Nehmt eure Handys und stimmt ab.', ref_audio=refs['ERZ'][0], ref_text=refs['ERZ'][1], lang_code='german')]).astype(np.float32); sf.write(W + '/film_vote.wav', a, 24000); subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', W + '/film_vote.wav', '-af', 'loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '44100', '-b:a', '80k', R + '/public/media/voice/mod/film_vote.mp3']); print('film_vote:', heard(W + '/film_vote.wav'))
print('STIMMEN FERTIG', len(rep))
