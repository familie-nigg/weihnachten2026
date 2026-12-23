#!/usr/bin/env python3
"""DAS LETZTE LICHT – Kinoschnitt. Dialoggeführt: jeder Satz liegt auf der passenden Einstellung.
python film-cut.py [szene ...] [--plan]   (braucht numpy, soundfile, ffmpeg)"""
import json, os, subprocess, sys, tempfile, numpy as np
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RAW = R + '/media/film-raw/'; X = RAW + 'extra/'; OUT = R + '/media/film/'; SR = 48000; FPS = 24; CL = 6.29
plan = json.load(open(R + '/FILM_SHOTS.json'))['szenen']; AUD = json.load(open(R + '/tools/clip-audio.json')) if os.path.exists(R + '/tools/clip-audio.json') else {}
M = R + '/public/media/music/'
# Szene: (Musikspur, Startsekunde), dann Beats: ([Satz-Nr], [(clip, ab, dauer, optionen?)], {sfx: [(name, versatz, lautstärke)], m: Musikpegel, karte: Titelkarte})
E = {
'c01': (('christian/silent-nights', 0), [
 ([0], [('01', .4, 5.6), ('02', .2, 2.6)], {'m': .9}), ([1], [('03', .3, 5)], {}), ([2], [('04', .3, 5)], {}), ([3], [('05', .2, 6)], {}),
 ([], [('06', .3, 2.6), ('07', 1, 3.4)], {'sfx': [('sturm', 2.4, .55), ('spannung', 2.6, .4)], 'm': .4}), ([4], [('08', .1, 6)], {'sfx': [('boom', 1.2, .6)], 'm': .25}), ([], [('09', 2.2, 2.8)], {'m': .3}),
 ([5], [('10', .8, 3), ('11', .4, 3.6)], {'sfx': [('spannung', 1, .4)], 'm': .3}), ([6], [('12', 3.4, 2.6)], {'m': .3}), ([], [('@e12a_04', .2, 5.6)], {'karte': 'titel', 'sfx': [('boom', .2, .95), ('schimmer', .7, .6)], 'm': 1}),
 ([], [('13', 0, 2.2)], {'sfx': [('klopfen', .1, 1)], 'm': .15}), ([7], [('14', .2, 4.6)], {'sfx': [('sturm', 0, .5)], 'm': .3}), ([8], [('16', 1.6, 4)], {'m': .45}), ([9], [('17', .2, 5.4), ('16', 4, 2.2)], {'m': .55}), ([10], [('15', .3, 5)], {'m': .5}),
 ([11, 12], [('18', .2, 5.6)], {'sfx': [('herz', .2, .5)], 'm': .3}), ([13, 14], [('19', .3, 5.8)], {'m': .7}), ([], [('20', .3, 3.2)], {'m': .9}), ([15], [('21', 0, 1.9), ('22', .4, 5.4)], {'sfx': [('sturm', 1.5, .5)], 'm': .9})]),
'd1a': (('dinner/winter', 40), [([0], [('01', .3, 4.2)], {'sfx': [('gondel', 2.2, .5)]}), ([], [('02', .2, 4)], {'sfx': [('gondel', 0, .7), ('knarren', .3, .5)], 'm': .8}), ([1], [('03', .3, 4.6)], {'sfx': [('gondel', 0, .35)]}), ([2, 3], [('05', .2, 6)], {'sfx': [('knarren', .4, .4)]}), ([], [('04', .2, 4.2)], {'sfx': [('sturm', 0, .8), ('gondel', 0, .4)], 'm': .8}), ([4], [('06', .3, 5.5)], {'sfx': [('brechen', .2, .9), ('grollen', .3, .8), ('knarren', 1.8, .7)], 'm': .6})]),
'd1b': (('dinner/winter', 120), [([], [('01', .2, 4)], {'sfx': [('sturm', 0, .4)], 'm': .7}), ([0], [('02', .2, 4.4)], {}), ([1], [('03', .3, 4.2)], {'sfx': [('knarren', 0, .8), ('brechen', 1.2, 1), ('grollen', 1.3, .5)]}), ([2], [('04', .2, 5.4)], {'sfx': [('spannung', 0, .8)], 'm': .3}), ([], [('05', .3, 3.4)], {'sfx': [('herz', 0, .9)], 'm': .15}), ([3], [('06', .2, 4)], {'m': .8}), ([4], [('@c02_18', 1.4, 4.6)], {'m': .8})]),
'c02': (('classics/carol-of-the-bells', 0), [
 ([0], [('01', .2, 5), ('02', .3, 2.4)], {'sfx': [('sturm', 0, .6)], 'm': .7}), ([1], [('03', .3, 5)], {'sfx': [('knarren', .5, .5)]}), ([2], [('04', .3, 5)], {}), ([3], [('05', .3, 4.6)], {'sfx': [('knarren', 1, .5)]}), ([], [('06', .3, 2.8)], {'sfx': [('sturm', 0, .8), ('whoosh', 0, .5)], 'm': .8}), ([4], [('07', .2, 4.4)], {}),
 ([], [('08', .2, 3)], {'sfx': [('knarren', 0, 1), ('spannung', 0, .8)], 'm': .4}), ([5], [('09', .3, 5)], {'m': .4}), ([6], [('10', .2, 2.2, 'S')], {'sfx': [('brechen', 0, 1), ('boom', .05, .8)], 'm': .7}), ([7], [('10', 2.5, 3.7)], {'sfx': [('herz', 0, .8)], 'm': .7}), ([8], [('11', 3.2, 3), ('12', 0, 2.2)], {'sfx': [('herz', 0, .8)], 'm': .6}), ([9], [('13', .2, 3.4)], {'sfx': [('whoosh', 2, .6)], 'm': .9}),
 ([10, 11], [('14', .3, 5.4), ('15', .4, 2.6)], {'m': .5}), ([], [('16', .2, 4, 'S')], {'sfx': [('brechen', .2, 1), ('grollen', .5, 1), ('knarren', 0, .8)], 'm': .8}), ([12], [('17', .3, 4.4)], {}), ([], [('18', .3, 3)], {'m': .6}), ([13], [('19', .2, 5.4)], {'sfx': [('schimmer', 0, .4)], 'm': .6}), ([14], [('20', .3, 4.6)], {'m': .6}), ([15], [('21', .2, 2.6), ('22', .8, 5)], {'m': .7})]),
'd2a': (('classics/carol-of-the-bells', 62), [([0], [('01', .2, 3.6), ('02', 2.8, 3.2)], {'m': .8}), ([1], [('03', .4, 3.2), ('04', .4, 4)], {'sfx': [('schimmer', .3, .3)]}), ([2], [('05', .2, 5)], {'sfx': [('sturm', 0, .4)]}), ([3], [('06', .2, 5.6)], {'m': .9})]),
'd2b': (('classics/carol-of-the-bells', 90), [([0], [('01', .2, 3.4), ('02', .3, 3.4)], {'m': .6}), ([1], [('03', .3, 5.6)], {'sfx': [('whoosh', .3, .8), ('whoosh', .9, .6), ('schuettel', .5, .8)], 'm': .8}), ([2], [('04', .2, 5, 'S')], {'sfx': [('knarren', 0, 1), ('brechen', 1.2, 1), ('grollen', 1.3, 1)], 'm': .8}), ([], [('05', .3, 3)], {'sfx': [('grollen', 0, .6)], 'm': .6}), ([3, 4], [('06', .2, 6)], {'m': .6})]),
'c03': (('dinner/winter', 0), [
 ([0], [('01', .2, 4.6), ('02', .2, 3.6, 'P')], {'m': .6}), ([1], [('03', .3, 4)], {'m': .1}), ([], [('04', .2, 3)], {'sfx': [('eis', .4, 1), ('spannung', 0, .7)], 'm': 0}), ([], [('05', .2, 4.4)], {'sfx': [('lawine', 0, .7)], 'm': 0}), ([2], [('07', 0, 3.2, 'S')], {'sfx': [('lawine', 1, .6), ('boom', 0, .9)], 'm': .7}), ([], [('06', .2, 5, 'S')], {'sfx': [('lawine', 0, 1)], 'm': .9}), ([3], [('09', 0, 4, 'S')], {'sfx': [('lawine', 1, .7)], 'm': .8}), ([], [('08', 0, 2.6, 'S')], {'sfx': [('lawine', 2, .8), ('boom', 0, .9)], 'm': .8}),
 ([4], [('10', .2, 5)], {'m': 0}), ([], [('11', .2, 4.4)], {'m': 0, 'still': 1}), ([5], [('13', .2, 5.8)], {'sfx': [('herz', 0, .8)], 'm': .1}), ([6], [('14', .3, 5.8)], {'m': .3}), ([7], [('20', .3, 2.4), ('21', .3, 3)], {'m': .35}), ([8], [('15', .2, 5)], {'m': .45}), ([9], [('16', .3, 4)], {'m': .5}), ([], [('17', .3, 3.4)], {'m': .8}), ([10], [('18', .3, 2.8), ('19', .3, 3)], {'sfx': [('schuettel', 0, .2)], 'm': .4}), ([11], [('15', 3.4, 2.8)], {'m': .45}), ([12], [('17', 3.6, 2.6)], {'m': .45}), ([13], [('22', .2, 5.4), ('21', 3.2, 3)], {'m': .7})]),
'd3a': (('dinner/winter', 360), [([0], [('01', .2, 5)], {'sfx': [('sturm', 0, .4)]}), ([1], [('02', .3, 4.2)], {}), ([], [('03', .2, 3, 'S')], {'sfx': [('whoosh', 0, .8), ('boom', .1, .7), ('herz', .6, .7)], 'm': .8}), ([2], [('04', .3, 4.6)], {'m': .6}), ([], [('05', .3, 3)], {'sfx': [('whoosh', .2, .5)], 'm': .8}), ([3, 4], [('06', .2, 6)], {'m': .7})]),
'd3b': (('dinner/winter', 330), [([0, 1], [('01', .3, 5.8)], {}), ([2], [('02', .3, 5)], {}), ([], [('03', .3, 3), ('04', .3, 2.8)], {'m': .8}), ([3], [('05', .3, 3.4)], {'sfx': [('schimmer', 0, .5)], 'm': .6}), ([4], [('06', .2, 6)], {'m': .8})]),
'c04': (('dinner/bleak-midwinter', 0), [
 ([0], [('01', .2, 4.6), ('02', .2, 3.4)], {'m': .7}), ([1], [('03', .3, 3), ('04', .3, 4)], {'sfx': [('eis', .6, .25)], 'm': .5}), ([2], [('05', .4, 3), ('06', .3, 5)], {'m': .1}), ([], [('07', .2, 5.4)], {'sfx': [('@singen', 0, .55)], 'm': 0}), ([3], [('08', .2, 5.8)], {'sfx': [('@singen', 5.4, .4)], 'm': .3}), ([], [('03', 3, 2.6)], {'sfx': [('eis', .2, 1), ('eis2', 1.2, .9)], 'm': 0}), ([5], [('10', .1, 3, 'S')], {'sfx': [('eis2', 0, 1), ('boom', .2, .9)], 'm': .5}), ([6], [('11', .1, 3.4)], {'sfx': [('brechen', 0, .9), ('grollen', 0, .6)], 'm': .7}), ([7], [('13', .2, 3.4), ('14', .2, 2.6)], {'sfx': [('herz', 0, .8)], 'm': .8}), ([], [('12', .3, 3)], {'sfx': [('herz', 0, .8), ('eis', .6, .6)], 'm': .7}), ([8], [('15', .2, 3.4)], {'m': .8}), ([9], [('16', .2, 5.4)], {'m': .5}), ([10], [('17', .3, 4.4)], {'m': .9}),
 ([11], [('18', .3, 5.8)], {'m': .4}), ([12], [('19', .3, 4.4)], {'m': .5}), ([13], [('20', .3, 5)], {'m': .5}), ([14], [('17', 3.2, 3)], {'m': .6}), ([15], [('21', .3, 3.2), ('22', .3, 4.6)], {'m': .7})]),
'd4a': (('dinner/bleak-midwinter', 120), [([], [('01', .3, 3.4)], {'sfx': [('entflammen', .6, .5), ('feuer', 1, .7)], 'm': .8}), ([0], [('03', .3, 4.4)], {'sfx': [('feuer', 0, .6)]}), ([1], [('02', .3, 5.4)], {'sfx': [('feuer', 3, .6)]}), ([], [('04', .3, 3.2)], {'sfx': [('feuer', 6, .6)], 'm': .9}), ([2], [('05', .3, 5.8)], {'sfx': [('feuer', 2, .5)], 'm': .7}), ([3], [('06', .3, 5.4)], {'m': .7})]),
'd4b': (('dinner/bleak-midwinter', 150), [([], [('01', .2, 4)], {'sfx': [('sturm', 0, .6)], 'm': .8}), ([0], [('02', .3, 4)], {}), ([1, 2], [('03', .2, 6)], {}), ([], [('05', .3, 3.6), ('04', .3, 3)], {'m': .9}), ([3], [('06', .2, 6)], {'sfx': [('schimmer', 1, .6)], 'm': .8})]),
'c05': (('dinner/winter', 200), [
 ([0], [('01', .2, 5), ('02', .2, 4)], {'sfx': [('schimmer', 1.5, .5)], 'm': .7}), ([], [('03', .3, 3.2)], {'m': .5}), ([1], [('04', .3, 3.4), ('05', .3, 4)], {'m': .4}), ([2], [('06', .3, 5)], {'m': .3}), ([3], [('11', 3.2, 3)], {'m': .5}), ([4], [('07', .2, 6)], {'m': .6}), ([5], [('15', .2, 6)], {'m': .55}), ([], [('08', .3, 2.6), ('09', .4, 3)], {'sfx': [('spannung', 1, .7)], 'm': .3}), ([6], [('10', .2, 4)], {'sfx': [('herz', 0, .8)], 'm': .3}), ([7], [('11', .1, 3.2)], {'sfx': [('herz', 0, .6)], 'm': .2}), ([8], [('12', .3, 5.9)], {'m': .35}), ([], [('13', .3, 4.4)], {'sfx': [('schimmer', 1.6, .8)], 'm': .7}), ([9], [('14', .3, 4), ('15', 3.6, 2.6)], {'sfx': [('entflammen', .3, .4), ('schimmer', .6, .5)], 'm': 1}), ([10], [('16', .3, 5.4)], {'m': .7}),
 ([], [('17', .3, 3, 'S'), ('18', 2, 3.6, 'S')], {'sfx': [('grollen', 0, 1), ('eis2', 2.4, 1), ('grollen', 3, 1)], 'm': .1}), ([12], [('19', .2, 2, 'S'), ('20', .1, 3.2)], {'sfx': [('lawine', 0, .7), ('boom', .1, 1), ('eis', .3, .9)], 'm': .4}), ([13], [('21', .3, 3.2), ('22', .2, 4)], {'m': .5}), ([14], [('22', 3.6, 2.6)], {'sfx': [('herz', 0, .6)], 'm': .5})]),
'd5a': (('christian/lo-how-a-rose', 10), [([0], [('01', .3, 5)], {}), ([], [('02', .3, 3.4)], {'sfx': [('herz', 0, .7)], 'm': .5}), ([1], [('03', .2, 5.4)], {'sfx': [('schimmer', 0, .6)], 'm': .8}), ([], [('04', .3, 3)], {'m': .8}), ([2], [('05', .3, 5.4)], {}), ([3], [('06', .2, 5.6)], {'m': .9})]),
'd5b': (('christian/lo-how-a-rose', 40), [([0], [('01', .3, 5.8)], {'sfx': [('eis', 3, .6)]}), ([], [('02', .3, 3.4)], {'sfx': [('eis', .6, .5)], 'm': .8}), ([1], [('03', .3, 4.6)], {'m': .7}), ([], [('04', .3, 3.6)], {'sfx': [('knarren', .5, .4)], 'm': .8}), ([], [('05', .2, 3)], {'sfx': [('schuettel', 0, .8), ('@bellen', .6, .9)], 'm': .4}), ([], [('06', .2, 4.6)], {'sfx': [('eis2', 0, 1), ('grollen', .1, .8), ('schimmer', 1.6, .6)], 'm': .8}), ([3], [('@c03_20', 4, 2.3), ('02', 3.6, 2.6)], {'m': .9})]),
'c06': (('celebration/christmas-overture', 20), [
 ([0], [('01', .2, 6), ('02', 1.4, 3)], {'m': .7}), ([], [('03', .3, 3.8), ('04', .3, 3)], {'m': .8}), ([], [('05', .4, 4.6)], {'sfx': [('schimmer', 1.6, .6)], 'm': .7}), ([1], [('07', .3, 5.4)], {'m': .5}), ([], [('06', 2.2, 3.2)], {'m': .6}), ([], [('08', .2, 3.6)], {'sfx': [('schimmer', .5, .9)], 'm': .8}), ([2], [('09', .3, 4.6)], {'m': .7}), ([3], [('05', 3.4, 2.9)], {'m': .6}), ([4, 5], [('10', .2, 6)], {'m': .5}), ([], [('11', .3, 3)], {'m': .5}), ([6], [('12', .3, 3), ('13', .3, 3.4)], {'sfx': [('wind', 0, .4)], 'm': .35}), ([7], [('14', .2, 4.6)], {'m': .4}), ([], [('21', .2, 5)], {'m': .7}), ([8], [('22', .2, 2.6), ('15', .3, 2.8), ('18', 3.4, 2.8)], {'m': .8})]),
'e11a': (('christian/o-holy-night', 60), [([0], [('01', .3, 5.4)], {}), ([1, 2], [('02', .3, 5)], {'m': .6}), ([], [('03', .3, 3.4)], {'sfx': [('entflammen', .2, .7), ('feuer', .8, .8)], 'm': .8}), ([3], [('04', .2, 4.6), ('06', .3, 4)], {'sfx': [('entflammen', 0, 1), ('feuer', 0, .9), ('boom', .1, .6)], 'm': 1}), ([], [('05', 1.6, 4)], {'m': .9}), ([4], [('07', .2, 5)], {'sfx': [('heli', 0, .7)], 'm': .8}), ([], [('08', .3, 3.6)], {'sfx': [('heli', 3, .8)], 'm': .8}), ([5], [('09', .3, 5.4)], {'sfx': [('heli', 4, .7)], 'm': .8}), ([], [('10', .2, 3.4)], {'sfx': [('heli', 5, .6)], 'm': .9}), ([6], [('12', .3, 5)], {'sfx': [('heli', 5, .35)], 'm': .8}), ([], [('11', .3, 3.4), ('13', .2, 5)], {'sfx': [('heli', 4, .3)], 'm': 1}), ([7], [('14', .2, 6)], {'m': 1})]),
'e11b': (('christian/o-holy-night', 60), [([0], [('01', .3, 3.6)], {'sfx': [('knarren', .3, .6)], 'm': .3}), ([], [('02', .2, 5.4)], {'sfx': [('glocke', .1, 1)], 'm': .3}), ([1], [('03', .2, 3.4), ('04', 1.4, 4)], {'sfx': [('glocke', 4, .45)], 'm': .6}), ([], [('05', .3, 4)], {'m': .8}), ([2], [('07', .3, 5), ('06', .2, 2.8)], {'m': .9}), ([3], [('06', 3, 1.6), ('08', .3, 4)], {'m': 1}), ([], [('09', .3, 4.4)], {'m': .9}), ([4], [('10', .4, 5.8)], {'m': .7}), ([5], [('11', .3, 4.4)], {'m': .7}), ([6], [('13', .2, 5.6)], {'sfx': [('whoosh', .4, .5)], 'm': 1}), ([], [('12', .3, 3.6), ('14', .2, 5.8)], {'sfx': [('glocke1', 0, .3)], 'm': 1})]),
'e12a': (('christian/silent-nights', 60), [([], [('01', .2, 2.6)], {}), ([0], [('01', 2.8, 3.4)], {}), ([], [('02', .3, 4.6)], {'m': 1}), ([1], [('03', .3, 5)], {}), ([2], [('04', .2, 6)], {'sfx': [('schimmer', 2.6, .8)], 'm': .8}), 'ENDE']),
'e12b': (('christian/silent-nights', 60), [([0], [('01', .2, 6)], {}), ([], [('02', .3, 4.6)], {'m': 1}), ([1], [('03', .3, 5.4)], {'m': .8}), ([2], [('04', .2, 6)], {'sfx': [('schimmer', 2.6, .8)], 'm': .8}), 'ENDE']),
}
ENDE = [([], [('@c06_21', .3, 5.5)], {'karte': 'ende1', 'm': 1}), ([], [('@c02_18', .3, 5)], {'karte': 'ende2', 'm': 1}), ([], [('@e11b_06', .2, 5)], {'karte': 'ende3', 'm': 1}), ([], [('@e12b_04', .2, 6)], {'karte': 'ende4', 'm': 1, 'sfx': [('glocke1', .2, .6), ('schimmer', .6, .7)]})]
GRADE = "eq=gamma=1.24:contrast=1.06:saturation=0.86,curves=r='0/0 0.5/0.52 1/1':b='0/0.015 0.5/0.475 1/0.96',vignette=PI/5.8"  # am kleinen Bild (schnell), danach hochskaliert
POST = "unsharp=5:5:0.75:5:5:0,noise=c0s=3:c0f=t"
def dec(p, ss=0, d=None):
    c = ['ffmpeg', '-nostdin', '-loglevel', 'error'] + (['-ss', str(ss)] if ss else []) + (['-t', str(d)] if d else []) + ['-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']; return np.frombuffer(subprocess.run(c, capture_output=True).stdout, np.float32).reshape(-1, 2).copy()
_c = {}
def snd(k):
    if k not in _c:
        if k == '@singen': a = dec(M + 'christian/silent-nights.mp3', 6, 12); f = np.fft.rfft(a, axis=0); q = np.fft.rfftfreq(len(a), 1 / SR); f *= (1 / (1 + (q / 900) ** 4))[:, None]; a = np.fft.irfft(f, len(a), axis=0); a *= .7 / np.abs(a).max()
        elif k == '@bellen': a = dec(RAW + 'c02_02.mp4', 0, 3); a *= .7 / max(.02, np.abs(a).max())
        else: a = dec(X + 'sfx/' + k + '.mp3')
        _c[k] = a.astype(np.float32)
    return _c[k]
def add(mix, a, t, g=1.0):
    i = int(t * SR); a = a[:max(0, len(mix) - i)]; mix[i:i + len(a)] += a * g
def smooth(x, ms): n = int(ms * SR / 1000); c = np.cumsum(np.concatenate([np.full(n, x[0]), x, np.full(n, x[-1])])); return ((c[2 * n:] - c[:-2 * n]) / (2 * n))[:len(x)]
def build(sid):
    (mus, off), beats = E[sid]; ende = beats[-1] == 'ENDE'; beats = (beats[:-1] + ENDE) if ende else beats; lines = plan[sid]['audio']; t = 0; seg, say, fx, ml, cards, vtt = [], [], [], [], [], []; used = set()
    for ls, shots, o in beats:
        need = 0; at = []
        for j, l in enumerate(ls):
            p = f'{RAW}voice/{sid}_{l + 1:02d}.mp3'; a = dec(p) if os.path.exists(p) else None; d = len(a) / SR if a is not None else max(1.4, len(lines[l][1]) / 14); gap = .55 if j == 0 else .5; at.append((need + gap, l, a, d)); need += gap + d; used.add(l)
        want = [min(s[2] * 1.28, 6.2) if s[2] > 2.7 and (len(s) < 4 or s[3] != 'S') else s[2] for s in shots]; tot = max(sum(want), need + .9 if ls else 0); w = [x * tot / sum(want) for x in want]
        ts = t
        for s, d in zip(shots, w):
            d = round(d * FPS) / FPS; cid = s[0][1:] if s[0][0] == '@' else f'{sid}_{s[0]}'; av = CL - s[1]; ss = s[1]
            if d > av: ss = max(0, CL - d); av = CL - ss
            seg.append((cid, ss, d, max(1, d / av), s[3] if len(s) > 3 else '')); ts += d
        for st, l, a, d in at: say.append((t + st, a, d)); vtt.append((t + st, t + st + d + .35, lines[l][1]))
        for k, so, g in o.get('sfx', []): fx.append((t + so if so < 3.2 or k in ('lawine',) else t, k, g, 0 if so < 3.2 else so))
        if 'karte' in o: cards.append((t, ts, o['karte']))
        ml.append((t, ts, o.get('m', .6), o.get('still', 0))); t = ts
    miss = {i for i, l in enumerate(lines) if l[0] != 'SFX'} - used; assert not miss, (sid, 'Sätze fehlen im Schnitt', miss)
    T = t; print(sid, round(T, 1), 's', len(seg), 'Einstellungen,', sum(1 for s in say if s[1] is not None), '/', len(say), 'Stimmen', flush=True)
    if '--plan' in sys.argv: return T
    N = int(T * SR) + 1; v = np.zeros((N, 2), np.float32); f = v.copy(); m = v.copy(); amb = v.copy()
    for ts, a, d in say:
        if a is not None: add(v, a, ts)
    for ts, k, g, so in fx: a = snd(k)[int(so * SR):]; add(f, a, ts, g * .55)
    tt = 0
    for cid, ss, d, sl, _ in seg:
        q = AUD.get(cid, {})
        if q.get('sp', 9) < .3 and q.get('db', -99) > -60:
            a = dec(RAW + cid + '.mp4', ss, d); a *= min(12, 10 ** ((-30 - q['db']) / 20)); e = min(len(a) // 2, int(.06 * SR))
            if e: a[:e] *= np.linspace(0, 1, e)[:, None]; a[-e:] *= np.linspace(1, 0, e)[:, None]
            add(amb, a, tt)
        tt += d
    wi = snd('wind'); add(amb, np.tile(wi, (int(T / 60) + 1, 1)), 0, .10)
    mu = dec(M + mus + '.mp3', off, T + 1); 
    while len(mu) < N: mu = np.concatenate([mu, dec(M + mus + '.mp3', 0, T)])
    mu *= .12 / (np.sqrt((mu ** 2).mean()) + 1e-6); g = np.zeros(N, np.float32); still = np.ones(N, np.float32)
    for a, b, x, s in ml: g[int(a * SR):int(b * SR) + 1] = x; still[int(a * SR):int(b * SR) + 1] = .15 if s else 1
    g = smooth(g, 450); talk = smooth((np.abs(v).max(1) > .02).astype(np.float32), 160); talk = np.clip(smooth(talk, 160) * 2.2, 0, 1); g *= 1 - .62 * talk; m = mu[:N] * g[:, None]; f *= (1 - .3 * talk)[:, None]; amb *= (smooth(still, 200) * (1 - .35 * talk))[:, None]
    fi, fo = int(.5 * SR), int((2.5 if ende else .5) * SR); x = v * 1.0 + m + f + amb * .8; x[:fi] *= np.linspace(0, 1, fi)[:, None]; x[-fo:] *= np.linspace(1, 0, fo)[:, None]; x = np.tanh(x * 1.05) * .93
    tmp = tempfile.mkdtemp(); import soundfile as sf; sf.write(tmp + '/a.wav', x, SR)
    inp, fl = [], []
    for i, (cid, ss, d, sl, op) in enumerate(seg):
        inp += ['-ss', f'{ss:.3f}', '-t', f'{d / sl + .1:.3f}', '-i', RAW + cid + '.mp4']; pre = 'crop=iw*0.78:ih*0.78,' if cid == 'c03_02' else 'crop=iw*0.72:ih*0.72,' if cid == 'c03_12' else ''
        sc = 'scale=2016:1134:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080:x=(in_w-1920)/2+26*sin(t*38)*exp(-t*0.9):y=(in_h-1080)/2+18*cos(t*45)*exp(-t*0.9)' if op == 'S' else 'scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080'
        fl.append(f"[{i}:v]{pre}{GRADE},setpts=(PTS-STARTPTS)*{sl:.4f},{sc},fps={FPS},tpad=stop_mode=clone:stop_duration=1,trim=end_frame={round(d * FPS)},setpts=PTS-STARTPTS,format=yuv420p[v{i}]")
    n = len(seg); fl.append(''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0,{POST},fade=in:0:14[c0]'); cur = 'c0'
    for j, (a, b, k) in enumerate(cards):
        inp += ['-loop', '1', '-framerate', str(FPS), '-t', f'{b - a:.2f}', '-i', f'{X}karten/{k}.png']; dk = f"[{cur}]drawbox=c=black@0.45:t=fill:enable='between(t,{a:.2f},{b:.2f})'[d{j}]" if k != 'titel' else f'[{cur}]null[d{j}]'
        fl += [dk, f'[{n + j}:v]format=rgba,fade=in:st=0.4:d=0.9:alpha=1,fade=out:st={b - a - .8:.2f}:d=0.7:alpha=1,setpts=PTS+{a:.3f}/TB[k{j}]', f"[d{j}][k{j}]overlay=eof_action=pass:enable='between(t,{a:.2f},{b:.2f})'[c{j + 1}]"]; cur = f'c{j + 1}'
    if ende: fl.append(f'[{cur}]fade=out:st={T - 1.6:.2f}:d=1.5[z]'); cur = 'z'
    elif sid[0] != 'c': fl.append(f'[{cur}]fade=out:st={T - .35:.2f}:d=0.3[z]'); cur = 'z'
    r = subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', *inp, '-i', tmp + '/a.wav', '-filter_complex', ';'.join(fl), '-map', f'[{cur}]', '-map', f'{n + len(cards)}:a', '-t', f'{T:.3f}', '-r', str(FPS), *(['-c:v', 'h264_videotoolbox', '-b:v', '7M', '-maxrate', '10M'] if sys.platform == 'darwin' else ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-maxrate', '5500k', '-bufsize', '11M']), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '224k', '-movflags', '+faststart', tmp + '/o.mp4'], capture_output=True, text=True)
    if r.returncode: print(sid, 'FEHLER', r.stderr[-900:]); return None
    subprocess.run(['mv', tmp + '/o.mp4', OUT + sid + '.mp4']); ts = lambda s: f'{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{s % 60:06.3f}'
    open(OUT + sid + '.vtt', 'w').write('WEBVTT\n\n' + '\n\n'.join(f'{ts(a)} --> {ts(min(b, vtt[i + 1][0] if i + 1 < len(vtt) else b))}\n{x}' for i, (a, b, x) in enumerate(vtt)) + '\n'); return T
if __name__ == '__main__':
    ids = [a for a in sys.argv[1:] if a[0] != '-'] or list(E); D = {s: build(s) for s in ids}
    if '--plan' not in sys.argv:
        for p in ('public/story.json',):
            st = json.load(open(R + '/' + p)); [st['nodes'][s].__setitem__('duration', round(d)) for s, d in D.items() if d]; json.dump(st, open(R + '/' + p, 'w'), ensure_ascii=False, indent=2)
    print('SCHNITT FERTIG', round(sum(x or 0 for x in D.values()) / 60, 1), 'min gesamt')
