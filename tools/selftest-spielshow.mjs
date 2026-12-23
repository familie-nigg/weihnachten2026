import { createState, apply } from '/Users/levinnigg/weihnachten2026/public/js/engine.js';
let s = createState(); let t = Date.now(); let errs = 0;
const H = (type, payload) => { const r = apply(s, { type, payload }, { role: 'host', now: t }); return r; };
const P = (i, type, payload) => apply(s, { type, payload }, { role: 'player', pid: s.participants[i].id, now: t });
const runs = [];
for (let run = 0; run < 5; run++) {
  H('evening:start'); const gi = s.program.findIndex(x => x.type === 'gameshow'); H('item:go', { index: gi }); H('item:live');
  let done = false, step = 0;
  for (; step < 6000; step++) {
    t += 1000; H('game:tick'); H('mil:tick');
    const G = s.game, r = G.rounds[G.round];
    if (G.aq?.state === 'open') s.participants.forEach((p, i) => P(i, 'answer', { value: r.type === 'estimate' ? 1000 * (i + 1) : (i % 2) }));
    if (G.mil?.state === 'reading') H('tv:milread', { qi: G.mil.qi });
    if (G.mil?.state === 'open') s.participants.forEach((p, i) => P(i, 'mil:answer', { value: i % 4 }));
    if (G.bz?.state === 'open' && step % 3 === 0) { const i = step % 6; if (P(i, 'bz:buzz').ok) { const q = r.questions[G.bz.qi]; P(i, 'bz:answer', { value: i % 2 ? q.options[q.correct] : 'xyz' }); } }
    if (G.taboo?.state === 'ready') { const e = s.participants.findIndex(p => p.id === G.taboo.explainer); P(e, 'taboo:go'); }
    if (G.taboo?.state === 'run' && step % 5 === 0) { const e = s.participants.findIndex(p => p.id === G.taboo.explainer); P(e, 'taboo:correct'); }
    if (G.five?.state === 'ready') { const e = s.participants.findIndex(p => p.id === G.five.pid); P(e, 'five:go'); }
    if (G.five?.state === 'vote') s.participants.forEach((p, i) => P(i, 'five:vote', { ok: i % 3 !== 0 }));
    if (G.state === 'final' && G.finalStep >= s.participants.length) { done = true; break; }
  }
  const used = {}; s.game.rounds.forEach((r, i) => { used[r.id] = (s.game.used[i] || []).map(qi => r.questions[qi].q); });
  runs.push(used); console.log('Durchlauf', run + 1, done ? 'fertig' : 'HÄNGT', Math.round(step / 60), 'min', Object.entries(used).map(([k, v]) => k + ':' + v.length).join(' '));
}
for (const id of Object.keys(runs[0])) { const all = runs.flatMap(u => u[id]); console.log(id, 'gesamt', all.length, 'doppelt über 5 Abende:', all.length - new Set(all).size); }
