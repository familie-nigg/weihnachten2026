// Gemeinsame Zustands-Engine. Läuft identisch auf dem Node-Server und im Einzelgerätemodus im Browser.
import * as D from './defaults.js';
import { gameState, gameRounds, applyGame, viewGame } from './game.js';
import { MISSIONS_FULL } from './content.js';
import { escapeAuto, escapeState, escapeAct, RIDDLES, current as escCurrent } from './escape.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const rid = (n = 6) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const COLORS = ['#D4AF70', '#E07A7A', '#7FB7A4', '#8FA8E0', '#D9A0E0', '#E8CB91', '#9ED07A', '#F0A868'];

// Gefährliche Links (javascript:, data:text/html …) aus allen Inhalten entfernen
const BAD_URL = /^\s*(javascript|vbscript|data:(?!image\/(png|jpe?g|webp|gif);))/i;
function clean(v, depth = 0) {
  if (depth > 12) return null;
  if (typeof v === 'string') return BAD_URL.test(v) ? '' : v.slice(0, 20000);
  if (Array.isArray(v)) return v.slice(0, 2000).map((x) => clean(x, depth + 1));
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = clean(x, depth + 1); return o; }
  return v;
}
// 6-stellige PIN aus kryptografischem Zufall (Fallback nur für sehr alte Browser)
function newPin() {
  const c = globalThis.crypto;
  if (c?.getRandomValues) { const a = new Uint32Array(1); let n; do { c.getRandomValues(a); n = a[0]; } while (n >= 4294000000); return String(100000 + (n % 900000)); }
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Gemeinsame Geschenke im Glücksrad (zusätzlich zu den Einzelpersonen)
export const GIFT_GROUPS = [
  { id: 'g:kids', name: 'Die Jungs', full: 'Joel, Levin, Timon & Micha', color: '#8FA8E0' },
  { id: 'g:parents', name: 'Die Eltern', full: 'Mami & Papi', color: '#E07A7A' },
  { id: 'g:family', name: 'Ganze Familie', full: 'die ganze Familie', color: '#E8CB91' },
];
export const giftPool = (s) => [...s.participants.map((x) => x.id), ...GIFT_GROUPS.map((x) => x.id)];
export const giftName = (s, id) => GIFT_GROUPS.find((x) => x.id === id)?.name || s.participants.find((x) => x.id === id)?.name || '?';

export function createState(story) {
  return {
    v: 1,
    rev: 0,
    room: { code: rid(4), pin: newPin() },
    settings: { family: 'Familie Nigg', title: 'CHRISTMAS EXPERIENCE 2026', subtitle: 'Ein Abend voller Wunder', date: '2026-12-24', startTime: '17:30', graphics: 'high', reducedMotion: false, tts: false, voice: '', publicUrl: '' },
    participants: D.PARTICIPANTS.map((name, i) => ({ id: 'p' + (i + 1), name, color: COLORS[i % COLORS.length] })),
    program: D.PROGRAM.map((p, i) => ({ id: 'i' + (i + 1), status: 'pending', ...p })),
    evening: { phase: 'idle', current: -1, startedAt: 0, pausedAt: 0, announceUntil: 0, itemStartedAt: 0 },
    fx: { seq: 0, name: '', at: 0 },
    say: { seq: 0, text: '' },
    tv: { connected: false, lastSeen: 0, audioUnlocked: false, media: '', time: 0, duration: 0, playing: false },
    music: { playing: false, category: 'classics', volume: 0.6, shuffle: true, repeat: true, index: 0, queue: [], seq: 0, cmd: '', track: null },
    library: clone(D.LIBRARY), // { id, title, artist, cat, src }
    spotify: { classics: 'https://open.spotify.com/playlist/37i9dQZF1DX0Yxoavh5qJV', christian: '', modern: '', dinner: '', celebration: '' },
    intro: clone(D.INTRO),
    films: clone(D.FILMS), selectedFilm: -1,
    songs: clone(D.SONGS), song: { index: 0, playing: false, seq: 0, cmd: '', manualLine: -1 },
    book: clone(D.BOOK), bookPage: -1,
    prayer: clone(D.PRAYER), prayerShowVerse: true,
    story: story || null, movie: { node: null, history: [], awaitChoice: false, chosen: {}, seq: 0, cmd: '' },
    review: clone(D.REVIEW), reviewSeq: 0,
    missions: { pool: clone(MISSIONS_FULL), assigned: {}, done: {}, self: {}, dealt: false, revealIndex: -1, envelope: 0 },
    game: gameState(),
    escape: escapeState(),
    gifts: { order: [], index: -1, spin: null, finale: false },
    // Moderator: importierte Sprachaufnahmen (z. B. ElevenLabs) pro Anlass, sonst Sprachausgabe; schweigt bei Essen, Gebet, Liedern, Film
    moderator: { enabled: true, clips: {}, texts: {} },
    volumes: { voice: 1, fx: 0.8, ambience: 0.5, film: 1, rate: 1 },
  };
}

// Fortschritt / Status-Hilfen
export const currentItem = (s) => s.program[s.evening.current] || null;

function activate(s, idx, now) {
  const cur = currentItem(s);
  if (cur && cur.status === 'active') cur.status = 'done';
  s.evening.current = idx;
  const it = s.program[idx];
  if (!it) { s.evening.phase = 'finished'; return; }
  it.status = 'active';
  s.evening.phase = 'running';
  s.evening.announceUntil = now + (it.type === 'intro' ? 0 : it.type === 'film' ? 17000 : it.type === 'review' ? 14000 : 7000);
  s.evening.itemStartedAt = now;
  // Musik passend zum Programmpunkt
  if (it.music) { s.music.category = it.music; s.music.playing = true; s.music.cmd = 'category'; s.music.seq++; }
  else { s.music.playing = false; s.music.cmd = 'pause'; s.music.seq++; }
  // Pro Typ initialisieren
  if (it.type === 'gameshow') { applyGame(s, 'game:round', { round: 0 }, { role: 'host' }, { now, ok: () => ({ ok: true }), err: (m) => ({ ok: false, error: m }), fx: (n) => fx(s, n, now), addScore: (pid, pts, why) => addScore(s, pid, pts, why) }); s.game.auto = true; if (s.game.aq) s.game.aq.nextAt = now + 26000; }
  if (it.type === 'songs') { s.song.index = 0; s.song.playing = true; s.song.manualLine = -1; s.song.cmd = 'load'; s.song.seq++; } // Lieder starten automatisch
  if (it.type === 'book') s.bookPage = -1;
  if (it.type === 'film' && s.story) { s.movie = { node: s.story.start, history: [s.story.start], awaitChoice: false, chosen: {}, seq: s.movie.seq + 1, cmd: 'start' }; }
  if (it.type === 'review') s.reviewSeq++;
  if (it.type === 'missions' && !s.missions.dealt) dealMissions(s);
  if (it.type === 'reveal') s.missions.revealIndex = -1;

  if (it.type === 'escape' && s.escape?.solvedAt) s.escape = escapeState(); // erneut spielbar
  if (it.type === 'gifts' && !s.gifts.order.length) s.gifts = { order: [], index: -1, spin: null, finale: false };
  if (it.type === 'gameshow') { s.game.state = 'idle'; s.game.q = -1; }
}

function nextIndex(s, from) {
  for (let i = from + 1; i < s.program.length; i++) if (s.program[i].status !== 'skipped' && s.program[i].status !== 'done') return i;
  return -1;
}

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function dealMissions(s) {
  // 3 Missionen pro Person, jede aus einer anderen Kategorie, keine doppelt
  const cat = (m) => (String(m).includes('|') ? String(m).split('|')[0].trim() : '');
  // Immer neue Missionen: zuerst solche, die noch nie verteilt wurden
  const hist = new Set(s.missions.history || []);
  let pool = shuffle(s.missions.pool); if (pool.filter((m) => !hist.has(m)).length < s.participants.length * 3) { s.missions.history = []; hist.clear(); }
  pool = [...pool.filter((m) => !hist.has(m)), ...pool.filter((m) => hist.has(m))]; const used = new Set();
  s.missions.assigned = {}; s.missions.done = {}; s.missions.self = {};
  // Niemand bekommt einen Auftrag über sich selbst
  const fits = (m, p) => { const t = String(m); if (/^(mama|mami)$/i.test(p.name)) return !/Mami|Mama|Bruder/.test(t); if (/^(papa|papi)$/i.test(p.name)) return !/Papi|Papa|Bruder/.test(t); return !new RegExp('\\b' + p.name.replace(/[^\p{L}]/gu, '.') + '\\b').test(t); };
  s.participants.forEach((p) => {
    const mine = []; const cats = new Set();
    for (const m of pool) { if (mine.length >= 3) break; if (used.has(m) || !fits(m, p) || (cat(m) && cats.has(cat(m)))) continue; mine.push(m); used.add(m); cats.add(cat(m)); }
    for (const m of pool) { if (mine.length >= 3) break; if (!mine.includes(m) && fits(m, p)) mine.push(m); } // falls die Liste zu kurz ist
    s.missions.assigned[p.id] = mine; s.missions.done[p.id] = [null, null, null]; s.missions.self[p.id] = [false, false, false];
  });
  s.missions.dealt = true;
  s.missions.history = [...(s.missions.history || []), ...Object.values(s.missions.assigned).flat()];
}

const norm = (x) => String(x || '').trim().toUpperCase().replace(/\s+/g, '').replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE');
const qKey = (g) => g.round + ':' + g.q;
const addScore = (s, pid, pts, why) => { s.game.scores[pid] = (s.game.scores[pid] || 0) + pts; s.game.log.unshift({ pid, pts, why, at: Date.now() }); s.game.log = s.game.log.slice(0, 40); };
const fx = (s, name, now) => { s.fx = { seq: s.fx.seq + 1, name, at: now }; };

// ---------- Reducer ----------
// ctx: { role: 'host' | 'player' | 'tv', pid, now }
export function apply(s, a, ctx) {
  if (!s.library?.length && D.LIBRARY) s.library = clone(D.LIBRARY);
  if (s.missions && s.missions._v !== 2) { s.missions.pool = clone(MISSIONS_FULL); s.missions._v = 2; } // neue, bessere Abendaufträge
  if (s.game && !s.game._v6) { s.game.rounds = gameRounds(); s.game._v5 = s.game._v6 = true; } // neue Spielrunden und viele neue Fragen (Dezember)
  if (!s.settings._p8) { s.settings._p8 = true; const nf = s.program.find((x) => x.type === 'netflix'); if (nf && nf.title === 'Weihnachtsfilm') Object.assign(nf, { title: 'Filmzeit', subtitle: 'Jetzt schauen wir einen Film' }); } // Film steht noch nicht fest
  if (!s.settings._noRobot) { s.settings.tts = false; s.settings._noRobot = true; } // keine Computerstimme – nur echte Aufnahmen
  s.songs?.forEach((x) => { const d = D.SONGS.find((y) => y.title === x.title); if (d?.audio && !x.audio) Object.assign(x, { audio: d.audio, cues: d.cues, audioCredit: d.audioCredit }); });
  const now = ctx.now || Date.now();
  const host = ctx.role === 'host';
  const t = a.type, p = a.payload || {};
  const g = s.game;
  const ok = () => { s.rev++; return { ok: true }; };
  const err = (m) => ({ ok: false, error: m });
  // Einzelgeräte-Ersatz: Der Gastgeber kann Antworten/Buzzer stellvertretend eintragen
  if (host && p.pid && (t === 'answer' || t === 'buzz')) ctx = { ...ctx, pid: p.pid };

  // ----- Spielshow (Spieler- und Gastgeber-Aktionen) -----
  { const r = applyGame(s, t, p, ctx, { now, ok, err, fx: (n) => fx(s, n, now), addScore: (pid, pts, why) => addScore(s, pid, pts, why) }); if (r) return r; }
  if (t === 'missions:self') { // Spieler markiert privat auf dem Handy
    if (!ctx.pid || !s.missions.self[ctx.pid]) return err('Keine Missionen');
    const i = Number(p.i); if (!(i >= 0 && i < 3)) return err('?');
    s.missions.self[ctx.pid][i] = !!p.done; s.rev++; return { ok: true };
  }
  if (t === 'movie:vote') { // Filmentscheidung am Handy
    const m = s.movie; if (!ctx.pid) return err('Nur für Mitspielende');
    if (!m?.awaitChoice || m.picked != null) return err('Gerade keine Abstimmung');
    const o = Number(p.option); if (o !== 0 && o !== 1) return err('?');
    (m.votes ||= {})[ctx.pid] = o; m.lastVote = now; s.rev++; return { ok: true };
  }
  if (t === 'escape:act') {
    if (ctx.role !== 'tv' && !host) return err('Der Escape-Room wird am Fernseher gespielt');
    const r = escapeAct(s.escape, p, now);
    if (r.error) return err(r.error);
    if (r.fx) fx(s, r.fx, now);
    s.rev++; return { ok: true };
  }
  if (t === 'tv:esc') { // Escape-Room direkt am Fernseher: starten, Tipp, Weiter
    if (ctx.role !== 'tv' && !host) return err('Nur TV');
    const it = currentItem(s); if (it?.type !== 'escape') return err('veraltet'); const e = s.escape;
    if (p.do === 'start') { if (e.started) return { ok: false, error: '' }; s.escape = { ...escapeState(), started: true, startedAt: now }; fx(s, 'round', now); return ok(); }
    if (p.do === 'hint') { if (!e.started || e.solvedAt) return err('Gerade nicht möglich'); const ri = escCurrent(e); const lv = e.hint.riddle === ri ? (e.hint.level % 3) + 1 : 1; e.hint = { riddle: ri, level: lv }; e.hintsUsed++; return ok(); }
    if (p.do === 'auto') { const r = escapeAuto(e, now); if (r.error) return err(r.error); if (r.fx) fx(s, r.fx, now); return ok(); }
    return err('?');
  }
  if (t === 'tv:status') {
    if (ctx.role !== 'tv' && !host) return err('Nur TV');
    Object.assign(s.tv, p, { connected: true, lastSeen: now });
    return { ok: true, silent: true };
  }
  if (t === 'tv:ended') {
    // Automatischer Übergang bei abgeschlossenen lokalen Medien
    const it = currentItem(s);
    if (!it || it.id !== p.itemId) return err('veraltet');
    if (p.kind === 'movieNode') return moveMovie(s, p.node, now) ;
    if (p.kind === 'songEnded') { if (s.song.index < s.songs.length - 1) { s.song.index++; s.song.playing = true; s.song.manualLine = -1; s.song.cmd = 'load'; s.song.seq++; } else { s.song.playing = false; if (s.settings.autoRun) { const n = nextIndex(s, s.evening.current); if (n >= 0) activate(s, n, now); } } return ok(); }
    if (it.auto || (s.settings.autoRun && ['film', 'songs', 'intro', 'review'].includes(it.type) && p.kind !== 'songEnded')) { const n = nextIndex(s, s.evening.current); if (n >= 0) activate(s, n, now); else { it.status = 'done'; s.evening.phase = 'finished'; } return ok(); }
    return ok();
  }

  if (t === 'book:page' && ctx.pid) { if (currentItem(s)?.type !== 'book' || s.evening.phase !== 'running') return err('Gerade wird nicht vorgelesen'); if (!isReader(s.participants.find((x) => x.id === ctx.pid))) return err('Nur Mama blättert um'); s.bookPage = Math.max(-1, Math.min(s.book.pages.length - 1, +p.page || 0)); s.rev++; return { ok: true }; } // Vorlesen vom Handy

  if (!host) return err('Nur der Gastgeber darf das');

  // ----- Host-Aktionen -----
  switch (t) {
    case 'evening:start': { // jederzeit und beliebig oft möglich – auch vor der geplanten Zeit; setzt alles für einen frischen Abend zurück
      s.program.forEach((x) => { x.status = 'pending'; });
      s.evening = { ...s.evening, phase: 'idle', current: -1, startedAt: now, pausedAt: 0, announceUntil: 0, itemStartedAt: 0 };
      const rounds = s.game.rounds, teamNames = s.game.teams?.names, seen = s.game.seen; s.game = gameState(); s.game.rounds = rounds; s.game.seen = seen || {}; if (teamNames) s.game.teams.names = teamNames;
      s.missions = { ...s.missions, assigned: {}, done: {}, self: {}, dealt: false, revealIndex: -1, envelope: 0, history: s.missions.history || [] };
      s.escape = escapeState(); s.gifts = { order: [], index: -1, spin: null, finale: false };
      s.movie = { node: null, history: [], awaitChoice: false, chosen: {}, seq: (s.movie?.seq || 0) + 1, cmd: 'reset' };
      s.selectedFilm = -1; s.bookPage = -1; s.song = { ...s.song, index: 0, playing: false, seq: s.song.seq + 1, cmd: 'stop', manualLine: -1 };
      activate(s, 0, now); return ok();
    }
    case 'evening:pause': s.evening.phase = 'paused'; s.evening.pausedAt = now; s.song.cmd = 'pausedAll'; s.song.seq++; s.music.playing = false; s.music.cmd = 'pause'; s.music.seq++; return ok();
    case 'evening:resume': s.evening.phase = s.evening.current >= 0 ? 'running' : 'idle'; s.song.cmd = 'resume'; s.song.seq++; if (currentItem(s)?.music) { s.music.playing = true; s.music.cmd = 'play'; s.music.seq++; } return ok();
    case 'evening:stop': s.evening.phase = 'idle'; s.evening.current = -1; s.program.forEach((x) => { x.status = 'pending'; }); s.music.playing = false; s.music.cmd = 'pause'; s.music.seq++; return ok();
    case 'item:next': { const n = nextIndex(s, s.evening.current); if (n < 0) { const c = currentItem(s); if (c) c.status = 'done'; s.evening.phase = 'finished'; } else activate(s, n, now); return ok(); }
    case 'item:go': if (p.index >= 0 && p.index < s.program.length) { s.program[p.index].status = 'pending'; activate(s, p.index, now); } return ok();
    case 'item:skip': { const it = s.program[p.index]; if (!it) return err('?'); if (it.type === 'gifts') return err('Die Bescherung kann nicht übersprungen werden'); it.status = it.status === 'skipped' ? 'pending' : 'skipped'; if (p.index === s.evening.current && it.status === 'skipped') { const n = nextIndex(s, p.index); if (n >= 0) activate(s, n, now); } return ok(); }
    case 'item:move': {
      const i = p.index, j = i + p.dir; const L = s.program.length;
      if (j < 0 || j >= L) return err('?');
      if (s.program[i].type === 'gifts' || s.program[j].type === 'gifts') return err('Die Bescherung bleibt immer am Schluss');
      const cur = s.program[s.evening.current];
      [s.program[i], s.program[j]] = [s.program[j], s.program[i]];
      if (cur) s.evening.current = s.program.indexOf(cur);
      return ok();
    }
    case 'item:live': s.evening.announceUntil = now; return ok();
    case 'item:replayIntro': s.evening.announceUntil = now + (currentItem(s)?.type === 'film' ? 17000 : 7000); return ok();
    case 'config:set': {
      const allowed = ['settings', 'participants', 'program', 'library', 'spotify', 'intro', 'films', 'songs', 'book', 'prayer', 'story', 'review', 'missionPool', 'gameRounds', 'teams', 'moderator', 'volumes'];
      if (!allowed.includes(p.key)) return err('Unbekannt');
      p.value = clean(p.value);
      if (p.key === 'missionPool') s.missions.pool = p.value;
      else if (p.key === 'gameRounds') s.game.rounds = p.value;
      else if (p.key === 'teams') s.game.teams = p.value;
      else if (p.key === 'program') {
        const g2 = p.value.filter((x) => x.type === 'gifts'); s.program = p.value.filter((x) => x.type !== 'gifts').concat(g2);
      } else if (p.key === 'settings') Object.assign(s.settings, p.value);
      else s[p.key] = p.value;
      return ok();
    }
    case 'room:newPin': s.room.pin = newPin(); return ok();
    case 'fx': fx(s, p.name, now); return ok();
    case 'say': s.say = { seq: s.say.seq + 1, text: String(p.text || '').slice(0, 600) }; return ok();

    // Musik
    case 'music': {
      const m = s.music; const c = p.cmd;
      if (c === 'play') m.playing = true; else if (c === 'pause') m.playing = false; else if (c === 'toggle') m.playing = !m.playing;
      if (c === 'volume') m.volume = Math.max(0, Math.min(1, Number(p.value)));
      if (c === 'shuffle') m.shuffle = !m.shuffle;
      if (c === 'repeat') m.repeat = !m.repeat;
      if (c === 'category') { m.category = p.value; m.playing = true; }
      if (c === 'track') { m.track = p.value; m.playing = true; }
      if (c === 'queue') m.queue.push(p.value);
      if (c === 'clearQueue') m.queue = [];
      if (c === 'next' || c === 'prev') m.playing = true;
      m.cmd = c === 'toggle' ? (m.playing ? 'play' : 'pause') : c; m.seq++; return ok();
    }

    // Weihnachtslieder
    case 'song': {
      const so = s.song; const c = p.cmd;
      if (c === 'select') { so.index = p.index; so.playing = true; so.manualLine = -1; }
      if (c === 'play') so.playing = true; if (c === 'pause') so.playing = false;
      if (c === 'next' && so.index < s.songs.length - 1) { so.index++; so.playing = true; so.manualLine = -1; }
      if (c === 'prev' && so.index > 0) { so.index--; so.playing = true; so.manualLine = -1; }
      if (c === 'line') so.manualLine = Math.max(-1, p.line);
      so.cmd = c; so.arg = p.value ?? null; so.seq++; return ok();
    }

    // Buch
    case 'book:page': s.bookPage = Math.max(-1, Math.min(s.book.pages.length - 1, p.page)); return ok();
    case 'prayer:verse': s.prayerShowVerse = !!p.show; return ok();

    // Netflix
    case 'film:select': s.selectedFilm = p.index; fx(s, 'select', now); return ok();
    case 'film:started': s.music.playing = false; s.music.cmd = 'pause'; s.music.seq++; s.tv.netflix = true; return ok();

    // Interaktiver Film: Abstimmung am Handy (30 s, Mehrheit gewinnt, bei Gleichstand das Los)
    case 'movie:tick': {
      const m = s.movie; if (!m?.awaitChoice) return ok();
      if (m.picked != null) { if (now >= m.pickAt) return apply(s, { type: 'movie:choose', payload: { option: m.picked } }, ctx); return { ok: false, error: '' }; }
      const v = Object.values(m.votes || {}); const all = v.length >= s.participants.length;
      if (!v.length || !m.voteEnds || (now < m.voteEnds && !(all && now > (m.lastVote || 0) + 1500))) return { ok: false, error: '' };
      const c = [0, 1].map((i) => v.filter((x) => x === i).length); m.tie = c[0] === c[1];
      m.picked = m.tie ? (Math.random() < .5 ? 0 : 1) : c[0] > c[1] ? 0 : 1; m.pickAt = now + 4500; fx(s, 'reveal', now); return ok();
    }
    case 'movie:choose': {
      const n = s.story?.nodes[s.movie.node]; if (!n?.choice) return err('Keine Entscheidung');
      const o = n.choice.options[p.option]; if (!o) return err('?');
      s.movie.chosen[s.movie.node] = p.option; s.movie.awaitChoice = false; Object.assign(s.movie, { votes: {}, voteEnds: 0, picked: null, tie: false });
      s.movie.node = o.next; s.movie.history.push(o.next); s.movie.cmd = 'play'; s.movie.seq++; return ok();
    }
    case 'movie:skipNode': return moveMovie(s, s.movie.node, now);
    case 'movie:cmd': s.movie.cmd = p.cmd; s.movie.arg = p.value ?? null; s.movie.seq++; return ok();
    case 'movie:jump': if (s.story?.nodes[p.node]) { s.movie.node = p.node; s.movie.awaitChoice = false; s.movie.history.push(p.node); s.movie.cmd = 'play'; s.movie.seq++; } return ok();
    case 'movie:restart': if (s.story) s.movie = { node: s.story.start, history: [s.story.start], awaitChoice: false, chosen: {}, seq: s.movie.seq + 1, cmd: 'play' }; return ok();

    // Rückblick
    case 'review:restart': s.reviewSeq++; return ok();

    // Missionen
    case 'missions:deal': dealMissions(s); return ok();
    case 'missions:reveal': s.missions.revealIndex = Math.max(-1, Math.min(s.participants.length - 1, Number(p.index))); s.missions.envelope = 0; if (s.missions.revealIndex >= 0) fx(s, 'reveal', now); return ok();
    case 'missions:envelope': s.missions.envelope = Math.max(0, Math.min(3, Number(p.n) || 0)); fx(s, 'ding', now); return ok();
    case 'missions:mark': { // Gastgeber bestätigt: +100 Punkte pro erfüllter Mission
      const arr = s.missions.done[p.pid]; const i = Number(p.i); if (!arr || !(i >= 0 && i < 3)) return err('?');
      const prev = arr[i]; arr[i] = p.done;
      if (p.done === true && prev !== true) { addScore(s, p.pid, 100, 'Mission erfüllt'); fx(s, 'confetti', now); }
      if (prev === true && p.done !== true) addScore(s, p.pid, -100, 'Mission korrigiert');
      return ok();
    }

    // Escape-Room
    case 'escape:start': s.escape = { ...escapeState(), started: true, startedAt: now }; fx(s, 'round', now); return ok();
    case 'escape:reset': s.escape = escapeState(); return ok();
    case 'escape:hint': { // Stufe 1–3 für das aktuelle Rätsel zeigen (0 = ausblenden)
      const ri = escCurrent(s.escape); const lv = Math.max(0, Math.min(3, Number(p.level) || 0));
      s.escape.hint = { riddle: ri, level: lv }; if (lv > 0) s.escape.hintsUsed++; return ok();
    }

    // Bescherung
    // Bescherung: Glücksrad – jede Person wird genau einmal gezogen
    case 'gifts:spin': {
      const g2 = s.gifts; if (g2.spin && now < g2.spin.at + g2.spin.dur) return err('Das Rad dreht noch');
      const left = giftPool(s).filter((id) => !g2.order.includes(id));
      if (!left.length) return err('Alle sind schon gezogen');
      const pid = p.pid && left.includes(p.pid) ? p.pid : left[Math.floor(Math.random() * left.length)];
      g2.order.push(pid); g2.index = g2.order.length - 1; g2.finale = false;
      g2.spin = { pid, at: now, dur: 7000 + Math.floor(Math.random() * 1500), turns: 5 + Math.floor(Math.random() * 3), manual: !!p.pid, left };
      fx(s, 'wheel', now); return ok();
    }
    case 'gifts:undo': { const g2 = s.gifts; g2.order.pop(); g2.index = g2.order.length - 1; g2.spin = null; g2.finale = false; return ok(); }
    case 'gifts:reset': s.gifts = { order: [], index: -1, spin: null, finale: false }; return ok();
    case 'gifts:finale': s.gifts.finale = !!(p.on ?? true); s.gifts.spin = null; if (s.gifts.finale) fx(s, 'victory', now); return ok();
    case 'reset': return { ok: true, reset: true };
  }
  return err('Unbekannte Aktion: ' + t);
}

function moveMovie(s, nodeId, now) {
  const n = s.story?.nodes[nodeId];
  if (!n || s.movie.node !== nodeId) return { ok: false, error: 'veraltet' };
  if (n.choice) { if (!s.movie.awaitChoice) Object.assign(s.movie, { votes: {}, voteEnds: now + 31000, picked: null, pickAt: 0, tie: false, lastVote: 0 }); s.movie.awaitChoice = true; s.rev++; return { ok: true }; }
  if (n.end) {
    s.movie.ended = true;
    const it = currentItem(s);
    if (it?.auto) { const nx = nextIndex(s, s.evening.current); if (nx >= 0) activate(s, nx, now); }
    s.rev++; return { ok: true };
  }
  if (n.next) { s.movie.node = n.next; s.movie.history.push(n.next); s.movie.cmd = 'play'; s.movie.seq++; }
  s.rev++; return { ok: true };
}

// Vorlesen und umblättern darf vom Handy aus nur Mama
export const isReader = (p) => /^(mama|mami|rebecca)$/i.test((p?.name || '').trim());

// Was darf wer sehen? Private Antworten / Missionen / Tabu-Karten nur für Berechtigte.
export function viewFor(s, role, pid) {
  if (role === 'host') return s;
  const v = clone(s);
  delete v.room.pin; if (pid && currentItem(s)?.type !== 'book') delete v.book; // Geschichte nur mitschicken, wenn sie gebraucht wird
  viewGame(v, s, pid);
  const showAllMissions = currentItem(s)?.type === 'reveal';
  v.missions.assigned = {};
  s.participants.forEach((p, i) => {
    if (p.id === pid) v.missions.assigned[p.id] = s.missions.assigned[p.id];
    else if (showAllMissions && i < s.missions.revealIndex) v.missions.assigned[p.id] = s.missions.assigned[p.id];
    else if (showAllMissions && i === s.missions.revealIndex) v.missions.assigned[p.id] = (s.missions.assigned[p.id] || []).slice(0, s.missions.envelope);
  });
  delete v.missions.pool;
  v.missions.self = pid && s.missions.self[pid] ? { [pid]: s.missions.self[pid] } : {};
  return v;
}

export { rid };
