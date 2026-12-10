// Gemeinsame Zustands-Engine. Läuft identisch auf dem Node-Server und im Einzelgerätemodus im Browser.
import * as D from './defaults.js';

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

export function createState(story) {
  return {
    v: 1,
    rev: 0,
    room: { code: rid(4), pin: newPin() },
    settings: { family: 'Familie Nigg', title: 'CHRISTMAS EXPERIENCE 2026', subtitle: 'Ein Abend voller Wunder', date: '2026-12-24', startTime: '17:00', graphics: 'high', reducedMotion: false, tts: true, voice: '', publicUrl: '' },
    participants: D.PARTICIPANTS.map((name, i) => ({ id: 'p' + (i + 1), name, color: COLORS[i % COLORS.length] })),
    program: D.PROGRAM.map((p, i) => ({ id: 'i' + (i + 1), status: 'pending', ...p })),
    evening: { phase: 'idle', current: -1, startedAt: 0, pausedAt: 0, announceUntil: 0, itemStartedAt: 0 },
    fx: { seq: 0, name: '', at: 0 },
    say: { seq: 0, text: '' },
    tv: { connected: false, lastSeen: 0, audioUnlocked: false, media: '', time: 0, duration: 0, playing: false },
    music: { playing: false, category: 'classics', volume: 0.6, shuffle: true, repeat: true, index: 0, queue: [], seq: 0, cmd: '', track: null },
    library: [], // { id, title, artist, cat, src }
    spotify: { classics: '', christian: '', modern: '', dinner: '', celebration: '' },
    intro: clone(D.INTRO),
    films: clone(D.FILMS), selectedFilm: -1,
    songs: clone(D.SONGS), song: { index: 0, playing: false, seq: 0, cmd: '', manualLine: -1 },
    book: clone(D.BOOK), bookPage: -1,
    prayer: clone(D.PRAYER), prayerShowVerse: true,
    story: story || null, movie: { node: null, history: [], awaitChoice: false, chosen: {}, seq: 0, cmd: '' },
    review: clone(D.REVIEW), reviewSeq: 0,
    missions: { pool: clone(D.MISSIONS), assigned: {}, done: {}, dealt: false, revealIndex: -1 },
    game: {
      rounds: clone(D.GAME_ROUNDS), round: 0, q: -1, state: 'idle', // idle | open | closed | revealed
      endsAt: 0, answers: {}, buzz: [], scores: {}, teams: { on: false, A: [], B: [], names: { A: 'Team Stern', B: 'Team Schnee' } }, tabooPlayer: null, log: [],
    },
    escape: { ...clone(D.ESCAPE), stage: -1, startedAt: 0, solvedAt: 0, hints: 0, showHint: false, tries: [] },
    gifts: { order: [], index: -1 },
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
  s.evening.announceUntil = now + (it.type === 'intro' ? 0 : 7000);
  s.evening.itemStartedAt = now;
  // Musik passend zum Programmpunkt
  if (it.music) { s.music.category = it.music; s.music.playing = true; s.music.cmd = 'category'; s.music.seq++; }
  else { s.music.playing = false; s.music.cmd = 'pause'; s.music.seq++; }
  // Pro Typ initialisieren
  if (it.type === 'songs') { s.song.index = 0; s.song.playing = false; s.song.manualLine = -1; }
  if (it.type === 'book') s.bookPage = -1;
  if (it.type === 'film' && s.story) { s.movie = { node: s.story.start, history: [s.story.start], awaitChoice: false, chosen: {}, seq: s.movie.seq + 1, cmd: 'start' }; }
  if (it.type === 'review') s.reviewSeq++;
  if (it.type === 'missions' && !s.missions.dealt) dealMissions(s);
  if (it.type === 'reveal') s.missions.revealIndex = -1;
  if (it.type === 'escape') { s.escape.stage = -1; s.escape.startedAt = 0; s.escape.hints = 0; s.escape.showHint = false; s.escape.tries = []; }
  if (it.type === 'gifts') { s.gifts.order = shuffle(s.participants.map((p) => p.id)); s.gifts.index = -1; }
  if (it.type === 'gameshow') { s.game.state = 'idle'; s.game.q = -1; }
}

function nextIndex(s, from) {
  for (let i = from + 1; i < s.program.length; i++) if (s.program[i].status !== 'skipped' && s.program[i].status !== 'done') return i;
  return -1;
}

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function dealMissions(s) {
  const pool = shuffle(s.missions.pool);
  s.missions.assigned = {}; s.missions.done = {};
  s.participants.forEach((p, i) => { s.missions.assigned[p.id] = pool[i % pool.length]; });
  s.missions.dealt = true;
}

const norm = (x) => String(x || '').trim().toUpperCase().replace(/\s+/g, '').replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE');
const qKey = (g) => g.round + ':' + g.q;
const addScore = (s, pid, pts, why) => { s.game.scores[pid] = (s.game.scores[pid] || 0) + pts; s.game.log.unshift({ pid, pts, why, at: Date.now() }); s.game.log = s.game.log.slice(0, 40); };
const fx = (s, name, now) => { s.fx = { seq: s.fx.seq + 1, name, at: now }; };

// ---------- Reducer ----------
// ctx: { role: 'host' | 'player' | 'tv', pid, now }
export function apply(s, a, ctx) {
  const now = ctx.now || Date.now();
  const host = ctx.role === 'host';
  const t = a.type, p = a.payload || {};
  const g = s.game;
  const ok = () => { s.rev++; return { ok: true }; };
  const err = (m) => ({ ok: false, error: m });
  // Einzelgeräte-Ersatz: Der Gastgeber kann Antworten/Buzzer stellvertretend eintragen
  if (host && p.pid && (t === 'answer' || t === 'buzz')) ctx = { ...ctx, pid: p.pid };

  // ----- Spieler-Aktionen -----
  if (t === 'answer') {
    if (!ctx.pid) return err('Nicht beigetreten');
    if (g.state !== 'open') return err('Antworten sind geschlossen');
    if (g.endsAt && now > g.endsAt + 400) return err('Zeit abgelaufen');
    const k = qKey(g); g.answers[k] = g.answers[k] || {};
    if (g.answers[k][ctx.pid] !== undefined) return err('Antwort bereits gezählt');
    const round = g.rounds[g.round];
    let val = p.value;
    if (round.type === 'estimate') { val = Number(String(val).replace(',', '.')); if (!isFinite(val)) return err('Bitte eine Zahl eingeben'); }
    if (round.type === 'quiz') { val = Number(val); if (!(val >= 0 && val < round.questions[g.q].options.length)) return err('Ungültig'); }
    g.answers[k][ctx.pid] = { value: val, at: now };
    return ok();
  }
  if (t === 'buzz') {
    if (!ctx.pid) return err('Nicht beigetreten');
    if (g.state !== 'open' || g.rounds[g.round].type !== 'buzzer') return err('Buzzer nicht aktiv');
    if (g.buzz.find((b) => b.pid === ctx.pid)) return err('Schon gebuzzert');
    g.buzz.push({ pid: ctx.pid, at: now });
    if (g.buzz.length === 1) fx(s, 'buzz', now);
    return ok();
  }
  if (t === 'escape:try') {
    const e = s.escape; const r = e.riddles[e.stage];
    if (!r) return err('Kein aktives Rätsel');
    const who = ctx.pid || 'host';
    e.tries.unshift({ who, value: String(p.value || '').slice(0, 40), at: now }); e.tries = e.tries.slice(0, 12);
    if (norm(p.value) === norm(r.answer)) {
      e.showHint = false;
      if (e.stage >= e.riddles.length - 1) { e.stage = e.riddles.length; e.solvedAt = now; fx(s, 'victory', now); }
      else { e.stage++; fx(s, 'unlock', now); }
      s.rev++; return { ok: true, correct: true };
    }
    s.rev++; return { ok: true, correct: false };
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
    if (p.kind === 'songEnded') { if (s.song.index < s.songs.length - 1) { s.song.index++; s.song.playing = true; s.song.manualLine = -1; s.song.cmd = 'load'; s.song.seq++; } else s.song.playing = false; return ok(); }
    if (it.auto) { const n = nextIndex(s, s.evening.current); if (n >= 0) activate(s, n, now); else { it.status = 'done'; s.evening.phase = 'finished'; } return ok(); }
    return ok();
  }

  if (!host) return err('Nur der Gastgeber darf das');

  // ----- Host-Aktionen -----
  switch (t) {
    case 'evening:start': {
      s.program.forEach((x) => { x.status = 'pending'; });
      s.evening.startedAt = now; s.missions.dealt = false; s.game.scores = {}; s.game.log = []; s.game.answers = {};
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
    case 'item:replayIntro': s.evening.announceUntil = now + 7000; return ok();
    case 'config:set': {
      const allowed = ['settings', 'participants', 'program', 'library', 'spotify', 'intro', 'films', 'songs', 'book', 'prayer', 'story', 'review', 'escapeData', 'missionPool', 'gameRounds', 'teams'];
      if (!allowed.includes(p.key)) return err('Unbekannt');
      p.value = clean(p.value);
      if (p.key === 'escapeData') { Object.assign(s.escape, { intro: p.value.intro, outro: p.value.outro, riddles: p.value.riddles }); }
      else if (p.key === 'missionPool') s.missions.pool = p.value;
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
      if (c === 'select') { so.index = p.index; so.playing = false; so.manualLine = -1; }
      if (c === 'play') so.playing = true; if (c === 'pause') so.playing = false;
      if (c === 'next' && so.index < s.songs.length - 1) { so.index++; so.playing = false; so.manualLine = -1; }
      if (c === 'prev' && so.index > 0) { so.index--; so.playing = false; so.manualLine = -1; }
      if (c === 'line') so.manualLine = Math.max(-1, p.line);
      so.cmd = c; so.arg = p.value ?? null; so.seq++; return ok();
    }

    // Buch
    case 'book:page': s.bookPage = Math.max(-1, Math.min(s.book.pages.length - 1, p.page)); return ok();
    case 'prayer:verse': s.prayerShowVerse = !!p.show; return ok();

    // Netflix
    case 'film:select': s.selectedFilm = p.index; fx(s, 'select', now); return ok();
    case 'film:started': s.music.playing = false; s.music.cmd = 'pause'; s.music.seq++; s.tv.netflix = true; return ok();

    // Interaktiver Film
    case 'movie:choose': {
      const n = s.story?.nodes[s.movie.node]; if (!n?.choice) return err('Keine Entscheidung');
      const o = n.choice.options[p.option]; if (!o) return err('?');
      s.movie.chosen[s.movie.node] = p.option; s.movie.awaitChoice = false;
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
    case 'missions:reveal': s.missions.revealIndex = Math.min(s.participants.length - 1, p.index); return ok();
    case 'missions:mark': {
      const prev = s.missions.done[p.pid];
      s.missions.done[p.pid] = p.done;
      if (p.done === true && prev !== true) { addScore(s, p.pid, 300, 'Mission erfüllt'); fx(s, 'confetti', now); }
      if (prev === true && p.done !== true) addScore(s, p.pid, -300, 'Mission korrigiert');
      return ok();
    }

    // Spielshow
    case 'game:round': g.round = p.round; g.q = -1; g.state = 'idle'; g.buzz = []; g.tabooPlayer = null; return ok();
    case 'game:question': g.q = p.q; g.state = 'shown'; g.buzz = []; g.endsAt = 0; g.tabooPlayer = null; return ok();
    case 'game:open': g.state = 'open'; g.endsAt = p.seconds ? now + p.seconds * 1000 : 0; g.buzz = []; if (p.seconds) fx(s, 'countdown', now); return ok();
    case 'game:close': g.state = 'closed'; g.endsAt = 0; return ok();
    case 'game:taboo': g.tabooPlayer = p.pid; g.state = 'open'; g.endsAt = p.seconds ? now + p.seconds * 1000 : 0; return ok();
    case 'game:reveal': {
      const round = g.rounds[g.round]; const qq = round.questions[g.q]; const ans = g.answers[qKey(g)] || {};
      if (g.state === 'revealed') return err('Bereits aufgelöst');
      if (round.type === 'quiz') {
        Object.entries(ans).filter(([, a]) => a.value === qq.correct).sort((a, b) => a[1].at - b[1].at)
          .forEach(([pid], i) => addScore(s, pid, qq.points + (i === 0 ? 50 : 0), i === 0 ? 'Richtig & am schnellsten' : 'Richtig'));
      }
      if (round.type === 'estimate') {
        const list = Object.entries(ans).map(([pid, a]) => ({ pid, d: Math.abs(a.value - qq.answer) })).sort((a, b) => a.d - b.d);
        if (list.length) { const best = list[0].d; list.filter((x) => x.d === best).forEach((x) => addScore(s, x.pid, qq.points, 'Am nächsten dran')); }
      }
      g.state = 'revealed'; g.endsAt = 0; fx(s, 'reveal', now); return ok();
    }
    case 'game:award': addScore(s, p.pid, Number(p.points) || 0, p.why || 'Punkte vom Gastgeber'); if (p.points > 0) fx(s, 'points', now); return ok();
    case 'game:setScore': g.scores[p.pid] = Number(p.value) || 0; return ok();
    case 'game:resetScores': g.scores = {}; g.log = []; g.answers = {}; return ok();
    case 'game:teams': {
      const ids = shuffle(s.participants.map((x) => x.id)); g.teams.on = true;
      g.teams.A = ids.filter((_, i) => i % 2 === 0); g.teams.B = ids.filter((_, i) => i % 2 === 1); return ok();
    }
    case 'game:teamsOff': g.teams.on = false; return ok();
    case 'game:final': g.state = 'final'; fx(s, 'trophy', now); return ok();

    // Escape-Room
    case 'escape:start': s.escape.stage = 0; s.escape.startedAt = now; s.escape.solvedAt = 0; s.escape.hints = 0; s.escape.showHint = false; s.escape.tries = []; return ok();
    case 'escape:hint': s.escape.showHint = !s.escape.showHint; if (s.escape.showHint) s.escape.hints++; return ok();
    case 'escape:stage': s.escape.stage = p.stage; s.escape.showHint = false; return ok();

    // Bescherung
    case 'gifts:next': s.gifts.index = Math.min(s.gifts.order.length, s.gifts.index + 1); fx(s, 'confetti', now); return ok();
    case 'gifts:prev': s.gifts.index = Math.max(-1, s.gifts.index - 1); return ok();
    case 'gifts:shuffle': s.gifts.order = shuffle(s.participants.map((x) => x.id)); s.gifts.index = -1; return ok();

    case 'reset': return { ok: true, reset: true };
  }
  return err('Unbekannte Aktion: ' + t);
}

function moveMovie(s, nodeId, now) {
  const n = s.story?.nodes[nodeId];
  if (!n || s.movie.node !== nodeId) return { ok: false, error: 'veraltet' };
  if (n.choice) { s.movie.awaitChoice = true; s.rev++; return { ok: true }; }
  if (n.end) {
    s.movie.ended = true;
    const it = currentItem(s);
    if (it?.auto) { const nx = nextIndex(s, s.evening.current); if (nx >= 0) activate(s, nx, now); }
    s.rev++; return { ok: true };
  }
  if (n.next) { s.movie.node = n.next; s.movie.history.push(n.next); s.movie.cmd = 'play'; s.movie.seq++; }
  s.rev++; return { ok: true };
}

// Was darf wer sehen? Private Antworten / Missionen / Tabu-Karten nur für Berechtigte.
export function viewFor(s, role, pid) {
  if (role === 'host') return s;
  const v = clone(s);
  delete v.room.pin;
  const g = v.game; const k = s.game.round + ':' + s.game.q;
  const ans = s.game.answers[k] || {};
  if (s.game.state !== 'revealed') {
    g.answers = {}; g.answerCount = Object.keys(ans).length;
    if (pid && ans[pid]) g.myAnswer = ans[pid].value;
  } else { g.answers = { [k]: ans }; g.answerCount = Object.keys(ans).length; }
  // Lösungen erst bei Auflösung
  g.rounds = s.game.rounds.map((r, ri) => ({ ...r, questions: r.questions.map((q, qi) => {
    const isCur = ri === s.game.round && qi === s.game.q;
    const out = { ...q };
    if (!(isCur && s.game.state === 'revealed')) { delete out.correct; delete out.answer; }
    if (r.type === 'taboo') { if (!(pid && s.game.tabooPlayer === pid && isCur)) { out.q = isCur && s.game.state === 'revealed' ? q.q : '•••'; delete out.taboo; } }
    return out;
  }) }));
  v.escape.riddles = s.escape.riddles.map((r, i) => ({ title: r.title, text: r.text, hint: i === s.escape.stage && s.escape.showHint ? r.hint : '' }));
  const showAllMissions = currentItem(s)?.type === 'reveal';
  v.missions.assigned = {};
  s.participants.forEach((p, i) => {
    if (p.id === pid || (showAllMissions && i <= s.missions.revealIndex)) v.missions.assigned[p.id] = s.missions.assigned[p.id];
  });
  delete v.missions.pool;
  return v;
}

export { rid };
