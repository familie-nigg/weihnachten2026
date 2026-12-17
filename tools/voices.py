#!/usr/bin/env python3
"""Erzeugt alle Filmstimmen (und Moderator-Ansagen) mit ElevenLabs.
Schlüssel liegt nur lokal in ~/xmas-video/.env (ELEVENLABS_API_KEY=...).
Aufruf:
  python3 tools/voices.py sample      – je ein Probesatz pro Figur nach media/film-raw/voice/_sample_<FIGUR>.mp3
  python3 tools/voices.py film        – alle Filmzeilen nach media/film-raw/voice/<szene>_<nr>.mp3 (vorhandene werden übersprungen)
  python3 tools/voices.py mod         – Moderator-Ansagen nach media/voice/mod/<schluessel>.mp3"""
import json, os, sys, time, urllib.request, urllib.error

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = os.path.expanduser('~/xmas-video/.env')
KEY = next((l.split('=', 1)[1].strip() for l in open(ENV) if l.startswith('ELEVENLABS_API_KEY=')), '') if os.path.exists(ENV) else os.environ.get('ELEVENLABS_API_KEY', '')
MODEL = os.environ.get('EL_MODEL', 'eleven_multilingual_v2')

# Stimmen: Joel am tiefsten, dann Papa, Levin, Timon, Micha; Mama eher hoch; Erzähler eigene Thriller-Stimme
VOICES = {
    'ERZ':       ('JBFqnCBsd6RMkjVDRZzb', dict(stability=0.45, similarity_boost=0.8, style=0.55)),  # George – Erzähler
    'JOEL':      ('nPczCjzI2devNBz1zQrb', dict(stability=0.5, similarity_boost=0.8, style=0.35)),   # Brian – tief
    'PAPA':      ('iP95p4xoKVk53GoZ742B', dict(stability=0.55, similarity_boost=0.8, style=0.35)),  # Chris – ruhig, witzig, warm
    'LEVIN':     ('TX3LPaxmHKxFdv7VOQHJ', dict(stability=0.4, similarity_boost=0.8, style=0.45)),   # Liam – klar, begeistert
    'TIMON':     ('IKne3meq5aSn9XLyUdCD', dict(stability=0.35, similarity_boost=0.75, style=0.55)), # Charlie – frech
    'MICHA':     ('cgSgspJ2msm6clMCkdW9', dict(stability=0.3, similarity_boost=0.7, style=0.6)),    # hell, energiegeladen (wird ersetzt, falls Kinderstimme vorhanden)
    'MAMA':      ('hpp4J3VqNfWAUOO0d1Us', dict(stability=0.5, similarity_boost=0.8, style=0.4)),    # Bella – warm, hell
    'ELIAS':     ('bIHbv24MWmeRgasZH58o', dict(stability=0.5, similarity_boost=0.8, style=0.35)),   # Will – sanft
    'UHRMACHER': ('pqHfZKP75CvOlQylNhV4', dict(stability=0.55, similarity_boost=0.8, style=0.4)),   # Bill – alt, weise
    'ANTON':     ('pqHfZKP75CvOlQylNhV4', dict(stability=0.55, similarity_boost=0.8, style=0.4)),
    'NORA':      ('FGY2WhTYpPnrIDTdsKH5', dict(stability=0.4, similarity_boost=0.75, style=0.45)),
    'MOD':       ('onwK4e9ZLuTAKqWW03F9', dict(stability=0.5, similarity_boost=0.8, style=0.35)),   # Daniel – Moderator
}
CUSTOM = os.path.join(APP, 'media', 'film-raw', 'voice', 'voices.json')  # eigene Stimmen (z. B. Kinderstimme Micha)
if os.path.exists(CUSTOM):
    for k, vid in json.load(open(CUSTOM)).items():
        VOICES[k] = (vid, VOICES.get(k, (None, {}))[1])

# Tonhöhe nachträglich anheben (Faktor), damit die Reihenfolge Joel < Papa < Levin < Timon < Micha stimmt
PITCH = {'TIMON': 1.12, 'MICHA': 1.04}

def shift(path, f):
    tmp = path + '.p.mp3'
    r = os.system(f'ffmpeg -v error -y -i "{path}" -af "asetrate=44100*{f},aresample=44100,atempo={1 / f:.4f}" -b:a 128k "{tmp}"')
    if r == 0: os.replace(tmp, path)

SAMPLES = {
    'ERZ': 'Heiligabend. Ein Chalet in den Bergen. Familie Nigg. Ein Abend wie jedes Jahr … dachten sie.',
    'JOEL': 'Bleibt hinter mir. Ich gehe zuerst.',
    'PAPA': 'Wisst ihr, warum der Weihnachtsbaum nie krank wird? Er hat immer Nadeln dabei.',
    'LEVIN': 'Zwei Ausgänge. Links das Gleis, rechts der Wald. Wir haben Sekunden.',
    'TIMON': 'Krass. Du hast Socken bekommen. Herzliche Gratulation.',
    'MICHA': 'Jaaa! Das ist das beste Geschenk überhaupt! Timon, schau!',
    'MAMA': 'Danke, Timon. Du hast ab sofort Abwaschdienst. Nicht böse gemeint.',
    'ELIAS': 'Ihr seid gekommen. Endlich.',
    'UHRMACHER': 'Liebe hält man nicht fest. Man schenkt sie weiter.',
    'MOD': 'Liebe Familie Nigg. Willkommen zu einem ganz besonderen Weihnachtsabend.',
}

# Emotionen für Eleven v3 (Audio-Tags) – Grundstimmung je Figur, angepasst an Satzzeichen und Inhalt
BASE = {'ERZ': '[mysterious]', 'MOD': '[warmly]', 'MAMA': '[warmly]', 'PAPA': '[calm]', 'JOEL': '[firm]', 'LEVIN': '[focused]',
        'TIMON': '[sarcastic]', 'MICHA': '[excited]', 'ELIAS': '[softly]', 'UHRMACHER': '[sad]', 'ANTON': '[worried]', 'NORA': '[softly]'}
def emote(who, text):
    t = text.strip(); low = t.lower()
    if who == 'ERZ':
        tag = '[whispers]' if t.endswith('…') or t.startswith('…') else '[dramatic]' if any(w in low for w in ('mitternacht', 'sturm', 'schatten', 'beben', 'stehen')) else '[mysterious]'
    elif any(w in low for w in ('lauft', 'jetzt!', 'zurück', 'stopp', 'hand!')): tag = '[shouting]'
    elif any(w in low for w in ('angst', 'weint', 'verloren', 'trauer')): tag = '[sad]'
    elif who == 'PAPA' and '?' in t and any(w in low for w in ('warum', 'halbtax')): tag = '[playfully]'
    elif t.endswith('!') and who in ('MICHA', 'LEVIN', 'JOEL', 'MAMA', 'MOD'): tag = '[excited]'
    else: tag = BASE.get(who, '')
    return f'{tag} {t}' if tag else t

def tts(who, text, out):
    if MODEL.startswith('eleven_v3'): text = emote(who, text)
    vid, settings = VOICES[who]
    body = json.dumps({'text': text, 'model_id': MODEL, 'language_code': 'de', 'voice_settings': {**settings, 'use_speaker_boost': True}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=mp3_44100_128', data=body,
                                 headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    for attempt in range(4):
        try:
            data = urllib.request.urlopen(req, timeout=90).read()
            os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out + '.tmp', 'wb').write(data); os.replace(out + '.tmp', out)
            if who in PITCH: shift(out, PITCH[who])
            return True
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='ignore')[:300]
            if e.code == 429: time.sleep(5 * (attempt + 1)); continue
            if e.code == 400 and 'language_code' in msg and b'language_code' in body:  # Modell kennt language_code nicht
                body = json.dumps({'text': text, 'model_id': MODEL, 'voice_settings': {**settings, 'use_speaker_boost': True}}).encode()
                req = urllib.request.Request(req.full_url, data=body, headers=dict(req.header_items())); continue
            print('FEHLER', who, e.code, msg); return False
        except Exception as e:
            print('FEHLER', who, e); time.sleep(3)
    return False

def main():
    if not KEY: sys.exit('Kein ElevenLabs-Schlüssel in ~/xmas-video/.env')
    mode = (sys.argv[1:] or ['sample'])[0]
    vdir = os.path.join(APP, 'media', 'film-raw', 'voice')
    if mode == 'sample':
        who = sys.argv[2:] or list(SAMPLES)
        for w in who:
            ok = tts(w, SAMPLES[w], os.path.join(vdir, f'_sample_{w}.mp3')); print(w, 'ok' if ok else 'Fehler')
    elif mode == 'film':
        plan = json.load(open(os.path.join(APP, 'FILM_SHOTS.json'))); n = chars = 0
        for sid, sc in plan['szenen'].items():
            for k, (who, text) in enumerate(sc['audio']):
                if who in ('SFX',): continue
                out = os.path.join(vdir, f'{sid}_{k + 1:02d}.mp3')
                if os.path.exists(out): continue
                speaker = 'ERZ' if who == 'ALLE' else who
                if who == 'ALLE':  # alle zusammen: mehrere Stimmen gleichzeitig mischen
                    parts = []
                    for w in ('JOEL', 'PAPA', 'LEVIN', 'TIMON', 'MICHA', 'MAMA'):
                        pth = out + f'.{w}.mp3'
                        if tts(w, text, pth): parts.append(pth)
                    if parts:
                        os.system('ffmpeg -v error -y ' + ' '.join(f'-i "{p}"' for p in parts) + f' -filter_complex "amix=inputs={len(parts)}:normalize=1,volume=2" "{out}"')
                        for p in parts: os.remove(p)
                    chars += len(text) * len(parts); n += 1; continue
                if tts(speaker, text, out): n += 1; chars += len(text); print(f'{sid}_{k + 1:02d} {who}: {text[:50]}')
        print('fertig:', n, 'Zeilen,', chars, 'Zeichen')
    elif mode == 'mod':
        mod = json.load(open(os.path.join(APP, 'tools', 'moderator.json')))
        for key, text in mod.items():
            out = os.path.join(APP, 'media', 'voice', 'mod', key.replace(':', '_') + '.mp3')
            if not os.path.exists(out) and tts('MOD', text, out): print(key, 'ok')

if __name__ == '__main__':
    main()
