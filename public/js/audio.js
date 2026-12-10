// Audio: zentraler Musikplayer (nur auf dem TV), synthetisierte Glocken/Effekte (lizenzfrei, live erzeugt), Sprachausgabe mit Ducking.
import { mediaUrl } from './net.js';

let AC = null;
export const audioCtx = () => (AC ||= new (window.AudioContext || window.webkitAudioContext)());
export const unlockAudio = async () => { try { await audioCtx().resume(); } catch {} };

// ---------- Synthese ----------
function reverb(ac, secs = 3.5) {
  const len = ac.sampleRate * secs, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
  const cv = ac.createConvolver(); cv.buffer = b; return cv;
}
let FX = null, FXVOL = 0.8, VOICE = { rate: 1, vol: 1 };
// Lautstärke-Kanäle: Soundeffekte (dieser Bus), Stimmen (Sprachausgabe/Moderator), Atmosphäre (Kaminknistern)
export function setChannels(v = {}) { FXVOL = v.fx ?? 0.8; if (FX) FX.gain.value = FXVOL; VOICE.vol = v.voice ?? 1; VOICE.rate = v.rate ?? 1; if (AMB) AMB.gain.value = (v.ambience ?? 0.5) * 0.5; AMBVOL = v.ambience ?? 0.5; }
function fxBus() {
  if (FX) return FX; const ac = audioCtx(); const out = ac.createGain(); out.gain.value = FXVOL; const rv = reverb(ac); const wet = ac.createGain(); wet.gain.value = 0.45;
  out.connect(ac.destination); out.connect(rv); rv.connect(wet); wet.connect(ac.destination); FX = out; return out;
}
export function bell(freq = 523.25, when = 0, vol = 0.25, dur = 5) {
  const ac = audioCtx(), t = ac.currentTime + when, bus = fxBus();
  [[1, 1], [2.0, 0.55], [2.76, 0.4], [5.4, 0.25], [8.93, 0.12], [0.5, 0.35]].forEach(([r, a]) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = freq * r; o.type = 'sine';
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * (r > 3 ? 0.35 : 1));
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur);
  });
}
export function chime(kind) {
  const N = { C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, A4: 440, F5: 698.46, D5: 587.33 };
  if (kind === 'reveal' || kind === 'select') { bell(N.G5, 0, 0.12, 2.5); bell(N.C6, 0.09, 0.1, 2.5); }
  if (kind === 'unlock') { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => bell(f, i * 0.12, 0.12, 3)); }
  if (kind === 'victory' || kind === 'trophy' || kind === 'confetti') { [N.C5, N.E5, N.G5, N.C6, N.G5, N.C6].forEach((f, i) => bell(f, i * 0.14, 0.13, 3.5)); }
  if (kind === 'points') bell(N.E5, 0, 0.1, 1.5);
  if (kind === 'buzz') { const ac = audioCtx(), o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 196; g.gain.setValueAtTime(0.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.5); o.connect(g); g.connect(fxBus()); o.start(); o.stop(ac.currentTime + 0.5); }
  if (kind === 'tick') bell(1760, 0, 0.04, 0.3);
  if (kind === 'right' || kind === 'ding') { bell(N.E5, 0, 0.12, 2); bell(N.G5, 0.1, 0.12, 2.5); }
  if (kind === 'wrong') tone(155, 0.7, 'square', 0.12, 110);
  if (kind === 'lock') { tone(330, 0.15, 'triangle', 0.15); tone(440, 0.4, 'triangle', 0.12, 440, 0.18); }
  if (kind === 'joker') [N.C6, N.G5, N.E5].forEach((f, i) => bell(f, i * 0.07, 0.1, 1.5));
  if (kind === 'round' || kind === 'countdown') { [N.G5, N.C6].forEach((f, i) => bell(f, i * 0.18, 0.11, 2.5)); }
  if (kind === 'drum') { for (let i = 0; i < 24; i++) noiseHit(i * 0.08, 0.05 + i * 0.004); }
  if (kind === 'wheeltick') tone(2200, 0.03, 'square', 0.05);
  if (kind === 'melody' || kind === 'chime') MELODY_HZ.forEach((_, i) => bell(MELODY_HZ[[3, 1, 2, 4, 0][i]], i * 0.55, 0.16, 2.5));
  const b = /^bell(\d)$/.exec(kind || ''); if (b) bell(MELODY_HZ[+b[1]], 0, 0.18, 2.5);
}
export const MELODY_HZ = [523.25, 587.33, 659.25, 783.99, 880]; // Glocken am Baum: tief → hoch
function tone(freq, dur, type = 'sine', vol = 0.1, to = null, when = 0) {
  const ac = audioCtx(), t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(fxBus()); o.start(t); o.stop(t + dur + 0.05);
}
function noiseHit(when, vol) {
  const ac = audioCtx(), t = ac.currentTime + when, len = ac.sampleRate * 0.12, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = b; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = vol * 4;
  src.connect(f); f.connect(g); g.connect(fxBus()); src.start(t);
}
// Weihnachtliche Glockenfolge + Klangteppich für das programmierte Intro (lizenzfrei synthetisiert)
export function introScore() {
  const ac = audioCtx(), bus = fxBus(), t0 = ac.currentTime; const nodes = [];
  // leise Glocken
  [[0.5, 1046.5], [2.2, 1318.5], [3.9, 1568], [6.5, 1046.5], [8.2, 1174.7], [9.4, 1318.5]].forEach(([w, f]) => bell(f, w, 0.06, 4));
  // Klangteppich (Akkorde, langsam schwellend)
  const chords = [[0, [130.8, 196, 261.6, 329.6]], [10, [110, 164.8, 220, 261.6]], [20, [87.3, 130.8, 174.6, 220]], [30, [98, 146.8, 196, 246.9]], [40, [130.8, 196, 261.6, 329.6, 392]], [52, [110, 164.8, 220, 277.2]], [62, [87.3, 174.6, 220, 261.6]], [70, [98, 196, 246.9, 293.7]], [78, [130.8, 196, 261.6, 329.6, 523.3]]];
  chords.forEach(([at, fs], ci) => {
    const end = (chords[ci + 1]?.[0] ?? 92) + 2;
    fs.forEach((f, i) => { [-4, 4].forEach((det) => { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det + i; lp.type = 'lowpass'; lp.frequency.value = 900 + ci * 120;
      const v = (at < 10 ? 0.006 : 0.014) * (ci >= 4 ? 1.4 : 1); g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v, t0 + at + 2.5); g.gain.setValueAtTime(v, t0 + end - 2.5); g.gain.linearRampToValueAtTime(0, t0 + end);
      o.connect(lp); lp.connect(g); g.connect(bus); o.start(t0 + at); o.stop(t0 + end + 0.1); nodes.push(o); }); });
  });
  // Glockenmelodie beim Baum + Titel
  const mel = [[36, 784], [36.5, 659], [37, 523], [38, 587], [38.5, 659], [39, 784], [41, 880], [42, 784], [44, 659], [66, 523], [66.3, 659], [66.6, 784], [67, 1046.5], [68.5, 1046.5], [69, 1174.7], [69.5, 1318.5]];
  mel.forEach(([w, f]) => bell(f, w, 0.09, 4));
  return () => nodes.forEach((o) => { try { o.stop(); } catch {} });
}

// ---------- Sprachausgabe ----------
export function voices() { return speechSynthesis?.getVoices().filter((v) => v.lang.startsWith('de')) || []; }
export function speak(text, { voice, onstart, onend } = {}) {
  if (!('speechSynthesis' in window) || !text) { onend?.(); return; }
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'de-CH'; u.rate = 0.92 * VOICE.rate; u.pitch = 0.95; u.volume = VOICE.vol;
  const vs = voices(); u.voice = vs.find((v) => v.name === voice) || vs.find((v) => v.lang === 'de-CH') || vs.find((v) => /Google|Neural|Premium|Enhanced/i.test(v.name)) || vs[0] || null;
  u.onstart = () => onstart?.(); u.onend = () => onend?.(); u.onerror = () => onend?.(); speechSynthesis.speak(u);
}

// ---------- Atmosphäre: Kaminknistern und Wind (live erzeugt) ----------
let AMB = null, AMBVOL = 0.5, AMBKIND = '', ambTimer = null;
export function ambience(kind) {
  if (kind === AMBKIND) return; AMBKIND = kind; clearInterval(ambTimer); ambTimer = null;
  const ac = audioCtx(); if (!AMB) { AMB = ac.createGain(); AMB.gain.value = AMBVOL * 0.5; AMB.connect(ac.destination); }
  if (AMB._wind) { try { AMB._wind.stop(); } catch {} AMB._wind = null; }
  if (!kind) return;
  if (kind === 'fire') ambTimer = setInterval(() => { for (let i = 0; i < 3; i++) if (Math.random() < 0.6) crackle(ac, Math.random() * 0.25); }, 260);
  if (kind === 'wind') {
    const len = ac.sampleRate * 4, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ac.createBufferSource(); src.buffer = b; src.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; src.connect(f); f.connect(AMB); src.start(); AMB._wind = src;
  }
}
function crackle(ac, when) {
  const t = ac.currentTime + when, len = Math.floor(ac.sampleRate * (0.005 + Math.random() * 0.02)), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = b; f.type = 'highpass'; f.frequency.value = 1500 + Math.random() * 3000; g.gain.value = 0.2 + Math.random() * 0.5;
  src.connect(f); f.connect(g); g.connect(AMB); src.start(t);
}

// ---------- Musikplayer (TV) ----------
export class MusicPlayer {
  constructor(onStatus) {
    this.a = [new Audio(), new Audio()]; this.cur = 0; this.vol = 0.6; this.duck = 1; this.mute = 1; this.lib = []; this.cat = 'classics'; this.list = []; this.i = -1; this.playing = false; this.onStatus = onStatus; this.track = null; this.queue = []; this.shuffle = true; this.repeat = true;
    this.a.forEach((el) => { el.preload = 'auto'; el.addEventListener('ended', () => this.next()); el.addEventListener('error', () => { if (el === this.el && this.playing) setTimeout(() => this.next(), 800); }); });
    setInterval(() => this.report(), 1000);
  }
  get el() { return this.a[this.cur]; }
  setLibrary(lib) { this.lib = lib || []; }
  buildList() { let l = this.lib.filter((t) => t.cat === this.cat); if (!l.length) l = this.lib.slice(); if (this.shuffle) l = l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); this.list = l; this.i = -1; }
  applyVol() { const v = this.vol * this.duck * this.mute; this.a.forEach((el) => { if (!el._fading) el.volume = el === this.el ? v : el.volume; }); }
  setVolume(v) { this.vol = v; this.applyVol(); }
  setDuck(d) { this.duck = d; this.applyVol(); }
  async load(track, fade = 2.5) {
    if (!track) return; const url = await mediaUrl(track.src);
    if (!url) { this.miss = (this.miss || 0) + 1; if (this.playing && this.miss < this.list.length + 2) setTimeout(() => this.next(), 50); return; } // fehlende Datei überspringen
    this.miss = 0;
    const old = this.el; this.cur ^= 1; const nu = this.el; nu.src = url; nu.volume = 0; this.track = track;
    try { await nu.play(); } catch (e) { this.blocked = true; this.report(); return; }
    this.blocked = false; this.fadeTo(nu, this.vol * this.duck * this.mute, fade); this.fadeTo(old, 0, fade, true);
  }
  fadeTo(el, target, secs, stopAfter) {
    el._fading = true; const from = el.volume, t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / (secs * 1000)); el.volume = from + (target - from) * k; if (k < 1) requestAnimationFrame(step); else { el._fading = false; if (stopAfter) el.pause(); } };
    step();
  }
  async play() { this.playing = true; if (!this.track || !this.el.src) return this.next(); try { await this.el.play(); this.fadeTo(this.el, this.vol * this.duck, 1.2); this.blocked = false; } catch { this.blocked = true; } }
  pause(fade = 1.2) { this.playing = false; const el = this.el; this.fadeTo(el, 0, fade, true); }
  next() {
    if (!this.playing) return;
    if (this.queue.length) return this.load(this.queue.shift());
    if (!this.list.length) this.buildList(); if (!this.list.length) return;
    this.i++; if (this.i >= this.list.length) { if (!this.repeat) { this.playing = false; return; } this.buildList(); this.i = 0; }
    this.load(this.list[this.i]);
  }
  prev() { if (!this.list.length) return; this.i = Math.max(0, this.i - 2); this.next(); }
  category(c) { if (c !== this.cat || !this.track) { this.cat = c; this.buildList(); if (this.playing) this.next(); } }
  stopAll() { this.playing = false; this.a.forEach((el) => this.fadeTo(el, 0, 0.6, true)); }
  report() { const el = this.el; this.onStatus?.({ musicTitle: this.track ? `${this.track.title}${this.track.artist ? ' – ' + this.track.artist : ''}` : '', musicTime: el.currentTime || 0, musicDur: el.duration || 0, musicPlaying: this.playing && !el.paused, musicBlocked: !!this.blocked }); }
}
