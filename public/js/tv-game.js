// TV: Spielshow – 6 Spiele, Bestenliste, Siegerehrung mit Podest
import { esc, letters, TROPHY_SVG } from './ui.js';
import { optionsOf, estimateRanking } from './game.js';

const fmtNum = (n) => (typeof n === 'number' ? n.toLocaleString('de-CH') : esc(n));

export function gameKey(S, now) {
  const g = S.game, m = g.mil, tb = g.taboo, f = g.five;
  return [g.round, g.q, g.state, g.finalStep, g.teams.on, g.teams.A.join(), g.state === 'revealed' ? JSON.stringify(g.answers) : '',
    m ? [m.pid, m.qi, m.state, m.level, m.auto ? '' : '', m.choice, m.hidden.join(), m.level, JSON.stringify(m.jokers), m.poll ? (now < m.poll.endsAt ? 'open' : 'done') : ''].join(',') : '',
    tb ? [tb.state, tb.team, tb.explainer, tb.turns, tb.turnPts].join(',') : '', f ? [f.pid, f.qi, f.state, f.ok, f.n].join(',') : '', g.aq ? g.aq.state : '',
    g.bz ? [g.bz.state, g.bz.n, g.bz.pid, g.bz.locked.join(), g.bz.last?.ev].join(',') : ''].join(':');
}

export function teamTotals(g) { return ['A', 'B'].map((t) => g.teams[t].reduce((s, pid) => s + (g.scores[pid] || 0), 0)); }

export function scoreboard(S, nameOf, small = false, teams = false) {
  const g = S.game; let rows;
  if (teams && g.teams.on) { const tt = teamTotals(g); rows = ['A', 'B'].map((t, i) => ({ n: g.teams.names[t], p: tt[i], sub: g.teams[t].map(nameOf).join(' · ') })); }
  else rows = S.participants.map((p) => ({ n: p.name, p: g.scores[p.id] || 0, c: p.color })).sort((a, b) => b.p - a.p);
  const max = Math.max(...rows.map((r) => r.p));
  return `<div class="scoreboard ${small ? 'small' : ''}">${rows.map((r, i) => `<div class="glass score fade-up ${r.p === max && max > 0 ? 'lead' : ''}" style="animation-delay:${0.2 + i * 0.08}s">${r.c ? `<i class="dot" style="background:${r.c}"></i>` : ''}<div class="n">${esc(r.n)}</div><div class="p">${r.p}</div>${r.sub ? `<div class="tsub">${esc(r.sub)}</div>` : ''}</div>`).join('')}</div>`;
}

export function renderGame(c) {
  const { S, L, nameOf, stage, tick, now, chime } = c;
  const g = S.game, round = g.rounds[g.round];

  // ---------- Siegerehrung ----------
  if (g.state === 'final') {
    stage.set('gold');
    const rank = S.participants.map((p) => ({ ...p, pts: g.scores[p.id] || 0 })).sort((a, b) => b.pts - a.pts);
    rank.forEach((r) => { r.place = 1 + rank.filter((x) => x.pts > r.pts).length; });
    const n = rank.length, step = g.finalStep ?? n; const shown = rank.slice(Math.max(0, n - step));
    if (step < n) {
      c.voice('final_intro', 'final:' + c.S.evening.itemStartedAt, 'Trommelwirbel, bitte! Es ist Zeit für die Siegerehrung.');
      L.innerHTML = `<div class="center"><div class="kicker fade-up">Siegerehrung</div><h1 class="title-l gold fade-up" style="margin:1vh 0 4vh">Die Rangliste</h1>
        <div class="ranklist">${rank.map((r, i) => { const vis = shown.includes(r); return `<div class="glass rk ${vis ? 'in' : ''}" style="--d:${i}"><b>${vis ? r.place + '.' : '?'}</b><span>${vis ? esc(r.name) : '• • •'}</span><em>${vis ? r.pts : ''}</em></div>`; }).join('')}</div></div>`;
      return;
    }
    const pod = [rank[1], rank[0], rank[2]].filter(Boolean);
    const tr = g.taboo?.results; const teamLine = tr && (tr.A || tr.B) ? `<div class="sub fade-up" style="animation-delay:3s">Tabu-Teamwertung: ${esc(g.teams.names.A)} ${tr.A} · ${esc(g.teams.names.B)} ${tr.B}</div>` : '';
    const winners = rank.filter((r) => r.place === 1).map((r) => r.name).join(' & ');
    { const w1 = rank.filter((r) => r.place === 1); c.voice('final_winner', 'winner:' + c.S.evening.itemStartedAt, 'Und die goldene Trophäe geht an … ' + winners + '!', w1.length === 1 ? { name: w1[0].name } : {}); }
    L.innerHTML = `<div class="center final-show"><div class="kicker fade-up">Sieger der Spielshow ${esc(S.settings.title.match(/\d{4}/)?.[0] || '')}</div>
      <h1 class="title-xl gold reveal-letters" style="margin:1vh 0 1vh">${letters(winners, 0.4, 0.08)}</h1><div class="trophy-slot"></div>
      <div class="podium">${pod.map((r) => `<div class="pod p${r.place}" style="--c:${r.color}"><div class="pn">${esc(r.name)}</div><div class="pp">${r.pts} Punkte</div><div class="block"><span>${r.place}</span></div></div>`).join('')}</div>${teamLine}</div>`;
    placeTrophy(L);
    if (c.canCtl) certOverlay(c, rank.filter((r) => r.place === 1));
    return;
  }

  // ---------- Übersicht / Rundenstart ----------
  const showIntro = !round || (g.state === 'idle' && !g.mil && !g.bz && !(g.taboo && g.taboo.state !== 'idle') && !(g.five && g.five.state !== 'idle'));
  if (showIntro) {
    stage.set('stage');
    if (round && c.play3d && (g.state === 'idle' || g.aq?.state === 'intro' || g.mil?.state === 'intro' || g.bz?.state === 'intro')) c.play3d('sting', 'fxround:' + g.round + ':' + c.S.evening.itemStartedAt, { screen: true });
    if (round && g.state === 'idle') c.voice('round_' + round.id, 'round:' + g.round + ':' + c.S.evening.itemStartedAt, round.title);
    const teams = g.teams.on ? `<div class="teams fade-up" style="animation-delay:1.2s">${['A', 'B'].map((t) => `<div class="glass team t${t}"><b>${esc(g.teams.names[t])}</b><span>${g.teams[t].map((p) => esc(nameOf(p))).join(' · ')}</span></div>`).join('<div class="vs">VS</div>')}</div>` : '';
    L.innerHTML = `<div class="center">${round ? `<div class="kicker fade-up">Spiel ${g.round + 1} von ${g.rounds.length}</div><h1 class="title-xl gold reveal-letters title-fit" style="margin:1.5vh 0 1vh;--len:${round.title.length}">${letters(round.title, 0.3, 0.05)}</h1><div class="sub fade-up" style="animation-delay:1s;margin-bottom:4vh">${esc(round.sub || '')}</div>` : ''}${teams}${scoreboard(S, nameOf)}
      <div class="gamesbar">${g.rounds.map((r, i) => `<span class="${i === g.round ? 'on' : i < g.round ? 'done' : ''}">${i + 1}. ${esc(r.title)}</span>`).join('')}</div></div>`;
    return;
  }

  // ---------- Wer wird Weihnachtsmillionär? ----------
  if (round.type === 'millionaire') {
    const m = g.mil; const q = round.questions[m.qi] || {}; stage.set('stage', { spot: 1 });
    if (m.auto) {
      const ladder = round.ladder.map((pts, i) => `<div class="lv ${i === m.level && m.state !== 'done' && m.state !== 'intro' ? 'cur' : ''} ${i < m.level || m.state === 'done' ? 'done' : ''} ${round.safe.includes(i) ? 'safe' : ''}"><b>${i + 1}</b><span>Frage ${i + 1}</span></div>`).reverse().join('');
      if (m.state === 'intro' || m.state === 'done') {
        c.voice(m.state === 'intro' ? 'round_mil' : 'mil_done', 'mil:' + m.state + ':' + c.S.evening.itemStartedAt, m.state === 'intro' ? 'Wer wird Weihnachtsmillionär?' : 'Alle zehn Fragen geschafft!');
        L.innerHTML = `<div class="center"><div class="kicker fade-up">${m.state === 'intro' ? 'Alle spielen mit – am Handy antworten' : 'Alle zehn Fragen gespielt'}</div>
          <h1 class="title-xl gold reveal-letters title-fit" style="margin:1.5vh 0;--len:28">${letters(m.state === 'intro' ? 'Wer wird Weihnachtsmillionär?' : 'Geschafft!', 0.3, 0.05)}</h1>
          <div class="sub fade-up" style="animation-delay:1s">${m.state === 'intro' ? '10 Fragen · der Moderator liest jede Frage vor · ob du richtig lagst, siehst du auf deinem Handy' : 'Wer wie viele Punkte hat, bleibt geheim – bis zur Siegerehrung.'}</div></div>`;
        return;
      }
      const rev = m.state === 'revealed';
      if (m.state === 'reading') { const qi = m.qi; c.voice('milq_' + qi, 'milq:' + qi + ':' + m.level + ':' + c.S.evening.itemStartedAt, q.q || '', { onend: () => setTimeout(() => c.send('tv:milread', { qi }), 400) }); }
      L.innerHTML = `<div class="mil">
        <div class="mil-main"><div class="kicker fade-up">Frage ${m.level + 1} von 10</div>
          <div class="mil-q glass fade-up">${esc(q.q || '')}</div>
          <div class="mil-opts">${(q.options || []).map((o, i) => `<div class="mo ${rev ? (i === q.correct ? 'right' : 'gone') : ''}"><b>${'ABCD'[i]}:</b> ${esc(o)}</div>`).join('')}</div>
          <div class="row" style="justify-content:center;gap:4vh;margin-top:3vh">${rev ? `<div class="sub fade-up">Richtig ist <b class="gold">${'ABCD'[q.correct]}</b> – schau auf dein Handy!</div>` : m.state === 'reading' ? `<div class="sub">🎙️ Hört gut zu … gleich könnt ihr antworten</div>` : `<div class="timer" id="tm"></div><div id="ac" style="font-size:2.2vh;opacity:.75"></div>`}</div></div>
        <div class="ladder glass">${ladder}</div></div>`;
      if (m.state === 'open') { let last = -1; tick(() => { const tm = L.querySelector('#tm'), ac = L.querySelector('#ac'); if (!tm) return; const M = c.S.game.mil; const sec = Math.max(0, Math.ceil((M.endsAt - now()) / 1000)); tm.textContent = sec; tm.style.setProperty('--pct', Math.max(0, Math.min(100, (M.endsAt - now()) / 300))); if (sec !== last && sec <= 5 && sec > 0) chime('tick'); last = sec; if (ac) ac.textContent = `${M.count ?? 0} von ${S.participants.length} haben geantwortet`; }, 200); }
      return;
    }
    const pollDone = m.poll && now() >= m.poll.endsAt; const votes = m.poll && pollDone ? Object.values(m.poll.votes || {}) : [];
    const pct = [0, 1, 2, 3].map((i) => votes.length ? Math.round(100 * votes.filter((v) => v === i).length / votes.length) : 0);
    const cls = (i) => { if (m.hidden.includes(i)) return 'gone'; const revealed = ['right', 'wrong', 'won'].includes(m.state); if (revealed && i === q.correct) return 'right'; if (revealed && i === m.choice) return 'wrong'; if (m.choice === i) return 'locked'; return ''; };
    const ladder = round.ladder.map((pts, i) => `<div class="lv ${i === m.level && m.state !== 'won' ? 'cur' : ''} ${i < m.level ? 'done' : ''} ${round.safe.includes(i) ? 'safe' : ''}"><b>${i + 1}</b><span>${pts}</span></div>`).reverse().join('');
    const jok = (k, label) => `<span class="jk ${m.jokers[k] ? '' : 'used'}">${label}</span>`;
    let banner = '';
    if (m.state === 'won') banner = `<div class="mil-banner gold">WEIHNACHTSMILLIONÄR! +${m.won} Punkte</div>`;
    if (m.state === 'stopped') banner = `<div class="mil-banner">${esc(nameOf(m.pid))} steigt aus – ${m.won} Punkte</div>`;
    if (m.state === 'wrong') banner = `<div class="mil-banner red">Leider falsch – ${m.won ? m.won + ' Punkte gesichert' : 'keine Punkte'}</div>`;
    L.innerHTML = `<div class="mil">
      <div class="mil-main"><div class="kicker fade-up">${esc(nameOf(m.pid))} · Stufe ${Math.min(m.level + 1, 10)} von 10 · ${round.ladder[Math.min(m.level, 9)]} Punkte</div>
        <div class="mil-q glass fade-up">${esc(q.q || '')}</div>
        <div class="mil-opts">${(q.options || []).map((o, i) => `<div class="mo ${cls(i)}"><b>${'ABCD'[i]}:</b> ${m.hidden.includes(i) ? '' : esc(o)}${m.poll && pollDone && !m.hidden.includes(i) ? `<i class="pollbar" style="--w:${pct[i]}%"></i><span class="pct">${pct[i]}%</span>` : ''}</div>`).join('')}</div>
        ${m.poll && !pollDone ? `<div class="sub" id="pollst" style="margin-top:3vh">Familienjoker: Die Familie stimmt am Handy ab …</div>` : ''}${banner}
        <div class="jokers">${jok('fifty', '50 : 50')}${jok('family', 'Familienjoker')}${jok('swap', 'Frage tauschen')}</div></div>
      <div class="ladder glass">${ladder}</div></div>`;
    if (m.poll && !pollDone) tick(() => { if (now() >= m.poll.endsAt) c.rerender(); }, 500);
    return;
  }

  // ---------- Weihnachts-Tabu ----------

  // ---------- Buzzer-Bibelquiz (automatisch) ----------
  if (round.type === 'buzz') {
    const b = g.bz, q = round.questions[b.qi] || {}, ev = c.S.evening.itemStartedAt; stage.set('stage', { spot: 1 });
    const nm = (pid) => esc(nameOf(pid)), sol = q.options ? esc(q.options[q.correct]) : '';
    if (b.state === 'intro' || b.state === 'done') {
      c.voice(b.state === 'intro' ? 'round_bible' : 'bz_done', 'bz:' + b.state + ':' + ev, b.state === 'intro' ? round.title : 'Das Buzzer-Bibelquiz ist vorbei!');
      L.innerHTML = `<div class="center"><div class="kicker fade-up">${b.state === 'intro' ? 'Wer zuerst drückt, muss antworten – falsch gibt Minuspunkte' : 'Runde geschafft'}</div>
        <h1 class="title-xl gold reveal-letters title-fit" style="margin:1.5vh 0;--len:20">${letters(b.state === 'intro' ? 'Buzzer-Bibelquiz' : 'Geschafft!', 0.3, 0.05)}</h1>
        <div class="sub fade-up" style="animation-delay:1s">${b.state === 'intro' ? `Richtig: +${round.points || 100} · Falsch oder zu langsam: −${round.minus || 50} · Tippfehler sind egal` : 'Der Punktestand bleibt geheim – bis zur Siegerehrung.'}</div></div>`;
      return;
    }
    if (b.state === 'open') c.voice('bz_open', 'bzo:' + b.n + ':' + (b.last?.ev || 0) + ':' + ev, 'Der Buzzer ist frei!');
    if (b.state === 'answering') c.voice('bz_buzz', 'bzb:' + b.n + ':' + b.pid + ':' + ev, nameOf(b.pid) + ' hat den Buzzer gedrückt!', { name: nameOf(b.pid) });
    if (b.last) { const k = b.last.kind, u = 'bzl:' + b.n + ':' + b.last.ev + ':' + ev;
      c.voice('bz_' + k, u, ({ right: 'Richtig!', wrong: 'Leider falsch – der Buzzer ist wieder frei!', late: 'Zu spät! Der Buzzer ist wieder frei!', nobody: 'Niemand traut sich!', allwrong: 'Alle sind raus!' })[k] || '');
      if (b.state === 'result') c.voice('bz_ans_' + b.qi, u + ':a', 'Die richtige Antwort: ' + (q.options ? q.options[q.correct] : '')); }
    let status = '';
    if (b.state === 'reading') status = `<div class="sub">📖 Lest die Frage … gleich ist der Buzzer frei!</div>`;
    if (b.state === 'open') status = `<div class="bz-free">🔴 BUZZER FREI</div><div class="timer" id="tm"></div>${b.locked.length ? `<div class="sub" style="font-size:2.2vh">Raus bei dieser Frage: ${b.locked.map(nm).join(', ')}</div>` : ''}`;
    if (b.state === 'answering') status = `<div class="bz-who">🔔 ${nm(b.pid)} hat gebuzzert!</div><div class="sub">… tippt die Antwort ins Handy</div><div class="timer" id="tm"></div>`;
    if (b.state === 'result') status = b.last?.kind === 'right'
      ? `<div class="bz-who" style="color:#7fe0a0">✓ Richtig, ${nm(b.last.pid)}!</div><div class="sub">«${esc(b.last.given || '')}» · Lösung: <b class="gold">${sol}</b></div>`
      : `<div class="bz-who">${b.last?.kind === 'nobody' ? 'Niemand hat gebuzzert' : 'Alle sind raus'}</div><div class="sub">Lösung: <b class="gold">${sol}</b></div>`;
    if (b.last && b.state === 'open' && ['wrong', 'late'].includes(b.last.kind)) status = `<div class="sub" style="color:#ff8a8a">✗ ${nm(b.last.pid)}: ${b.last.kind === 'late' ? 'zu spät' : `«${esc(b.last.given || '')}» ist falsch`} · −${round.minus || 50}</div>` + status;
    L.innerHTML = `<div class="center"><div class="kicker">Buzzer-Bibelquiz · Frage ${b.n} von ${round.plan || 6}</div><div class="mil-q glass" style="margin:2vh auto;max-width:80vw">${esc(q.q || '')}</div>${status}</div>`;
    if (b.state === 'open' || b.state === 'answering') { let last = -1; tick(() => { const tm = L.querySelector('#tm'); if (!tm) return; const B = c.S.game.bz; const sec = Math.max(0, Math.ceil((B.endsAt - now()) / 1000)); tm.textContent = sec; if (sec !== last && sec <= 5 && sec > 0) chime('tick'); last = sec; }, 200); }
    return;
  }

  if (round.type === 'taboo') {
    const tb = g.taboo, tt = [tb.results.A, tb.results.B]; // faire Teamwertung: nur Punkte dieser Tabu-Runde
    const head = `<div class="teams small">${['A', 'B'].map((t, i) => `<div class="glass team t${t} ${tb.team === t ? 'active' : ''}"><b>${esc(g.teams.names[t])}</b><span>${g.teams[t].map((p) => esc(nameOf(p))).join(' · ')}</span><em>${tt[i]}</em></div>`).join('<div class="vs">VS</div>')}</div>`;
    const ev = c.S.evening.itemStartedAt;
    if (tb.state === 'ready') c.voice('tb_ready', 'tbr:' + tb.turns + ':' + ev, nameOf(tb.explainer) + ' ist dran!', { name: nameOf(tb.explainer) });
    if (tb.state === 'run') c.voice('tb_go', 'tbg:' + tb.turns + ':' + ev, 'Die Zeit läuft!');
    if (tb.state === 'over') c.voice('tb_over', 'tbo:' + tb.turns + ':' + ev, 'Zeit um!');
    if (tb.state === 'done') c.voice('tb_done', 'tbd:' + ev, 'Tabu ist vorbei!');
    if (tb.state === 'ready') { L.innerHTML = `<div class="center">${head}<div class="kicker" style="margin-top:4vh">${esc(g.teams.names[tb.team])} ist dran</div><h1 class="title-xl gold" style="margin:1vh 0">${esc(nameOf(tb.explainer))}</h1><div class="sub">Stell dich nach vorne – und drück auf deinem Handy auf <b class="gold">▶ Start</b>, wenn du bereit bist.</div></div>`; return; }
    if (tb.state === 'run') {
      L.innerHTML = `<div class="center">${head}<div class="kicker" style="margin-top:4vh">${esc(g.teams.names[tb.team])} ist dran</div><h1 class="title-xl gold" style="margin:1vh 0">${esc(nameOf(tb.explainer))} erklärt</h1>
        <div class="giant" id="tm">60</div><div class="sub">Der Begriff steht nur auf dem Handy von ${esc(nameOf(tb.explainer))} · <b class="gold" id="tp">${tb.turnPts}</b> erraten</div></div>`;
      let last = -1; tick(() => { const el = L.querySelector('#tm'); if (!el) return; const s = Math.max(0, Math.ceil((tb.endsAt - now()) / 1000)); el.textContent = s; el.classList.toggle('hot', s <= 10); if (s !== last && s <= 10 && s > 0) chime('tick'); if (s === 0 && last !== 0) chime('buzz'); last = s; }, 200);
    } else L.innerHTML = `<div class="center"><div class="kicker">Weihnachts-Tabu</div><h1 class="title-l gold" style="margin:1vh 0 4vh">${tb.state === 'over' ? `Zeit um! ${tb.turnPts} Begriffe erraten` : tb.state === 'done' ? 'Tabu ist vorbei!' : 'Gleich geht es los …'}</h1>${head}</div>`;
    return;
  }

  // ---------- 5-Sekunden-Challenge ----------
  if (round.type === 'fivesec') {
    const f = g.five, q = round.questions[f.qi] || {}, ev = c.S.evening.itemStartedAt;
    if (f.state === 'done') { c.voice('five_done', 'fd:' + ev, 'Das war die 5-Sekunden-Challenge!'); L.innerHTML = `<div class="center"><div class="kicker">5-Sekunden-Challenge</div><h1 class="title-xl gold" style="margin:1.5vh 0">Geschafft!</h1><div class="sub">Gleich geht es weiter …</div></div>`; return; }
    if (f.state === 'ready') { c.voice('five_ready', 'fr:' + f.n + ':' + ev, nameOf(f.pid) + ', du bist dran!', { name: nameOf(f.pid) }); L.innerHTML = `<div class="center"><div class="kicker">5-Sekunden-Challenge · ${f.n} von ${Math.min(round.plan || 6, f.order.length)}</div><h1 class="title-xl gold" style="margin:1vh 0">${esc(nameOf(f.pid))}</h1><div class="sub">Drück auf deinem Handy auf <b class="gold">▶ Start</b> – dann erscheint die Aufgabe und du hast 5 Sekunden!</div></div>`; return; }
    if (f.state === 'vote') { c.voice('five_vote', 'fv:' + f.n + ':' + ev, 'Hat es gereicht? Stimmt ab!'); }
    if (f.state === 'judged') c.voice(f.ok ? 'five_ok' : 'five_no', 'fj:' + f.n + ':' + ev, f.ok ? 'Geschafft!' : 'Leider nicht geschafft!');
    L.innerHTML = `<div class="center"><div class="kicker fade-up">5-Sekunden-Challenge</div><h1 class="title-l gold fade-up" style="margin:1vh 0">${esc(nameOf(f.pid))}</h1>
      <div class="glass q-card fade-up"><div class="q" style="font-size:5.5vh">${esc(q.q || '')}</div></div>${f.state === 'vote' ? `<div class="sub" style="margin-top:2vh">👍 oder 👎 – hat es gereicht? Stimmt am Handy ab!</div>` : ''}
      ${f.state === 'vote' ? '' : `<div class="giant ${f.state === 'judged' ? (f.ok ? 'ok' : 'no') : ''}" id="tm">${f.state === 'judged' ? (f.ok ? '✓' : '✗') : '5'}</div>`}</div>`;
    if (f.state === 'run') { let last = -1; tick(() => { const el = L.querySelector('#tm'); if (!el || c.S.game.five.state !== 'run') return; const ms = f.endsAt - now(); const s = Math.max(0, Math.ceil(ms / 1000)); el.textContent = s ? s : 'STOPP'; el.classList.add('hot'); if (s !== last) { chime(s ? 'tick' : 'buzz'); last = s; } }, 100); }
    return;
  }

  // ---------- Quiz / Bibel / Familie / Schätzen ----------
  if (g.aq) { const ev = c.S.evening.itemStartedAt, kq = g.round + ':' + g.q + ':' + ev;
    if (g.aq.state === 'done') { c.voice('aq_done', 'aqd:' + g.round + ':' + ev, 'Spiel geschafft!'); L.innerHTML = `<div class="center"><div class="kicker">${esc(round.title)}</div><h1 class="title-xl gold" style="margin:1.5vh 0">Geschafft!</h1><div class="sub">Gleich kommt das nächste Spiel …</div></div>`; return; }
    if (g.aq.state === 'open') c.voice('aq_open', 'aqo:' + kq, 'Ihr habt dreissig Sekunden!');
    if (g.aq.state === 'revealed') c.voice('aq_reveal', 'aqr:' + kq, 'Und hier ist die Auflösung!'); }
  const q = round.questions[g.q]; if (!q) { L.innerHTML = ''; return; }
  const ans = g.answers[g.round + ':' + g.q] || {}; const rev = g.state === 'revealed';
  let body = '';
  if (round.type === 'quiz' && !q.free) {
    const opts = optionsOf(S, q); const correct = g.correctPick ?? q.correct;
    body = `<div class="opts4 ${opts.length > 4 ? 'many' : ''}">${opts.map((o, i) => `<div class="${rev ? (i === correct ? 'right' : 'wrong') : ''}"><b>${'ABCDEFGH'[i]}</b>${esc(o)}${rev ? `<span class="who">${Object.entries(ans).filter(([, a]) => a.value === i).map(([p]) => esc(nameOf(p))).join(', ')}</span>` : ''}</div>`).join('')}</div>`;
    if (rev && q.ref) body += `<div class="bibleref fade-up">📖 ${esc(q.ref)}</div>`;
  }
  if (round.type === 'quiz' && q.free) body = rev ? `<div class="freeans">${Object.entries(ans).map(([p, a], i) => `<div class="glass fade-up" style="animation-delay:${i * 0.25}s"><b>${esc(nameOf(p))}</b>${esc(a.value)}</div>`).join('')}</div>` : '';
  if (round.type === 'estimate' && rev) {
    const list = estimateRanking(ans, q.answer);
    body = `<div class="title-l gold fade-up" style="margin-top:2vh">${fmtNum(q.answer)} ${esc(q.unit || '')}</div><div class="estlist">${list.map((x, i) => `<div class="glass fade-up p${x.place}" style="animation-delay:${0.5 + i * 0.2}s"><b>${x.place}.</b><span>${esc(nameOf(x.pid))}</span><em>${fmtNum(x.value)}</em><i>${round.places[x.place - 1] ? '+' + round.places[x.place - 1] : ''}</i></div>`).join('')}</div>`;
  }
  if (round.type === 'buzzer') body = `<div class="buzz-list" style="justify-content:center">${g.buzz.map((b) => `<div>${esc(nameOf(b.pid))}</div>`).join('')}</div>`;
  L.innerHTML = `<div class="center"><div class="kicker fade-up">${esc(round.title)}${round.type === 'estimate' ? ' · 150 / 100 / 50 Punkte' : ` · ${round.points || 100} Punkte`}</div>
    <div class="glass q-card fade-up" style="margin-top:3vh"><div class="q">${esc(q.q)}</div>${body}
    <div class="row" style="justify-content:center;gap:4vh;margin-top:3vh"><div class="timer" id="tm"></div><div id="ac" style="font-size:2vh;opacity:.7"></div></div></div></div>`;
  let lastSec = -1;
  tick(() => {
    const G = c.S.game, tm = L.querySelector('#tm'), ac = L.querySelector('#ac'); if (!tm) return;
    if (G.state === 'open' && G.endsAt) { const s = Math.max(0, Math.ceil((G.endsAt - now()) / 1000)); tm.textContent = s; if (!G.startedAt0 || tm.dataset.e !== String(G.endsAt)) { tm.dataset.e = G.endsAt; tm.dataset.t = Math.max(1, G.endsAt - now()); } tm.style.setProperty('--pct', Math.max(0, Math.min(100, (G.endsAt - now()) / Number(tm.dataset.t) * 100)).toFixed(1) + '%'); tm.classList.toggle('low', s <= 5); if (s !== lastSec && s <= 5 && s > 0) chime('tick'); lastSec = s; } else tm.textContent = '';
    if (ac) ac.textContent = G.state === 'open' || G.state === 'closed' ? `${G.answerCount ?? 0} von ${S.participants.length} haben geantwortet` : '';
  }, 200);
}

// ---------- Urkunde nach der Siegerehrung: gross zeigen, an den Gewinner schicken, weiter ----------
let certTimer = null;
function certOverlay(c, winners) {
  const key = 'cert:' + c.S.evening.itemStartedAt + ':' + winners.map((w) => w.id).join();
  if (document.getElementById('certOv')?.dataset.k === key || certTimer?.k === key) return;
  clearTimeout(certTimer?.t); certTimer = { k: key, t: setTimeout(() => show(winners[0]), 9000) };
  async function show(w) {
    document.getElementById('certOv')?.remove();
    const { certificatePNG } = await import('./cert.js');
    const url = await certificatePNG(c.S, w.id);
    const ov = document.createElement('div'); ov.id = 'certOv'; ov.dataset.k = key; ov.className = 'cert-ov';
    ov.innerHTML = `<div class="cert-box glass">
      <img src="${url}" alt="Siegerurkunde">
      <div class="cert-side">
        <div class="kicker">Siegerurkunde</div><h2 class="title-m gold" style="margin:.5vh 0 2vh">${esc(w.name)}</h2>
        ${winners.length > 1 ? `<div class="row" style="gap:1vh;margin-bottom:2vh">${winners.map((x) => `<button class="cbtn ${x.id === w.id ? 'on' : ''}" data-w="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}
        <label style="font-size:2vh;opacity:.8">E-Mail-Adresse von ${esc(w.name)}</label>
        <input id="certMailTv" type="email" placeholder="name@beispiel.ch" autocomplete="off">
        <button class="cbtn gold" id="certSend">📩 Urkunde senden</button>
        <p id="certInfo" style="font-size:1.9vh;min-height:3em;opacity:.85"></p>
        <button class="cbtn" id="certNext">Weiter zum nächsten Programmpunkt ›</button>
      </div></div>`;
    document.body.appendChild(ov);
    ov.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => show(winners.find((x) => x.id === b.dataset.w))));
    const info = ov.querySelector('#certInfo'), inp = ov.querySelector('#certMailTv');
    setTimeout(() => inp.focus(), 300);
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') ov.querySelector('#certSend').click(); };
    ov.querySelector('#certSend').onclick = async () => {
      const to = inp.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { info.textContent = 'Bitte eine gültige E-Mail-Adresse eingeben.'; return; }
      const name = `Siegerurkunde-${w.name}.jpg`;
      const subject = 'Deine Siegerurkunde – Christmas Experience 2026 🏆';
      const body = `Herzlichen Glückwunsch, ${w.name}!\n\nDu hast die grosse Familien-Spielshow gewonnen. Im Anhang ist deine Siegerurkunde.\n\nFrohe Weihnachten!`;
      const blob = await (await fetch(url)).blob(); const file = new File([blob], name, { type: 'image/jpeg' });
      try { await navigator.clipboard?.writeText(to); } catch {}
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: subject, text: body }); info.textContent = `✅ Geteilt. Die Adresse ${to} ist kopiert – im Mail einfach einfügen.`; return; } catch (e) { if (e?.name === 'AbortError') { info.textContent = 'Abgebrochen.'; return; } }
      }
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      info.textContent = `✅ Mail an ${to} ist geöffnet. Die Urkunde liegt im Download-Ordner («${name}») – bitte ins Mail ziehen und senden.`;
    };
    ov.querySelector('#certNext').onclick = () => { ov.remove(); c.send('item:next'); };
  }
}

// 3D-Pokal (Blender-Video) liegt direkt im Body, damit «screen» das Schwarz wirklich ausblendet
function placeTrophy(L) {
  requestAnimationFrame(() => {
    const sl = L.querySelector('.trophy-slot'); if (!sl) return;
    let v = document.querySelector('.trophy3d-fixed');
    if (!v) {
      v = document.createElement('video'); v.className = 'trophy3d-fixed'; v.muted = true; v.loop = true; v.playsInline = true; v.src = 'media/fx/trophy.mp4';
      v.onerror = () => { v.remove(); sl.innerHTML = TROPHY_SVG; sl.classList.add('svg'); };
      document.body.appendChild(v); v.play().catch(() => {});
    }
    const r = sl.getBoundingClientRect(); Object.assign(v.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  });
}
