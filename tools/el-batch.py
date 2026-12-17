#!/usr/bin/env python3
"""Restliche Stimmen mit ElevenLabs: Moderator-Ansagen, 11 Millionär-Fragen, Filmsätze mit Emotionen.
Überspringt fertige Dateien, hält bei leerem Guthaben an. Log: ~/xmas-video/el.log"""
import json, os, sys, time, urllib.request, urllib.error, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = os.environ['ELEVENLABS_API_KEY']
LOG = os.path.expanduser('~/xmas-video/el.log')
def log(m):
    line = time.strftime('%d.%m %H:%M:%S ') + m; print(line, flush=True); open(LOG, 'a').write(line + '\n')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
VOICES = {'ERZ': 'JBFqnCBsd6RMkjVDRZzb', 'JOEL': 'nPczCjzI2devNBz1zQrb', 'PAPA': 'iP95p4xoKVk53GoZ742B', 'LEVIN': 'TX3LPaxmHKxFdv7VOQHJ', 'TIMON': 'IKne3meq5aSn9XLyUdCD',
          'MICHA': 'cgSgspJ2msm6clMCkdW9', 'MAMA': 'hpp4J3VqNfWAUOO0d1Us', 'ELIAS': 'bIHbv24MWmeRgasZH58o', 'UHRMACHER': 'pqHfZKP75CvOlQylNhV4', 'MOD': 'onwK4e9ZLuTAKqWW03F9', 'ANTON': 'pqHfZKP75CvOlQylNhV4', 'NORA': 'FGY2WhTYpPnrIDTdsKH5'}
BYNAME = {'George': 'ERZ', 'Brian': 'JOEL', 'Chris': 'PAPA', 'Liam': 'LEVIN', 'Charlie': 'TIMON', 'Jessica': 'MICHA', 'Sarah': 'MAMA', 'Will': 'ELIAS', 'Bill': 'ANTON', 'Daniel': 'MOD', 'Laura': 'NORA'}
MOOD = {'Energetic': dict(stability=0.35, similarity_boost=0.8, style=0.6), 'Calm': dict(stability=0.6, similarity_boost=0.8, style=0.25),
        'Dramatic': dict(stability=0.4, similarity_boost=0.8, style=0.65)}
TAG = {'Happy': '[happy]', 'Sad': '[sad]', 'Excited': '[excited]', 'Angry': '[angry]', 'Fearful': '[scared]', 'Surprised': '[surprised]',
       'Loving': '[warmly]', 'Ominous': '[mysteriously]', 'Tense': '[nervously]', 'Whispering': '[whispers]', 'None': ''}
MTAG = {'Mysterious': '[mysteriously]', 'Suspenseful': '[nervously]', 'Dramatic': '[dramatically]', 'Playful': '[playfully]', 'Intense': '[urgently]', 'Serious': '[seriously]', 'Calm': '[calmly]', 'Energetic': '[excited]'}

class NoCredits(Exception): pass
def tts(vid, text, model, settings, out):
    body = {'text': text, 'model_id': model, 'language_code': 'de'}
    if settings: body['voice_settings'] = {**settings, 'use_speaker_boost': True}
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=mp3_44100_128', data=json.dumps(body).encode(),
                                 headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    for a in range(4):
        try:
            data = urllib.request.urlopen(req, timeout=120).read()
            if len(data) < 2000: raise RuntimeError('zu klein')
            open(out + '.part', 'wb').write(data); os.replace(out + '.part', out); return
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf8', 'ignore')[:300]
            if e.code in (401, 402) or 'quota' in msg.lower() or 'credits' in msg.lower(): raise NoCredits(msg)
            log(f'HTTP {e.code} {msg[:120]}'); time.sleep(5 * (a + 1))
        except Exception as e: log(f'Fehler {e}'); time.sleep(5 * (a + 1))
    raise RuntimeError('gescheitert: ' + out)

mod_out = os.path.join(ROOT, 'media/voice/mod_el'); film_out = os.path.join(ROOT, 'media/film-raw/voice')
os.makedirs(mod_out, exist_ok=True); os.makedirs(film_out, exist_ok=True)
jobs = []
for n, mood, t in json.load(open(os.path.join(ROOT, 'tools/mod-jobs-2.json'))): jobs.append(('mod', n, 'MOD', t, mood, 'None'))
for n, mood, t in json.load(open(os.path.join(ROOT, 'tools/milq-rest.json'))): jobs.append(('mod', n, 'MOD', t, mood, 'None'))
for n, cat, v, t, mood, emo in json.load(open(os.path.join(ROOT, 'tools/film-voice-jobs.json'))): jobs.append(('film', n, BYNAME[v], t, mood, emo))
todo = [j for j in jobs if not os.path.exists(os.path.join(mod_out if j[0] == 'mod' else film_out, j[1]))]
log(f'{len(todo)} von {len(jobs)} Stimmen offen ({sum(len(j[3]) for j in todo)} Zeichen)')
done = 0
try:
    for kind, n, who, text, mood, emo in todo:
        out = os.path.join(mod_out if kind == 'mod' else film_out, n)
        if kind == 'mod': tts(VOICES[who], text, 'eleven_multilingual_v2', MOOD.get(mood, MOOD['Energetic']), out)
        else:
            tag = TAG.get(emo, '') or MTAG.get(mood, '')
            tts(VOICES[who], (tag + ' ' + text).strip(), 'eleven_v3', None, out)
        done += 1
        if done % 10 == 0: log(f'{done}/{len(todo)} fertig')
    log(f'ALLES FERTIG ({done})')
except NoCredits as e:
    log(f'GUTHABEN LEER nach {done} Stimmen: {e}')
