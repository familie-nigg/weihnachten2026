// Spielshow-Logik (läuft auf Server und im Browser gleich): 6 Spiele, Teams, Punkte, Siegerehrung.
import { FAMILY_QUIZ, MILLIONAIRE, MIL_LADDER, MIL_SAFE, ESTIMATES, TABOO, BIBLE, FIVESEC } from './content.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MIL_SECONDS = 30; // Antwortzeit, startet erst nach dem Vorlesen
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function gameRounds() {
  return clone([
    { id: 'family', type: 'quiz', title: 'Persönliches Familienquiz', sub: 'Wie gut kennt ihr euch wirklich?', points: 100, plan: 6, questions: FAMILY_QUIZ },
    { id: 'mil', type: 'millionaire', title: 'Wer wird Weihnachtsmillionär?', sub: 'Zehn Stufen bis zur Krone', ladder: MIL_LADDER, safe: MIL_SAFE, plan: 2, questions: MILLIONAIRE },
    { id: 'est', type: 'estimate', title: 'Die grosse Schätz-Challenge', sub: 'Wer liegt am nächsten?', places: [150, 100, 50], plan: 6, questions: ESTIMATES },
    { id: 'taboo', type: 'taboo', title: 'Weihnachts-Tabu', sub: 'Erklären ohne verbotene Wörter', points: 25, seconds: 60, teams: true, plan: 4, questions: TABOO },
    { id: 'bible', type: 'quiz', title: 'Bibelquiz', sub: 'Von der Krippe bis zur Offenbarung', points: 100, plan: 6, questions: BIBLE },
    { id: 'five', type: 'fivesec', title: 'Die 5-Sekunden-Challenge', sub: 'Drei Begriffe – fünf Sekunden', points: 50, seconds: 5, plan: 12, questions: FIVESEC.map((q) => ({ q })) },
  ]);
}
export function gameState() {
  return { rounds: gameRounds(), round: 0, q: -1, state: 'idle', endsAt: 0, answers: {}, buzz: [], scores: {}, log: [], used: {}, correctPick: null,
    teams: { on: false, A: [], B: [], names: { A: 'Team Stern', B: 'Team Schnee' } }, tabooPlayer: null,
    mil: null, milDone: [], taboo: null, five: null, finalStep: -1 };
}
export const qKey = (g) => g.round + ':' + g.q;
export const optionsOf = (s, q) => (q?.players ? s.participants.map((p) => p.name) : q?.options || []);

// Rangpunkte bei Schätzfragen: gleich gute Schätzungen erhalten gleiche Punkte
export function estimateRanking(ans, answer) {
  const list = Object.entries(ans).map(([pid, a]) => ({ pid, value: a.value, d: Math.abs(a.value - answer) })).sort((a, b) => a.d - b.d);
  list.forEach((x) => { x.place = 1 + list.filter((y) => y.d < x.d).length; });
  return list;
}
function drawTeams(s) {
  const ids = shuffle(s.participants.map((x) => x.id)); const g = s.game;
  g.teams.on = true; g.teams.A = ids.filter((_, i) => i % 2 === 0); g.teams.B = ids.filter((_, i) => i % 2 === 1);
}
// Immer neue Fragen: bevorzugt Fragen, die an früheren Abenden/Durchgängen noch nie dran waren (g.seen bleibt beim Neustart erhalten)
const qId = (q) => String(q?.q || q?.word || q?.term || JSON.stringify(q)).slice(0, 80);
function nextUnused(g, round, filter = () => true) {
  const used = g.used[g.round] || [];
  const free = round.questions.map((q, i) => i).filter((i) => !used.includes(i) && filter(round.questions[i]));
  if (!free.length) return -1;
  g.seen ||= {}; const seen = new Set(g.seen[round.id] || []);
  let fresh = free.filter((i) => !seen.has(qId(round.questions[i])));
  if (!fresh.length) { g.seen[round.id] = []; fresh = free; } // alle schon einmal gespielt → von vorn
  const i = pick(fresh); (g.seen[round.id] ||= []).push(qId(round.questions[i])); return i;
}
const markUsed = (g, qi) => { (g.used[g.round] ||= []).includes(qi) || g.used[g.round].push(qi); };

// Gibt null zurück, wenn die Aktion kein Spielshow-Befehl ist.
export function applyGame(s, t, p, ctx, h) {
  const g = s.game, now = h.now, host = ctx.role === 'host';
  const round = g.rounds[g.round];
  const { ok, err, fx, addScore } = h;

  // ----- Spieler (oder Gastgeber stellvertretend) -----
  if (t === 'answer') {
    if (!ctx.pid) return err('Nicht beigetreten');
    if (g.state !== 'open') return err('Antworten sind geschlossen');
    if (g.endsAt && now > g.endsAt + 400) return err('Zeit abgelaufen');
    const k = qKey(g); g.answers[k] ||= {};
    if (g.answers[k][ctx.pid] !== undefined) return err('Antwort bereits gezählt');
    const qq = round.questions[g.q]; let val = p.value;
    if (round.type === 'estimate') { val = Number(String(val).replace(/['’\s]/g, '').replace(',', '.')); if (!isFinite(val)) return err('Bitte eine Zahl eingeben'); }
    else if (round.type === 'quiz' && qq.free) { val = String(val || '').trim().slice(0, 80); if (!val) return err('Bitte eine Antwort eingeben'); }
    else if (round.type === 'quiz') { val = Number(val); if (!(val >= 0 && val < optionsOf(s, qq).length)) return err('Ungültig'); }
    else return err('Keine Antwort möglich');
    g.answers[k][ctx.pid] = { value: val, at: now };
    return ok();
  }
  if (t === 'buzz') {
    if (!ctx.pid) return err('Nicht beigetreten');
    if (g.state !== 'open' || round.type !== 'buzzer') return err('Buzzer nicht aktiv');
    if (g.buzz.find((b) => b.pid === ctx.pid)) return err('Schon gebuzzert');
    g.buzz.push({ pid: ctx.pid, at: now }); if (g.buzz.length === 1) fx('buzz'); return ok();
  }
  if (t === 'tv:milread') { // Fernseher: Frage fertig vorgelesen → jetzt 30 s antworten
    if (ctx.role !== 'tv' && !host) return err('-'); const m = g.mil; if (!m?.auto || m.state !== 'reading' || p.qi !== m.qi) return err('-');
    m.state = 'open'; m.endsAt = now + MIL_SECONDS * 1000; fx('countdown'); return ok();
  }
  // Millionär: Antwort / Joker / Aussteigen durch den Kandidaten
  if (t === 'mil:answer' || t === 'mil:joker' || t === 'mil:stop' || t === 'mil:vote') {
    const m = g.mil; if (!m || round.type !== 'millionaire') return err('Kein Kandidat aktiv');
    const isCand = host || ctx.pid === m.pid;
    if (m.auto) {
      if (t !== 'mil:answer') return err('Gerade nicht möglich');
      if (!ctx.pid) return err('Nicht beigetreten');
      if (m.state !== 'open') return err('Antworten sind geschlossen');
      if (m.ans[ctx.pid] !== undefined) return err('Antwort bereits gezählt');
      const v = Number(p.value); if (!(v >= 0 && v < 4)) return err('Ungültig');
      m.ans[ctx.pid] = v; return ok();
    }
    if (t === 'mil:vote') {
      if (!m.poll || now > m.poll.endsAt) return err('Abstimmung geschlossen');
      if (!ctx.pid || ctx.pid === m.pid) return err('Nur die Familie stimmt ab');
      if (m.poll.votes[ctx.pid] !== undefined) return err('Schon abgestimmt');
      const v = Number(p.value); if (!(v >= 0 && v < 4) || m.hidden.includes(v)) return err('Ungültig');
      m.poll.votes[ctx.pid] = v; return ok();
    }
    if (!isCand) return err('Nur der Kandidat');
    if (m.state !== 'ask') return err('Gerade nicht möglich');
    const qq = round.questions[m.qi];
    if (t === 'mil:answer') { const v = Number(p.value); if (!(v >= 0 && v < 4) || m.hidden.includes(v)) return err('Ungültig'); m.choice = v; m.state = 'locked'; fx('lock'); return ok(); }
    if (t === 'mil:stop') { const pts = m.level > 0 ? round.ladder[m.level - 1] : 0; if (pts) addScore(m.pid, pts, 'Millionär: ausgestiegen'); m.won = pts; m.state = 'stopped'; fx('points'); return ok(); }
    if (t === 'mil:joker') {
      const k = p.kind; if (!m.jokers[k]) return err('Joker schon verbraucht'); m.jokers[k] = false;
      if (k === 'fifty') { m.hidden = shuffle([0, 1, 2, 3].filter((i) => i !== qq.correct)).slice(0, 2); fx('joker'); }
      else if (k === 'family') { m.poll = { votes: {}, endsAt: now + 25000 }; fx('joker'); }
      else if (k === 'swap') { const ni = nextUnused(g, round, (x) => x.level === qq.level); if (ni < 0) { m.jokers[k] = true; return err('Keine Ersatzfrage'); } m.qi = ni; markUsed(g, ni); m.hidden = []; m.poll = null; fx('joker'); }
      else return err('Unbekannter Joker');
      return ok();
    }
  }

  if (!t.startsWith('game:') && !t.startsWith('mil:') && !t.startsWith('taboo:') && !t.startsWith('five:')) return null;
  if (!host) return err('Nur der Gastgeber darf das');

  switch (t) {
    case 'game:round': {
      g.round = Math.max(0, Math.min(g.rounds.length - 1, Number(p.round) || 0)); g.q = -1; g.state = 'idle'; g.endsAt = 0; g.buzz = []; g.tabooPlayer = null; g.correctPick = null;
      g.mil = null; g.taboo = null; g.five = null; g.finalStep = -1;
      const r = g.rounds[g.round];
      if (r.teams) { drawTeams(s); g.taboo = { state: 'idle', deck: shuffle(r.questions.map((_, i) => i)), idx: { A: 0, B: 0 }, team: null, explainer: null, card: -1, endsAt: 0, turnPts: 0, turns: 0, results: { A: 0, B: 0 } }; }
      else g.teams.on = false;
      if (r.type === 'millionaire') g.mil = { auto: true, state: 'intro', level: 0, qi: -1, nextAt: now + 11000, endsAt: 0, ans: {}, hits: {}, jokers: {}, hidden: [] };
      if (r.type === 'fivesec') g.five = { order: shuffle(s.participants.map((x) => x.id)), i: -1, pid: null, qi: -1, endsAt: 0, state: 'idle', ok: null };
      fx('round'); return ok();
    }
    case 'game:nextq': case 'game:question': {
      if (!['quiz', 'estimate', 'buzzer'].includes(round.type)) return err('Nicht in diesem Spiel');
      const qi = t === 'game:nextq' ? nextUnused(g, round) : Number(p.q);
      if (!(qi >= 0 && qi < round.questions.length)) return err('Keine Fragen mehr');
      g.q = qi; markUsed(g, qi); g.state = 'shown'; g.endsAt = 0; g.buzz = []; g.correctPick = null; return ok();
    }
    case 'game:open': if (g.q < 0) return err('Erst eine Frage wählen'); g.state = 'open'; g.endsAt = p.seconds ? now + p.seconds * 1000 : 0; g.buzz = []; if (p.seconds) fx('countdown'); return ok();
    case 'game:close': g.state = 'closed'; g.endsAt = 0; return ok();
    case 'game:reveal': {
      if (g.state === 'revealed') return err('Bereits aufgelöst');
      const qq = round.questions[g.q]; if (!qq) return err('Keine Frage');
      const ans = g.answers[qKey(g)] || {};
      if (round.type === 'quiz') {
        let correct = qq.correct;
        if (qq.players || p.correct !== undefined) { if (p.correct === undefined && correct === undefined) return err('Bitte die richtige Antwort wählen'); if (p.correct !== undefined) correct = Number(p.correct); }
        g.correctPick = qq.free ? null : correct;
        if (!qq.free) Object.entries(ans).filter(([, a]) => a.value === correct).forEach(([pid]) => addScore(pid, qq.points || round.points || 100, round.title));
      }
      if (round.type === 'estimate') {
        if (typeof qq.answer !== 'number' || (!qq.answer && qq.answer !== 0)) return err('Lösung fehlt');
        estimateRanking(ans, qq.answer).forEach((x) => { const pts = round.places[x.place - 1]; if (pts) addScore(x.pid, pts, `Schätzen: Platz ${x.place}`); });
      }
      g.state = 'revealed'; g.endsAt = 0; fx('reveal'); return ok();
    }
    case 'game:award': addScore(p.pid, Number(p.points) || 0, p.why || 'Punkte vom Gastgeber'); if (p.points > 0) fx('points'); return ok();
    case 'game:setScore': g.scores[p.pid] = Number(p.value) || 0; return ok();
    case 'game:resetScores': g.scores = {}; g.log = []; g.answers = {}; g.used = {}; g.milDone = []; return ok();
    case 'game:teams': drawTeams(s); return ok();
    case 'game:teamsOff': g.teams.on = false; return ok();
    case 'game:final': g.state = 'final'; g.finalStep = 0; g.mil = null; fx('drum'); return ok();
    case 'game:finalStep': g.finalStep = Math.max(0, Math.min(s.participants.length, Number(p.step) || 0)); fx(g.finalStep >= s.participants.length ? 'trophy' : 'reveal'); return ok();
    case 'game:hostPlays': g.hostPlays = !!p.on; return ok();

    // ---- Millionär ----
    case 'mil:tick': {
      const m = g.mil; if (!m?.auto || round.type !== 'millionaire') return err('-');
      const ask = (level) => {
        let qi = nextUnused(g, round, (x) => x.level === level + 1); if (qi < 0) qi = nextUnused(g, round, (x) => x.level >= level + 1); if (qi < 0) qi = nextUnused(g, round);
        if (qi < 0) { m.state = 'done'; return; }
        markUsed(g, qi); Object.assign(m, { level, qi, state: 'reading', readAt: now, endsAt: 0, ans: {}, nextAt: 0 });
      };
      if (m.state === 'intro' && now >= m.nextAt) { ask(0); return ok(); }
      if (m.state === 'reading' && now >= m.readAt + 30000) { m.state = 'open'; m.endsAt = now + MIL_SECONDS * 1000; fx('countdown'); return ok(); } // Sicherheitsnetz, falls der Fernseher nichts meldet
      if (m.state === 'open' && (now >= m.endsAt || Object.keys(m.ans).length >= s.participants.length)) {
        const qq = round.questions[m.qi]; const pts = round.ladder[m.level] || 50;
        Object.entries(m.ans).forEach(([pid, v]) => { if (v === qq.correct) { m.hits[pid] = (m.hits[pid] || 0) + 1; addScore(pid, pts, 'Millionär: richtige Antwort'); } });
        m.state = 'revealed'; m.nextAt = now + 7000; fx('reveal'); return ok();
      }
      if (m.state === 'revealed' && now >= m.nextAt) {
        if (m.level + 1 >= round.ladder.length) { m.state = 'done'; fx('trophy'); return ok(); }
        ask(m.level + 1); return ok();
      }
      return err('-');
    }
    case 'mil:skip': { const m = g.mil; if (!m?.auto) return err('-'); if (m.state === 'reading') { m.state = 'open'; m.endsAt = now + MIL_SECONDS * 1000; } else if (m.state === 'open') m.endsAt = now; else m.nextAt = now; return ok(); }
    case 'mil:start': {
      if (round.type !== 'millionaire') return err('Erst das Spiel «Millionär» wählen');
      let pid = p.pid;
      if (!pid || pid === 'random') { const left = s.participants.map((x) => x.id).filter((x) => !g.milDone.includes(x)); pid = pick(left.length ? left : s.participants.map((x) => x.id)); }
      const qi = nextUnused(g, round, (x) => x.level === 1); if (qi < 0) return err('Keine Fragen mehr');
      markUsed(g, qi); if (!g.milDone.includes(pid)) g.milDone.push(pid);
      g.mil = { pid, level: 0, qi, jokers: { fifty: true, family: true, swap: true }, hidden: [], poll: null, state: 'ask', choice: null, won: 0 };
      fx('round'); return ok();
    }
    case 'mil:reveal': {
      const m = g.mil; if (!m || m.state !== 'locked') return err('Noch keine Antwort eingeloggt');
      const qq = round.questions[m.qi];
      if (m.choice === qq.correct) {
        m.level++; m.poll = null;
        if (m.level >= round.ladder.length) { m.state = 'won'; m.won = round.ladder[round.ladder.length - 1]; addScore(m.pid, m.won, 'Weihnachtsmillionär!'); fx('trophy'); }
        else { m.state = 'right'; fx('right'); }
      } else {
        const safe = round.safe.filter((i) => i < m.level).pop(); m.won = safe !== undefined ? round.ladder[safe] : 0;
        if (m.won) addScore(m.pid, m.won, 'Millionär: Sicherheitsstufe'); m.state = 'wrong'; fx('wrong');
      }
      return ok();
    }
    case 'mil:next': {
      const m = g.mil; if (!m || m.state !== 'right') return err('Gerade nicht möglich');
      const qi = nextUnused(g, round, (x) => x.level === m.level + 1) ;
      const qi2 = qi >= 0 ? qi : nextUnused(g, round, (x) => x.level >= m.level + 1);
      if (qi2 < 0) return err('Keine Fragen mehr');
      markUsed(g, qi2); Object.assign(m, { qi: qi2, hidden: [], poll: null, state: 'ask', choice: null }); return ok();
    }
    case 'mil:end': g.mil = null; return ok();

    // ---- Tabu ----
    case 'taboo:turn': {
      const tb = g.taboo; if (!tb) return err('Erst das Spiel «Tabu» wählen');
      const team = p.team === 'B' ? 'B' : 'A'; const members = g.teams[team]; if (!members.length) return err('Team leer');
      if (!tb.deck.length) tb.deck = shuffle(round.questions.map((_, i) => i));
      Object.assign(tb, { team, explainer: members[tb.idx[team] % members.length], card: tb.deck.pop(), endsAt: now + (round.seconds || 60) * 1000, turnPts: 0, state: 'run' });
      tb.idx[team]++; tb.turns++; fx('countdown'); return ok();
    }
    case 'taboo:correct': case 'taboo:skip': {
      const tb = g.taboo; if (!tb || tb.state !== 'run') return err('Keine laufende Runde');
      if (now > tb.endsAt + 1500) { tb.state = 'over'; return err('Zeit ist abgelaufen'); }
      if (t === 'taboo:correct') { g.teams[tb.team].forEach((pid) => addScore(pid, round.points || 25, 'Tabu: Begriff erraten')); tb.turnPts++; tb.results[tb.team] += round.points || 25; fx('right'); }
      if (!tb.deck.length) tb.deck = shuffle(round.questions.map((_, i) => i));
      tb.card = tb.deck.pop(); return ok();
    }
    case 'taboo:end': if (g.taboo) g.taboo.state = 'over'; return ok();

    // ---- 5 Sekunden ----
    case 'five:next': {
      const f = g.five; if (!f) return err('Erst das Spiel «5 Sekunden» wählen');
      f.i = (f.i + 1) % f.order.length; f.pid = p.pid || f.order[f.i];
      const qi = nextUnused(g, round); if (qi < 0) return err('Keine Aufgaben mehr'); markUsed(g, qi);
      Object.assign(f, { qi, endsAt: 0, state: 'ready', ok: null }); return ok();
    }
    case 'five:go': { const f = g.five; if (!f || f.state !== 'ready') return err('Erst eine Aufgabe ziehen'); f.endsAt = now + (round.seconds || 5) * 1000; f.state = 'run'; fx('countdown'); return ok(); }
    case 'five:judge': {
      const f = g.five; if (!f || !['run', 'ready'].includes(f.state)) return err('Gerade nicht möglich');
      f.ok = !!p.ok; f.state = 'judged'; if (f.ok) { addScore(f.pid, round.points || 50, '5-Sekunden-Challenge'); fx('right'); } else fx('wrong'); return ok();
    }
  }
  return err('Unbekannter Befehl');
}

// Private Daten für Spieler und TV ausblenden
export function viewGame(v, s, pid) {
  const g = v.game, sg = s.game, k = qKey(sg), ans = sg.answers[k] || {};
  if (sg.state !== 'revealed') { g.answers = {}; g.answerCount = Object.keys(ans).length; if (pid && ans[pid]) g.myAnswer = ans[pid].value; }
  else { g.answers = { [k]: ans }; g.answerCount = Object.keys(ans).length; if (pid && ans[pid]) g.myAnswer = ans[pid].value; }
  g.rounds = sg.rounds.map((r, ri) => {
    const isRound = ri === sg.round;
    const keep = (qi) => isRound && (qi === sg.q || (sg.mil && qi === sg.mil.qi) || (sg.five && qi === sg.five.qi) || (sg.taboo && qi === sg.taboo.card));
    return { ...r, questions: r.questions.map((q, qi) => {
      if (!keep(qi)) return null; // Fragen nur zeigen, wenn sie dran sind
      const out = { ...q };
      if (r.type === 'quiz' || r.type === 'estimate') { if (!(qi === sg.q && sg.state === 'revealed')) { delete out.correct; delete out.answer; } }
      if (r.type === 'millionaire') { const m = sg.mil; if (!(m && ['right', 'wrong', 'won', 'revealed'].includes(m.state))) delete out.correct; }
      if (r.type === 'taboo') { if (!(pid && sg.taboo?.explainer === pid && sg.taboo.state === 'run')) { out.q = '•••'; delete out.taboo; } }
      return out;
    }), count: r.questions.length };
  });
  if (g.mil?.poll && Date.now() < g.mil.poll.endsAt) { g.mil.poll = { ...g.mil.poll, count: Object.keys(g.mil.poll.votes).length, mine: pid ? g.mil.poll.votes[pid] : undefined, votes: {} }; }
  if (g.mil?.auto) { const m = sg.mil; g.mil = { ...g.mil, count: Object.keys(m.ans).length, mine: pid ? m.ans[pid] : undefined, myHits: pid ? m.hits[pid] || 0 : undefined, ans: {}, hits: {} }; }
  if (g.taboo) delete g.taboo.deck;
  delete g.used;
}
