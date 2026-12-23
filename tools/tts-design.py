"""Filmstimmen lokal erzeugen, Schritt 1: pro Figur eine Stimme entwerfen (Qwen3-TTS VoiceDesign, Apache 2.0). Mehrere Kandidaten, Whisper prüft die Verständlichkeit."""
import os, sys, json, numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
O = os.path.expanduser('~/xmas-video/tts/refs'); os.makedirs(O, exist_ok=True)
V = {
 'ERZ': ('A deep, warm, resonant male storyteller in his sixties, native German speaker with clear standard German, slow and cinematic, intimate and full of wonder, like the narrator of a great Christmas film.', 'Es war einmal eine Nacht, in der das Licht beinahe verloren ging. Doch hoch oben, zwischen Schnee und Sternen, da wartete jemand.'),
 'PAPA': ('A middle-aged father in his early fifties, native German speaker, warm slightly rough baritone, humorous, calm and reassuring, natural film acting.', 'Keine Angst, wir schaffen das zusammen. Ich habe schon ganz andere Stürme erlebt, und am Ende gab es immer eine warme Suppe.'),
 'MAMA': ('A caring mother in her late forties, native German speaker, warm gentle mezzo voice, emotional, tender and natural film acting.', 'Komm her, mein Schatz, du bist ja ganz kalt. Wir bleiben alle zusammen, und dann wird alles gut, das verspreche ich dir.'),
 'JOEL': ('A confident athletic young man aged 21, native German speaker, firm clear low tenor voice, decisive leader, natural film acting.', 'Bleibt dicht hinter mir und achtet auf jeden Schritt. Wenn etwas ist, dann ruft ihr sofort, verstanden?'),
 'LEVIN': ('A thoughtful young man aged 18, native German speaker, clear bright calm tenor voice, intelligent and focused, natural film acting.', 'Wartet kurz, ich habe etwas gesehen. Wenn die Karte stimmt, dann müsste der Weg genau hier nach oben führen.'),
 'TIMON': ('A cheeky teenage boy aged 16, native German speaker, light youthful male voice, sarcastic, funny and lively, natural film acting.', 'Na super, das ist ja genau das, was ich mir zu Weihnachten gewünscht habe. Kälte, Dunkelheit und nasse Socken.'),
 'MICHA': ('A lively eleven year old boy, native German speaker, high bright child voice, excited and brave, natural film acting.', 'Schaut mal, da oben ist wirklich ein Licht! Ich habe es ganz genau gesehen, wir müssen sofort dorthin!'),
 'NORA': ('A small eight year old girl, native German speaker, soft high delicate child voice, a little shy and very sincere, natural film acting.', 'Ich habe keine Angst im Dunkeln, weil Oma immer gesagt hat, dass das Licht auf uns aufpasst.'),
 'ANTON': ('A very old man aged 78, native German speaker, frail, raspy, trembling deep voice, exhausted and deeply moved, natural film acting.', 'Bitte, ihr müsst mir helfen. Ich bin den ganzen Weg gelaufen, und meine alten Beine tragen mich nicht mehr.'),
}
m = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit')
for who, (inst, txt) in V.items():
    if len(sys.argv) > 1 and who not in sys.argv[1:]: continue
    for k in range(4):
        mx.random.seed(100 * k + 7); r = list(m.generate_voice_design(text=txt, language='German', instruct=inst)); a = np.concatenate([np.array(x.audio) for x in r]); sf.write(f'{O}/{who}_{k}.wav', a, r[0].sample_rate); print(who, k, round(len(a) / r[0].sample_rate, 1), 's', flush=True)
json.dump({k: v[1] for k, v in V.items()}, open(O + '/texte.json', 'w'), ensure_ascii=False)
print('FERTIG')
