"""Hört alle Rohclips ab: Lautheit + erkannte Sprache (Kauderwelsch der Video-KI). Ergebnis: tools/clip-audio.json"""
import glob, os, json, subprocess, numpy as np
from faster_whisper import WhisperModel
from faster_whisper.vad import get_speech_timestamps, VadOptions
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = {}
m = WhisperModel('mobiuslabsgmbh/faster-whisper-large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=4, local_files_only=True)
for f in sorted(glob.glob(R + '/media/film-raw/*_*.mp4')):
    i = os.path.basename(f)[:-4]; b = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout; a = np.frombuffer(b, np.float32).copy()
    if not len(a): out[i] = {'db': -99, 'sp': 0}; continue
    db = 20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9); g = a * min(30, .1 / (np.sqrt((a ** 2).mean()) + 1e-6)); sp = sum(t['end'] - t['start'] for t in get_speech_timestamps(g, VadOptions(threshold=.5))) / 16000
    r = {'db': round(float(db), 1), 'sp': round(sp, 1), 'len': round(len(a) / 16000, 2)}
    if sp > .4: s, _ = m.transcribe(g, beam_size=1, vad_filter=True); r['txt'] = ' '.join(x.text for x in s)[:80]
    out[i] = r; print(i, r, flush=True)
json.dump(out, open(R + '/tools/clip-audio.json', 'w'), ensure_ascii=False, indent=0); print('FERTIG')
