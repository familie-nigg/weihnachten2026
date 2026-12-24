// Smartphone-Modus: beitreten per QR-Code, private Missionen, Quiz, Schätzfragen, Buzzer, Tabu, Escape-Codes.
import { $, $$, esc, toast } from './ui.js';
import { store, connect, probeServer, relayParams } from './net.js';
import { PARTICIPANTS } from './defaults.js';
import { currentItem, isReader } from './engine.js';

export async function startPhone() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const room = q.get('r') || store.get('room'), pin = q.get('k') || store.get('pin');
  document.body.innerHTML = `<div class="phone" id="P"></div>`; const P = $('#P');
  const info = await probeServer();
  if (!info && relayParams().c) return relayStart();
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

  // GitHub-Webseite: Verbindung über Supabase (QR-Code enthält Kanal und Fingerabdruck der Regie)
  async function relayStart() {
    P.innerHTML = `<h1 class="gold">Christmas Experience</h1><div class="pcard" style="text-align:center"><p>Verbinde …</p></div>`;
    const conn = await connect('player');
    if (conn.pid) return run(null, conn);
    const COLORS = ['#D4AF70', '#E07A7A', '#7FB7A4', '#8FA8E0', '#D9A0E0', '#E8CB91'];
    P.innerHTML = `<h1 class="gold">Familie Nigg</h1><p style="text-align:center;opacity:.7;margin:0">Wer bist du?</p><div class="pcard">${PARTICIPANTS.map((n, i) => `<button class="pbtn" data-pid="p${i + 1}"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${COLORS[i % 6]};margin-right:10px"></span>${esc(n)}</button>`).join('')}</div>`;
    $$('[data-pid]').forEach((b) => (b.onclick = async () => { await conn.join(b.dataset.pid); run(null, conn); }));
  }

  async function run(info, pre) {
    const conn = pre || await connect('player', { info });
    let S = null, me = null, lastKey = '', lastQ = '';
    conn.on((c) => {
      if (!c.state) return;
      if (c.state.removed) { conn.close?.(); conn.reset?.(); store.set('token', null); P.innerHTML = `<h1 class="gold">Christmas Experience</h1><div class="pcard"><p>Der Gastgeber hat dieses Gerät nicht zugelassen.</p></div>`; return; }
      if (c.state.pending) { S = c.state; lastKey = ''; P.innerHTML = `<h1 class="gold">${esc(c.state.family || 'Christmas Experience')}</h1><div class="pcard" style="text-align:center"><p style="font-size:20px">Hallo ${esc(c.state.name)}!</p><p>Warte auf die Freigabe durch den Gastgeber …</p><p style="opacity:.6;font-size:14px">Der Gastgeber sieht deine Anfrage jetzt in der Regie und tippt auf «Zulassen».</p></div>`; return; }
      S = c.state; me = S.participants.find((p) => p.id === c.you?.pid);
      if (!me && c.status === 'online') { if (conn.mode === 'relay') return; store.set('token', null); return pickName(info, store.get('room'), store.get('pin')); }
      draw(c);
    });
    // Token ungültig → Stream wird mit 403 abgelehnt
    if (conn.mode !== 'relay') setTimeout(() => { if (!S) { store.set('token', null); pickName(info, store.get('room'), store.get('pin')); } }, 6000);
    else setTimeout(() => { if (!S) P.innerHTML = `<h1 class="gold">Christmas Experience</h1><div class="pcard" style="text-align:center"><p>Die Regie ist gerade nicht erreichbar.</p><p style="opacity:.7;font-size:14px">Ist die Regie auf dem Laptop geöffnet? Es verbindet sich automatisch, sobald sie da ist.</p></div>`; }, 8000);
    const send = async (t, p) => { const r = await conn.send(t, p); if (r && !r.ok) toast(r.error); return r; };

    const nameOf = (pid) => S.participants.find((p) => p.id === pid)?.name || '?';
    let missionOpen2 = -1, certMsg = '';
    let lastC = null, lastIk = '', reader = null;
    // Vorlese-Ansicht: grosse Schrift, der Fernseher blättert mit
    function readView() {
      const mama = isReader(me), b = S.book, n = b.pages.length, i = S.bookPage, p = b.pages[i]; let fs = +store.get('readSize') || 23; const go = (x) => { navigator.vibrate?.(20); send('book:page', { page: x }); };
      P.innerHTML = `<div class="read"><div class="rtop"><button id="rx">Schliessen</button><span>${i < 0 ? '' : `Seite ${i + 1} von ${n}`}</span><span><button id="rm" aria-label="Schrift kleiner">A−</button><button id="rp" aria-label="Schrift grösser">A+</button></span></div><div class="rbar"><i style="width:${((i + 1) / n) * 100}%"></i></div>
        <div class="rtext" id="rt" style="font-size:${fs}px">${p ? `${!mama && /^bg\//.test(p.image || '') ? `<img class="rimg" src="media/${esc(p.image)}" alt="">` : ''}${p.cont ? `<small>${esc(p.title)}</small>` : `<h2>${esc(p.title)}</h2>`}${esc(p.text).split('\n').map((x) => `<p>${x}</p>`).join('')}` : `<h2 style="margin-top:12vh;text-align:center">${esc(b.title)}</h2><p style="text-align:center;font-size:18px;opacity:.75">${mama ? 'Du liest heute vor. Tippe auf «Buch öffnen», wenn alle bereit sind. Der Fernseher und alle Handys blättern automatisch mit.' : 'Mama liest vor. Hier kannst du mitlesen, es blättert automatisch um.'}</p>`}</div>
        ${mama ? `<div class="rnav"><button id="rb" ${i < 0 ? 'disabled' : ''}>‹ Zurück</button><button id="rn" class="go" ${i >= n - 1 ? 'disabled' : ''}>${i < 0 ? 'Buch öffnen ›' : i >= n - 1 ? 'Ende 🕯️' : 'Umblättern ›'}</button></div>` : '<div class="rfoot">📖 Mama blättert um</div>'}</div>`;
      $('#rx').onclick = () => { reader = false; lastKey = ''; draw(lastC); }; if (mama) $('#rb').onclick = () => go(S.bookPage - 1); if (mama) $('#rn').onclick = (e) => { e.currentTarget.disabled = true; setTimeout(() => { const x = $('#rn'); if (x && S.bookPage < n - 1) x.disabled = false; }, 1500); go(S.bookPage + 1); };
      const sz = (d) => { fs = Math.max(17, Math.min(38, fs + d)); store.set('readSize', fs); $('#rt').style.fontSize = fs + 'px'; }; $('#rm').onclick = () => sz(-2); $('#rp').onclick = () => sz(2);
    }
    function draw(c) {
      lastC = c; const it = currentItem(S); const g = S.game; const round = g.rounds[g.round];
      const spinEnd = it?.type === 'gifts' && S.gifts.spin ? S.gifts.spin.at + S.gifts.spin.dur + 600 : 0; if (spinEnd > conn.now()) setTimeout(() => draw(lastC), spinEnd - conn.now() + 100);
      const key = JSON.stringify([spinEnd > conn.now(), it?.type === 'film' && [S.movie?.node, S.movie?.awaitChoice, S.movie?.votes?.[me.id], S.movie?.picked], it?.id, reader, it?.type === 'book' && S.bookPage, S.evening.phase, g.round, g.q, g.state, g.finalStep, certMsg, g.myAnswer, g.buzz.length, g.answers, g.mil, g.bz && [g.bz.state, g.bz.n, g.bz.pid, g.bz.locked.join(), g.bz.last?.ev], g.taboo && [g.taboo.state, g.taboo.explainer, g.taboo.card, g.taboo.turnPts], g.five && [g.five.n, g.five.pid, g.five.state], g.rounds[g.round]?.questions.filter(Boolean).length, g.correctPick, S.escape.started, S.escape.solvedAt, S.missions.assigned[me.id], S.missions.self, g.scores[me.id], g.teams, c.status, missionOpen2, g.finalStep]);
      if (key === lastKey) return; lastKey = key;
      const qk = g.round + ':' + g.q + ':' + g.state; const ik = [it?.id, g.round, g.q, g.state, g.bz?.n, g.bz?.state].join(':'); const keep = ik === lastIk ? [...P.querySelectorAll('input[id]:not([type=checkbox])')].map((e) => ({ id: e.id, v: e.value, f: document.activeElement === e })) : []; lastIk = ik; // angefangene Eingaben überleben ein Neuzeichnen if (qk !== lastQ && g.state === 'open') navigator.vibrate?.(60); lastQ = qk;
      const team = g.teams.on ? (g.teams.A.includes(me.id) ? g.teams.names.A : g.teams.B.includes(me.id) ? g.teams.names.B : '') : '';
      let body = '';
      if (it?.type === 'book' && S.book?.pages?.length) { if (reader == null) reader = true; if (reader) return readView(); } else reader = null;
      const calm = it && ['fondue', 'film', 'prayer', 'songs', 'book', 'netflix', 'intro', 'apero', 'dessert'].includes(it.type);
      if (!it) body = `<div class="pcard" style="text-align:center"><p class="serif" style="font-size:20px">Willkommen, ${esc(me.name)}!</p><p style="opacity:.7">Du bist dabei. Der Abend beginnt bald – schau auf den Fernseher.</p></div>`;
      else if (it.type === 'gameshow') body = game(round, g);
      else if (it.type === 'escape') body = `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:20px">Escape-Room</p><p style="opacity:.75">${S.escape.solvedAt ? 'Geschafft! Der Koffer ist offen.' : 'Gespielt wird gemeinsam am Fernseher. Schaut genau hin, diskutiert – und klickt euch durch die Hütte.'}</p></div>`;
      else if (it.type === 'gifts') body = `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:22px">Bescherung</p><p style="opacity:.75">Das Glücksrad am Fernseher entscheidet, wer auspackt.${S.gifts.order.includes(me.id) && !(S.gifts.spin?.pid === me.id && conn.now() < S.gifts.spin.at + S.gifts.spin.dur + 500) ? '<br><b>Du bist dran gewesen – Frohe Weihnachten!</b>' : ''}${S.gifts.spin?.pid?.startsWith('g:') && conn.now() > S.gifts.spin.at + S.gifts.spin.dur + 500 && conn.now() - S.gifts.spin.at < 60000 ? '<br><b>Gemeinsames Geschenk – packt zusammen aus!</b>' : ''}</p></div>`;
      else if (it.type === 'film' && S.movie?.awaitChoice && S.story?.nodes[S.movie.node]?.choice) {
        const ch = S.story.nodes[S.movie.node].choice, my = S.movie.votes?.[me.id];
        body = S.movie.picked != null ? `<div class="pcard" style="text-align:center"><p style="opacity:.7;margin:0">Entschieden!</p><p class="serif gold" style="font-size:22px">${esc(ch.options[S.movie.picked].label)}</p><p style="opacity:.7">Schau auf den Fernseher.</p></div>`
          : `<div class="pcard"><p class="serif gold" style="font-size:21px;margin-top:0;text-align:center">${esc(ch.question)}</p>${ch.options.map((o, i) => `<button class="pbtn ${my === i ? 'sel' : ''}" data-mv="${i}" style="padding:22px 16px;font-size:17px"><b style="margin-right:10px">${'AB'[i]}</b>${esc(o.label)}</button>`).join('')}<p style="text-align:center;opacity:.7;font-size:14px;margin-bottom:0">${my != null ? 'Gespeichert ✓ – du kannst dich noch umentscheiden.' : 'Stimm ab! Die Mehrheit entscheidet.'}</p></div>`;
      }
      else if (calm) body = `<div class="pcard" style="text-align:center;padding:40px 20px"><p class="serif gold" style="font-size:22px;margin:0">${esc(it.title)}</p><p style="opacity:.7;margin-top:14px">Das Handy wird gerade nicht gebraucht.<br>Leg es weg und geniesst den Moment.</p>${it.type === 'book' ? '<button class="pbtn" id="readGo" style="text-align:center;margin-top:22px">📖 ' + (isReader(me) ? 'Ich lese vor' : 'Mitlesen') + '</button>' : ''}</div>`;
      else body = `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:20px;margin:0">${esc(it.title)}</p><p style="opacity:.7">${esc(it.subtitle)}</p></div>`;
      const ms = S.missions.assigned[me.id]; const mine = Array.isArray(ms) ? ms : ms ? [ms] : [];
      const self = S.missions.self?.[me.id] || [];
      const showMission = mine.length && it && !['fondue', 'prayer', 'songs', 'film', 'book', 'reveal', 'gifts'].includes(it.type);
      const mt = (m) => String(m).split('|').pop().trim(), mc = (m) => (String(m).includes('|') ? String(m).split('|')[0].trim() : '');
      P.innerHTML = `<div class="ptop"><span><span class="dot ${c.status === 'online' ? '' : 'off'}" style="display:inline-block;margin-right:6px"></span>${esc(me.name)}${team ? ' · ' + esc(team) : ''}</span><span>${g.scores[me.id] || 0} Punkte</span></div>
        <h1 class="gold">Christmas Experience</h1>${body}
        ${showMission ? `<div class="pcard"><div class="k" style="font-size:12px;letter-spacing:.15em;opacity:.7">DEINE 3 GEHEIMEN MISSIONEN</div>${mine.map((m, i) => `<div class="secret mrow" data-mis="${i}"><div class="${missionOpen2 === i ? '' : 'blurred'}"><small>${esc(mc(m))}</small><br>${esc(mt(m))}</div>${missionOpen2 === i ? `<label class="mself"><input type="checkbox" data-self="${i}" ${self[i] ? 'checked' : ''}> erledigt (nur für dich)</label>` : `<div class="tapcover">Mission ${i + 1} · antippen</div>`}</div>`).join('')}<p style="font-size:12px;opacity:.6;margin:10px 0 0">Niemandem zeigen! Erneut antippen blendet aus.</p></div>` : ''}`;
      $$('[data-mis]').forEach((el) => (el.onclick = (e) => { if (e.target.closest('label')) return; const i = +el.dataset.mis; missionOpen2 = missionOpen2 === i ? -1 : i; lastKey = ''; draw(c); }));
      $$('[data-self]').forEach((cb) => (cb.onchange = () => send('missions:self', { i: +cb.dataset.self, done: cb.checked })));
      bind(round, g); const rg = $('#readGo'); if (rg) rg.onclick = () => { reader = true; lastKey = ''; draw(c); };
      for (const k of keep) { const e = document.getElementById(k.id); if (e && k.v) e.value = k.v; if (e && k.f) { e.focus(); try { e.setSelectionRange(e.value.length, e.value.length); } catch {} } }
      $$('[data-mv]').forEach((b) => (b.onclick = () => { navigator.vibrate?.(40); send('movie:vote', { option: +b.dataset.mv }); }));
      const cs = $('#certShare'); if (cs) cs.onclick = async () => {
        cs.disabled = true; $('#certMsg').textContent = 'Urkunde wird erstellt …';
        const { certificatePNG } = await import('./cert.js'); const url = await certificatePNG(S, me.id);
        const blob = await (await fetch(url)).blob(); const file = new File([blob], `Siegerurkunde-${me.name}.jpg`, { type: 'image/jpeg' });
        try {
          if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Meine Siegerurkunde', text: 'Ich habe die Familien-Spielshow gewonnen! 🏆' }); certMsg = '✅ Geteilt!'; }
          else { const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); certMsg = '✅ Urkunde heruntergeladen.'; }
        } catch { certMsg = ''; }
        cs.disabled = false; lastKey = ''; draw(lastC);
      };
      const cg = $('#certGo'); if (cg) cg.onclick = async () => {
        const email = $('#certMail').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) { $('#certMsg').textContent = 'Bitte eine gültige E-Mail-Adresse eingeben.'; return; }
        cg.disabled = true; $('#certMsg').textContent = 'Urkunde wird erstellt und verschickt …';
        const { certificatePNG } = await import('./cert.js');
        const png = await certificatePNG(S, me.id);
        const r = await fetch('/api/cert-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: store.get('token'), email, png }) }).then((x) => x.json()).catch(() => ({ ok: false, error: 'Keine Verbindung' }));
        certMsg = r.ok ? `✅ Gesendet an ${r.to} – schau in dein Postfach!` : '⚠️ ' + (r.error || 'Fehler'); lastKey = ''; draw(lastC);
      };
    }
    function timer(g) { return g.state === 'open' && g.endsAt ? `<div class="big-score" id="ptm" style="font-size:34px"></div>` : ''; }
    function game(round, g) {
      if (g.state === 'final') {
        const best = Math.max(...S.participants.map((x) => g.scores[x.id] || 0)); const won = (g.finalStep ?? 0) >= S.participants.length && best > 0 && (g.scores[me.id] || 0) === best;
        return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:24px">${won ? '🏆 Gewonnen!' : 'Siegerehrung!'}</p><div class="big-score">${g.scores[me.id] || 0}</div><p style="opacity:.7">deine Punkte</p></div>`
          + (won ? `<div class="pcard"><p class="serif gold" style="font-size:19px;margin:0 0 6px;text-align:center;letter-spacing:.02em">Deine Siegerurkunde</p><p style="opacity:.75;margin:0 0 12px;font-size:14px">${conn.mode === 'relay' ? 'Schick sie dir per Mail, WhatsApp oder speichere sie in deinen Fotos.' : 'Gib deine E-Mail-Adresse ein – die Urkunde kommt direkt in dein Postfach.'}</p>
            ${conn.mode === 'relay' ? `<button class="pbtn sel" id="certShare" style="text-align:center">📤 Urkunde teilen / speichern</button>` : `<input class="f" id="certMail" type="email" inputmode="email" autocomplete="email" placeholder="name@beispiel.ch" maxlength="120" style="width:100%;box-sizing:border-box">
            <button class="pbtn sel" id="certGo" style="text-align:center;margin-top:10px">📩 Urkunde senden</button>`}<p id="certMsg" style="font-size:14px;min-height:1.2em;margin:8px 0 0">${esc(certMsg)}</p></div>` : '');
      }
      const idle = `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:20px;margin:0">${esc(round?.title || 'Spielshow')}</p><p style="opacity:.7">Schau auf den Fernseher.</p><div class="big-score">${g.scores[me.id] || 0}</div></div>`;
      if (!round) return idle;
      if (round.type === 'millionaire') {
        const m = g.mil; if (!m) return idle; const q = round.questions[m.qi] || {};
        if (m.auto) {
          const card = (t, sub, cls = '') => `<div class="pcard" style="text-align:center"><p class="serif gold ${cls}" style="font-size:24px;margin:6px 0">${t}</p><p style="opacity:.75">${sub}</p></div>`;
          if (m.state === 'intro') return card('Wer wird Weihnachtsmillionär?', 'Alle spielen mit! Gleich kommt Frage 1 von 10.');
          if (m.state === 'done') return card('Geschafft! 🎉', `Du hattest ${m.myHits || 0} von 10 Fragen richtig.`);
          const head = `<p style="opacity:.7;margin:0">Frage ${m.level + 1} von 10</p>`;
          if (m.state === 'reading') return `<div class="pcard">${head}<p style="font-size:18px">${esc(q.q || '')}</p><p style="text-align:center;opacity:.75">🎙️ Hör gut zu – gleich kannst du antworten!</p></div>`;
          if (m.state === 'open') {
            if (m.mine !== undefined) return `<div class="pcard" style="text-align:center">${head}<p class="serif gold" style="font-size:22px">Eingeloggt: ${'ABCD'[m.mine]}</p><p style="opacity:.7">Warte auf die Auflösung …</p></div>`;
            return `<div class="pcard">${head}<p style="font-size:18px">${esc(q.q || '')}</p>${(q.options || []).map((o, i) => `<button class="pbtn" data-mila="${i}"><b style="margin-right:10px">${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}<div class="big-score" id="ptmM" style="font-size:30px"></div></div>`;
          }
          const right = m.mine !== undefined && m.mine === q.correct;
          const sol = `${'ABCD'[q.correct]}: ${esc((q.options || [])[q.correct] || '')}`;
          if (m.mine === undefined) return card('Keine Antwort', `Richtig war ${sol}`);
          return right ? `<div class="pcard" style="text-align:center;background:rgba(40,160,90,.25)">${head}<p class="serif" style="font-size:34px;margin:10px 0">✓ Richtig!</p><p style="opacity:.8">${sol}</p></div>`
            : `<div class="pcard" style="text-align:center;background:rgba(190,50,50,.22)">${head}<p class="serif" style="font-size:30px;margin:10px 0">✗ Leider falsch</p><p style="opacity:.8">Richtig war ${sol}</p></div>`;
        }
        if (m.pid === me.id) {
          if (m.state !== 'ask') return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:22px">${m.state === 'locked' ? 'Eingeloggt!' : m.state === 'right' ? 'Richtig! 🎉' : m.state === 'wrong' ? 'Leider falsch' : m.state === 'won' ? 'Weihnachtsmillionär! 🏆' : 'Ausgestiegen'}</p><p style="opacity:.7">Stufe ${m.level} · schau auf den Fernseher</p></div>`;
          return `<div class="pcard"><p style="opacity:.7;margin:0">Du bist im Kandidatenstuhl · Stufe ${m.level + 1}</p><p style="font-size:18px">${esc(q.q)}</p>${(q.options || []).map((o, i) => m.hidden.includes(i) ? '' : `<button class="pbtn" data-mil="${i}"><b style="margin-right:10px">${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}
            <div class="jrow">${m.jokers.fifty ? '<button class="pbtn sm" data-jk="fifty">50:50</button>' : ''}${m.jokers.family ? '<button class="pbtn sm" data-jk="family">Familie</button>' : ''}${m.jokers.swap ? '<button class="pbtn sm" data-jk="swap">Tauschen</button>' : ''}</div>${m.level > 0 ? `<button class="pbtn sm" id="milStop" style="text-align:center">Aussteigen mit ${round.ladder[m.level - 1]} Punkten</button>` : ''}</div>`;
        }
        if (m.poll && conn.now() < m.poll.endsAt) return `<div class="pcard"><p class="serif gold" style="margin-top:0">Familienjoker für ${esc(nameOf(m.pid))}</p><p style="font-size:17px">${esc(q.q)}</p>${m.poll.mine !== undefined ? '<p style="text-align:center">Stimme abgegeben ✓</p>' : (q.options || []).map((o, i) => m.hidden.includes(i) ? '' : `<button class="pbtn" data-vote="${i}"><b style="margin-right:10px">${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}</div>`;
        return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:20px">${esc(nameOf(m.pid))} spielt</p><p style="opacity:.7">Fiebere mit – beim Familienjoker darfst du abstimmen.</p></div>`;
      }
      if (round.type === 'buzz') {
        const b = g.bz; if (!b) return idle; const q = round.questions[b.qi] || {}; const head = `<p style="opacity:.7;margin:0">Buzzer-Bibelquiz · Frage ${b.n} von ${round.plan || 6}</p>`;
        if (b.state === 'intro') return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:24px">Buzzer-Bibelquiz</p><p>Wer zuerst drückt, muss am Handy antworten. Richtig: +${round.points || 100}, falsch oder zu langsam: −${round.minus || 50}. Tippfehler sind egal.</p></div>`;
        if (b.state === 'done') return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:24px">Runde geschafft! 🎉</p></div>`;
        const qtxt = `<p style="font-size:18px">${esc(q.q || '')}</p>`;
        if (b.state === 'reading') return `<div class="pcard">${head}${qtxt}<p style="text-align:center;opacity:.75">Gleich ist der Buzzer frei …</p></div>`;
        if (b.state === 'open') {
          const out = b.locked.includes(me.id); const fb = b.last && b.last.pid === me.id && ['wrong', 'late'].includes(b.last.kind) ? `<p style="color:#ff8a8a;text-align:center">✗ ${b.last.kind === 'late' ? 'Zu spät' : 'Leider falsch'} · −${round.minus || 50}</p>` : '';
          return `<div class="pcard" style="text-align:center">${head}${qtxt}${fb}${out ? '<p style="opacity:.75">Du bist bei dieser Frage raus.</p>' : '<button class="buzzer" id="bzz">BUZZER</button>'}</div>`;
        }
        if (b.state === 'answering') {
          if (b.pid !== me.id) return `<div class="pcard" style="text-align:center">${head}${qtxt}<p>🔔 <b>${esc(nameOf(b.pid))}</b> hat gebuzzert und antwortet …</p></div>`;
          return `<div class="pcard">${head}${qtxt}<p class="serif gold" style="text-align:center;font-size:22px">Du bist dran! Deine Antwort:</p><input class="f" id="bzA" autocomplete="off" autocapitalize="sentences" placeholder="Antwort eintippen"><button class="pbtn" id="bzSend" style="margin-top:10px">Antwort senden</button><div class="big-score" id="bzT" style="font-size:30px"></div></div>`;
        }
        const sol = q.options ? esc(q.options[q.correct]) : '';
        const mine = b.last?.pid === me.id;
        return `<div class="pcard" style="text-align:center">${head}${b.last?.kind === 'right' ? (mine ? `<p class="serif" style="font-size:30px;color:#7fe0a0">✓ Richtig! +${round.points || 100}</p>` : `<p>✓ ${esc(nameOf(b.last.pid))} hatte recht.</p>`) : ''}<p>Lösung: <b>${sol}</b></p></div>`;
      }
      if (round.type === 'taboo') {
        const tb = g.taboo; if (!tb) return idle; const card = round.questions[tb.card];
        if (tb.state === 'ready' && tb.explainer === me.id) return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:26px;margin:6px 0">Du bist dran!</p><p>Stell dich vor die anderen. Du hast 60 Sekunden, um möglichst viele Begriffe zu erklären – ohne die verbotenen Wörter.</p><button class="buzzer" id="tbGo" style="background:radial-gradient(circle at 35% 30%,#7fe0a0,#1d7a44);font-size:26px">▶ Start</button></div>`;
        if (tb.state === 'run' && tb.explainer === me.id && card?.taboo) return `<div class="pcard"><div class="big-score" id="ptm2" style="font-size:34px"></div><div class="secret"><div class="k">Nur du siehst diese Karte · erkläre den Begriff</div><div class="serif" style="font-size:32px;margin:10px 0">${esc(card.q)}</div><div class="k" style="margin-top:12px">Verbotene Wörter</div><div style="font-size:18px">${card.taboo.map(esc).join(' · ')}</div></div><div style="display:flex;gap:10px;margin-top:14px"><button class="pbtn" id="tbOk" style="flex:1;background:#1d7a44;font-size:20px">✓ Geschafft</button><button class="pbtn" id="tbNo" style="flex:1;background:#7a2a2a;font-size:20px">✗ Nicht geschafft</button></div><p style="opacity:.6;font-size:13px;text-align:center">${tb.turnPts} erraten</p></div>`;
        const myTeam = g.teams.A.includes(me.id) ? 'A' : 'B';
        return `<div class="pcard" style="text-align:center"><p style="font-size:18px">${tb.state === 'run' ? (tb.team === myTeam ? `${esc(nameOf(tb.explainer))} erklärt – <b>rate laut!</b>` : `Team ${esc(g.teams.names[tb.team])} ist dran – pass auf, dass keine verbotenen Wörter fallen!`) : (tb.state === 'ready' ? `${esc(nameOf(tb.explainer))} ist gleich dran …` : tb.state === 'done' ? 'Tabu ist vorbei!' : 'Gleich geht es weiter.')}</p></div>`;
      }
      if (round.type === 'fivesec' && g.five?.auto) { const f = g.five; if (!f.pid || f.state === 'idle') return idle;
        if (f.state === 'done') return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:22px">Geschafft! 🎉</p></div>`;
        if (f.state === 'ready') return f.pid === me.id ? `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:24px">Du bist dran!</p><p>Wenn du Start drückst, erscheint die Aufgabe auf dem Fernseher – und du hast 5 Sekunden!</p><button class="buzzer" id="fvGo" style="background:radial-gradient(circle at 35% 30%,#7fe0a0,#1d7a44);font-size:26px">▶ Start</button></div>` : `<div class="pcard" style="text-align:center"><p>${esc(nameOf(f.pid))} ist gleich dran …</p></div>`;
        if (f.state === 'run') return `<div class="pcard" style="text-align:center"><p class="serif" style="font-size:26px">${f.pid === me.id ? 'LOS! Schau auf den Fernseher!' : esc(nameOf(f.pid)) + ' legt los!'}</p></div>`;
        if (f.state === 'vote') return f.pid === me.id ? `<div class="pcard" style="text-align:center"><p>Die anderen stimmen ab, ob es gereicht hat …</p></div>` : `<div class="pcard" style="text-align:center"><p style="font-size:18px">Hat ${esc(nameOf(f.pid))} es geschafft?</p><div style="display:flex;gap:12px"><button class="pbtn" data-fv="1" style="flex:1;font-size:40px;background:#1d7a44">👍</button><button class="pbtn" data-fv="0" style="flex:1;font-size:40px;background:#7a2a2a">👎</button></div></div>`;
        return `<div class="pcard" style="text-align:center"><p class="serif" style="font-size:28px">${f.ok ? '✓ Geschafft!' : '✗ Nicht geschafft'}</p></div>`;
      }
      if (round.type === 'fivesec') { const f = g.five; if (!f || !f.pid) return idle; return `<div class="pcard" style="text-align:center"><p class="serif gold" style="font-size:22px">${f.pid === me.id ? 'Du bist dran!' : esc(nameOf(f.pid)) + ' ist dran'}</p><p style="opacity:.7">Aufgabe und Countdown stehen auf dem Fernseher.</p></div>`; }
      const qq = round.questions[g.q];
      if (!qq || g.state === 'idle') return idle;
      const mine = g.myAnswer;
      if (round.type === 'quiz' && qq.free) {
        if (g.state === 'revealed') return `<div class="pcard" style="text-align:center"><p>Deine Antwort: <b>${esc(mine ?? '—')}</b></p><p style="opacity:.7">Der Gastgeber vergibt die Punkte.</p></div>`;
        return `<div class="pcard"><p style="font-size:18px;margin-top:0">${esc(qq.q)}</p>${timer(g)}${mine !== undefined ? `<p style="text-align:center">Gespeichert: <b>${esc(mine)}</b> ✓</p>` : g.state === 'open' ? `<input class="f" id="free" maxlength="80" placeholder="Deine Antwort"><button class="pbtn sel" id="freeGo" style="text-align:center">Abschicken</button>` : '<p style="opacity:.6;text-align:center">Warte auf den Start …</p>'}</div>`;
      }
      if (round.type === 'quiz') {
        const opts = qq.players ? S.participants.map((p) => p.name) : qq.options;
        if (g.state === 'revealed') { const correct = g.correctPick ?? qq.correct; return `<div class="pcard" style="text-align:center"><p style="font-size:22px">${mine !== undefined ? (mine === correct ? '✓ Richtig!' : '✗ Leider falsch') : 'Keine Antwort'}</p><p style="opacity:.7">Lösung: ${esc(opts[correct] ?? '')}</p>${qq.ref ? `<p class="gold">📖 ${esc(qq.ref)}</p>` : ''}</div>`; }
        return `<div class="pcard"><p style="font-size:18px;margin-top:0">${esc(qq.q)}</p>${timer(g)}${opts.map((o, i) => `<button class="pbtn ${mine === i ? 'sel' : ''}" data-ans="${i}" ${mine !== undefined || g.state !== 'open' ? 'disabled' : ''}><b style="margin-right:10px">${'ABCDEFGH'[i]}</b>${esc(o)}</button>`).join('')}${mine !== undefined ? '<p style="text-align:center;opacity:.8">Antwort gespeichert ✓</p>' : g.state !== 'open' ? '<p style="text-align:center;opacity:.6">Warte auf den Start …</p>' : ''}</div>`;
      }
      if (round.type === 'estimate') {
        if (g.state === 'revealed') return `<div class="pcard" style="text-align:center"><p>Lösung: <b>${esc(Number(qq.answer).toLocaleString('de-CH'))} ${esc(qq.unit || '')}</b></p><p style="opacity:.7">Deine Schätzung: ${esc(mine ?? '—')}</p></div>`;
        return `<div class="pcard"><p style="font-size:18px;margin-top:0">${esc(qq.q)}</p>${timer(g)}${mine !== undefined ? `<p style="text-align:center">Deine Schätzung: <b>${esc(mine)}</b> ✓</p>` : g.state === 'open' ? `<input class="f pin" id="est" inputmode="decimal" placeholder="Zahl" style="letter-spacing:.1em"><button class="pbtn sel" id="estGo" style="text-align:center">Schätzung abgeben</button>` : '<p style="opacity:.6;text-align:center">Warte auf den Start …</p>'}</div>`;
      }
      if (round.type === 'buzzer') { const pos = g.buzz.findIndex((b) => b.pid === me.id); return `<div class="pcard" style="text-align:center"><p style="font-size:18px;margin-top:0">${esc(qq.q)}</p><button class="buzzer" id="bz" ${g.state !== 'open' || pos >= 0 ? 'disabled' : ''}>BUZZ</button><p>${pos >= 0 ? `Du bist Nr. ${pos + 1}!` : g.state === 'open' ? 'Drück so schnell du kannst!' : 'Warte auf den Start …'}</p></div>`; }
      return idle;
    }
    function bind() {
      $$('[data-ans]').forEach((b) => (b.onclick = () => { navigator.vibrate?.(30); send('answer', { value: +b.dataset.ans }); }));
      $('#estGo') && ($('#estGo').onclick = () => send('answer', { value: $('#est').value }));
      $('#freeGo') && ($('#freeGo').onclick = () => send('answer', { value: $('#free').value }));
      $('#bz') && ($('#bz').onclick = () => { navigator.vibrate?.(120); send('buzz'); });
      $('#bzz') && ($('#bzz').onclick = () => { navigator.vibrate?.(150); $('#bzz').disabled = true; send('bz:buzz'); });
      if ($('#bzA')) { const go = () => { const v = $('#bzA').value.trim(); if (!v) return; $('#bzSend').disabled = true; send('bz:answer', { value: v }); }; $('#bzSend').onclick = go; $('#bzA').onkeydown = (e) => e.key === 'Enter' && go(); setTimeout(() => $('#bzA')?.focus(), 200);
        const el = $('#bzT'); const up = () => { if (!el.isConnected) return; el.textContent = Math.max(0, Math.ceil((S.game.bz.endsAt - conn.now()) / 1000)) + ' s'; setTimeout(up, 250); }; up(); }
      $('#fvGo') && ($('#fvGo').onclick = () => { navigator.vibrate?.(60); send('five:go'); });
      $$('[data-fv]').forEach((b) => (b.onclick = () => { $$('[data-fv]').forEach((x) => (x.disabled = true)); b.style.outline = '3px solid #fff'; send('five:vote', { ok: b.dataset.fv === '1' }); }));
      $('#tbGo') && ($('#tbGo').onclick = () => { navigator.vibrate?.(60); send('taboo:go'); });
      $('#tbOk') && ($('#tbOk').onclick = () => { navigator.vibrate?.(40); send('taboo:correct'); });
      $('#tbNo') && ($('#tbNo').onclick = () => { navigator.vibrate?.(40); send('taboo:skip'); });
      $$('[data-mila]').forEach((b) => (b.onclick = () => { $$('[data-mila]').forEach((x) => (x.disabled = true)); b.classList.add('sel'); navigator.vibrate?.(30); send('mil:answer', { value: +b.dataset.mila }); }));
      { const el = $('#ptmM'); const mm = S.game.mil; if (el && mm?.endsAt) { const up = () => { if (!el.isConnected) return; el.textContent = Math.max(0, Math.ceil((mm.endsAt - conn.now()) / 1000)); setTimeout(up, 250); }; up(); } }
      $$('[data-mil]').forEach((b) => (b.onclick = () => { if (confirm(`Antwort ${'ABCD'[+b.dataset.mil]} einloggen?`)) send('mil:answer', { value: +b.dataset.mil }); }));
      $$('[data-jk]').forEach((b) => (b.onclick = () => send('mil:joker', { kind: b.dataset.jk })));
      $$('[data-vote]').forEach((b) => (b.onclick = () => send('mil:vote', { value: +b.dataset.vote })));
      $('#milStop') && ($('#milStop').onclick = () => { if (confirm('Wirklich aussteigen?')) send('mil:stop'); });
    }
    setInterval(() => { const t2 = $('#ptm2'); if (t2 && S?.game.taboo) t2.textContent = Math.max(0, Math.ceil((S.game.taboo.endsAt - conn.now()) / 1000)) + ' s';
      if ($('[data-vote]') && S?.game.mil?.poll && conn.now() > S.game.mil.poll.endsAt && lastC) { lastKey = ''; draw(lastC); } }, 250);
    setInterval(() => { const el = $('#ptm'); if (el && S?.game.endsAt) el.textContent = Math.max(0, Math.ceil((S.game.endsAt - conn.now()) / 1000)) + ' s'; }, 250);
  }
}
