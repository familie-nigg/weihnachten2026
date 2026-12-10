// Smartphone-Modus: beitreten per QR-Code, private Missionen, Quiz, Schätzfragen, Buzzer, Tabu, Escape-Codes.
import { $, $$, esc, toast } from './ui.js';
import { store, connect, probeServer } from './net.js';
import { currentItem } from './engine.js';

export async function startPhone() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const room = q.get('r') || store.get('room'), pin = q.get('k') || store.get('pin');
  document.body.innerHTML = `<div class="phone" id="P"></div>`; const P = $('#P');
  const info = await probeServer();
  if (!info) { P.innerHTML = `<h1 class="gold">Christmas Experience</h1><div class="pcard"><p>${/github\.io$/.test(location.hostname) ? 'Auf der GitHub-Webseite können sich keine Handys verbinden. Dafür muss der Weihnachtsserver auf dem Laptop laufen (siehe Anleitung).' : 'Der Weihnachtsserver ist nicht erreichbar.'}</p><p style="opacity:.7;font-size:14px">Bitte mit dem gleichen WLAN wie der Laptop verbinden und den QR-Code auf dem Fernseher erneut scannen.</p><button class="pbtn" id="retry">Erneut versuchen</button></div>`; $('#retry').onclick = () => location.reload(); return; }
  if (room) store.set('room', room); if (pin) store.set('pin', pin);
  // Raum gewechselt (neuer Abend / neuer Server)? Dann altes Token verwerfen
  if (store.get('tokenRoom') && store.get('tokenRoom') !== info.room) { store.set('token', null); }
  if (!store.get('token')) return pickName(info, room, pin);
  run(info);

  async function pickName(info, room, pin) {
    if (!room || !pin || room !== info.room) { P.innerHTML = `<h1 class="gold">Christmas Experience</h1><div class="pcard"><p>Bitte den QR-Code auf dem Fernseher scannen.</p><label style="font-size:13px;opacity:.7">Oder PIN eingeben (Raum ${esc(info.room)}):</label><input class="f pin" id="pinIn" inputmode="numeric" maxlength="6" autocomplete="off" style="margin-top:8px"><button class="pbtn sel" id="pinGo" style="text-align:center">Weiter</button></div>`; $('#pinGo').onclick = () => { store.set('room', info.room); store.set('pin', $('#pinIn').value.trim()); pickName(info, info.room, $('#pinIn').value.trim()); }; return; }
    P.innerHTML = `<h1 class="gold">${esc(info.family)}</h1><p style="text-align:center;opacity:.7;margin:0">Wer bist du?</p><div class="pcard">${info.participants.map((p) => `<button class="pbtn" data-pid="${p.id}"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${p.color};margin-right:10px"></span>${esc(p.name)}${info.online?.players?.[p.id] ? ' <span style="opacity:.5;font-size:13px">(bereits verbunden)</span>' : ''}</button>`).join('')}</div>`;
    $$('[data-pid]').forEach((b) => (b.onclick = () => join(b.dataset.pid, false)));
    async function join(pid, force) {
      const r = await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room, pin, pid, force }) }).then((x) => x.json()).catch(() => ({ ok: false, error: 'Keine Verbindung' }));
      if (r.ok) { store.set('token', r.token); store.set('tokenRoom', info.room); store.set('pid', r.pid); run(info); return; }
      if (r.canForce && confirm(r.error + '\nAuf dieses Handy übernehmen?')) return join(pid, true);
      toast(r.error || 'Fehler');
    }
  }

  async function run(info) {
    const conn = await connect('player', { info });
    let S = null, me = null, lastKey = '', missionOpen = false, lastQ = '';
    conn.on((c) => {
      if (!c.state) return;
      if (c.state.removed) { conn.close?.(); store.set('token', null); P.innerHTML = `<h1 class="gold">Christmas Experience</h1><div class="pcard"><p>Der Gastgeber hat dieses Gerät nicht zugelassen.</p></div>`; return; }
      if (c.state.pending) { S = c.state; lastKey = ''; P.innerHTML = `<h1 class="gold">${esc(c.state.family || 'Christmas Experience')}</h1><div class="pcard" style="text-align:center"><p style="font-size:20px">Hallo ${esc(c.state.name)}!</p><p>Warte auf die Freigabe durch den Gastgeber …</p><p style="opacity:.6;font-size:14px">Der Gastgeber sieht deine Anfrage jetzt in der Regie und tippt auf «Zulassen».</p></div>`; return; }
      S = c.state; me = S.participants.find((p) => p.id === c.you?.pid);
      if (!me && c.status === 'online') { store.set('token', null); return pickName(info, store.get('room'), store.get('pin')); }
      draw(c);
    });
    // Token ungültig → Stream wird mit 403 abgelehnt
    setTimeout(() => { if (!S) { store.set('token', null); pickName(info, store.get('room'), store.get('pin')); } }, 6000);
    const send = async (t, p) => { const r = await conn.send(t, p); if (r && !r.ok) toast(r.error); return r; };

    function draw(c) {
      const it = currentItem(S); const g = S.game; const round = g.rounds[g.round]; const qq = round?.questions[g.q];
      const key = JSON.stringify([it?.id, S.evening.phase, g.round, g.q, g.state, g.tabooPlayer, g.myAnswer, g.buzz.length, g.answers, S.escape.stage, S.escape.showHint, S.missions.assigned[me.id], g.scores[me.id], g.teams, c.status, missionOpen]);
      if (key === lastKey) return; lastKey = key;
      const qk = g.round + ':' + g.q + ':' + g.state; if (qk !== lastQ && g.state === 'open') navigator.vibrate?.(60); lastQ = qk;
      const team = g.teams.on ? (g.teams.A.includes(me.id) ? g.teams.names.A : g.teams.B.includes(me.id) ? g.teams.names.B : '') : '';
      let body = '';
      const calm = it && ['fondue', 'film', 'prayer', 'songs', 'book', 'netflix', 'intro', 'apero', 'dessert'].includes(it.type);
      if (!it) body = `<div class="pcard" style="text-align:center"><p class="serif" style="font-size:20px">Willkommen, ${esc(me.name)}!</p><p style="opacity:.7">Du bist dabei. Der Abend beginnt bald – schau auf den Fernseher.</p></div>`;
      else if (it.type === 'gameshow') body = game(round, qq, g);
      else if (it.type === 'escape') body = escapeUI();
      else if (calm) body = `<div class="pcard" style="text-align:center;padding:40px 20px"><p class="serif gold" style="font-size:22px;margin:0">${esc(it.title)}</p><p style="opacity:.7;margin-top:14px">Das Handy wird gerade nicht gebraucht.<br>Leg es weg und geniesst den Moment.</p></div>`;
      else body = `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:20px;margin:0">${esc(it.title)}</p><p style="opacity:.7">${esc(it.subtitle)}</p></div>`;
      const mission = S.missions.assigned[me.id];
      const showMission = mission && it && !['fondue', 'prayer', 'songs', 'film', 'book'].includes(it.type);
      P.innerHTML = `<div class="ptop"><span><span class="dot ${c.status === 'online' ? '' : 'off'}" style="display:inline-block;margin-right:6px"></span>${esc(me.name)}${team ? ' · ' + esc(team) : ''}</span><span>${g.scores[me.id] || 0} Punkte</span></div>
        <h1 class="gold">Christmas Experience</h1>${body}
        ${showMission ? `<div class="pcard"><div class="secret" id="mis"><div class="k">Deine geheime Mission</div><div class="${missionOpen ? '' : 'blurred'}" style="margin-top:8px">${esc(mission)}</div>${missionOpen ? '' : '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700">Antippen zum Anzeigen</div>'}</div><p style="font-size:12px;opacity:.6;margin:10px 0 0">Niemandem zeigen! Antippen blendet wieder aus.</p></div>` : ''}`;
      $('#mis') && ($('#mis').onclick = () => { missionOpen = !missionOpen; lastKey = ''; draw(c); });
      bind(round, qq, g);
    }
    function timer(g) { return g.state === 'open' && g.endsAt ? `<div class="big-score" id="ptm" style="font-size:34px"></div>` : ''; }
    function game(round, qq, g) {
      if (g.state === 'final') return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:24px">Siegerehrung!</p><div class="big-score">${g.scores[me.id] || 0}</div><p style="opacity:.7">deine Punkte</p></div>`;
      if (!qq || g.state === 'idle') return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:20px;margin:0">${esc(round?.title || 'Spielshow')}</p><p style="opacity:.7">Gleich geht's los – schau auf den Fernseher.</p><div class="big-score">${g.scores[me.id] || 0}</div></div>`;
      const mine = g.myAnswer;
      if (round.type === 'quiz') {
        if (g.state === 'revealed') { const all = g.answers[g.round + ':' + g.q] || {}; const a = all[me.id]; return `<div class="pcard" style="text-align:center"><p style="font-size:22px">${a ? (a.value === qq.correct ? '✓ Richtig!' : '✗ Leider falsch') : 'Keine Antwort'}</p><p style="opacity:.7">Lösung: ${esc(qq.options[qq.correct])}</p></div>`; }
        return `<div class="pcard"><p style="font-size:18px;margin-top:0">${esc(qq.q)}</p>${timer(g)}${qq.options.map((o, i) => `<button class="pbtn ${mine === i ? 'sel' : ''}" data-ans="${i}" ${mine !== undefined || g.state !== 'open' ? 'disabled' : ''}><b style="margin-right:10px">${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}${mine !== undefined ? '<p style="text-align:center;opacity:.8">Antwort gespeichert ✓</p>' : g.state !== 'open' ? '<p style="text-align:center;opacity:.6">Warte auf den Start …</p>' : ''}</div>`;
      }
      if (round.type === 'estimate') {
        if (g.state === 'revealed') return `<div class="pcard" style="text-align:center"><p>Lösung: <b>${esc(qq.answer)} ${esc(qq.unit || '')}</b></p><p style="opacity:.7">Deine Schätzung: ${esc((g.answers[g.round + ':' + g.q] || {})[me.id]?.value ?? '—')}</p></div>`;
        return `<div class="pcard"><p style="font-size:18px;margin-top:0">${esc(qq.q)}</p>${timer(g)}${mine !== undefined ? `<p style="text-align:center">Deine Schätzung: <b>${esc(mine)}</b> ✓</p>` : g.state === 'open' ? `<input class="f pin" id="est" inputmode="decimal" placeholder="Zahl" style="letter-spacing:.1em"><button class="pbtn sel" id="estGo" style="text-align:center">Schätzung abgeben</button>` : '<p style="opacity:.6;text-align:center">Warte auf den Start …</p>'}</div>`;
      }
      if (round.type === 'buzzer') { const pos = g.buzz.findIndex((b) => b.pid === me.id); return `<div class="pcard" style="text-align:center"><p style="font-size:18px;margin-top:0">${esc(qq.q)}</p><button class="buzzer" id="bz" ${g.state !== 'open' || pos >= 0 ? 'disabled' : ''}>BUZZ</button><p>${pos >= 0 ? `Du bist Nr. ${pos + 1}!` : g.state === 'open' ? 'Drück so schnell du kannst!' : 'Warte auf den Start …'}</p></div>`; }
      if (round.type === 'taboo') {
        if (g.tabooPlayer === me.id && g.state !== 'revealed') return `<div class="pcard">${timer(g)}<div class="secret"><div class="k">Nur du siehst diese Karte · erkläre den Begriff</div><div class="serif" style="font-size:30px;margin:10px 0">${esc(qq.q)}</div><div class="k" style="margin-top:12px">Verboten</div><div>${(qq.taboo || []).map(esc).join(' · ')}</div></div></div>`;
        return `<div class="pcard" style="text-align:center"><p style="font-size:18px">${g.tabooPlayer ? `${esc(S.participants.find((p) => p.id === g.tabooPlayer)?.name)} erklärt – rate laut mit!` : 'Wer erklärt als Nächstes?'}</p></div>`;
      }
      return '';
    }
    function escapeUI() {
      const e = S.escape; if (e.stage < 0) return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:20px">Escape-Room</p><p style="opacity:.7">Gleich beginnt das erste Rätsel.</p></div>`;
      if (e.stage >= e.riddles.length) return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:24px">Geschafft!</p><p>Die Zeit läuft wieder.</p></div>`;
      const r = e.riddles[e.stage];
      return `<div class="pcard"><p style="opacity:.7;margin-top:0">Rätsel ${e.stage + 1} von ${e.riddles.length}</p><p class="serif" style="font-size:20px">${esc(r.title)}</p><p style="font-size:15px;line-height:1.5;opacity:.85">${esc(r.text)}</p>${r.hint ? `<p style="color:var(--gold2)"><i>Hinweis: ${esc(r.hint)}</i></p>` : ''}<input class="f pin" id="code" placeholder="Lösung" autocapitalize="characters" style="letter-spacing:.15em"><button class="pbtn sel" id="codeGo" style="text-align:center">Code prüfen</button></div>`;
    }
    function bind(round, qq, g) {
      $$('[data-ans]').forEach((b) => (b.onclick = () => { navigator.vibrate?.(30); send('answer', { value: +b.dataset.ans }); }));
      $('#estGo') && ($('#estGo').onclick = () => send('answer', { value: $('#est').value }));
      $('#bz') && ($('#bz').onclick = () => { navigator.vibrate?.(120); send('buzz'); });
      $('#codeGo') && ($('#codeGo').onclick = async () => { const r = await send('escape:try', { value: $('#code').value }); if (r?.ok) { toast(r.correct ? 'Richtig! 🔓' : 'Leider falsch'); navigator.vibrate?.(r.correct ? [50, 50, 50] : 200); } });
    }
    setInterval(() => { const el = $('#ptm'); if (el && S?.game.endsAt) el.textContent = Math.max(0, Math.ceil((S.game.endsAt - conn.now()) / 1000)) + ' s'; }, 250);
  }
}
