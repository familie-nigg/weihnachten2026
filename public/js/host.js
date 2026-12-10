// Host-Modus: professionelle Regiezentrale auf dem Laptop.
import { $, $$, esc, fmt, toast, joinUrl, TYPE_LABEL, zurichDate } from './ui.js';
import { qrSVG } from './qr.js';
import { mediaUrl, mediaExists, hostKey, store, logout, pbkdf2 } from './net.js';
import { currentItem } from './engine.js';
import { bell, speak, voices, unlockAudio } from './audio.js';
import { MUSIC_CATEGORIES } from './defaults.js';

export function startHost(conn) {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  let tab = q.get('tab') || 'live'; let S = null, O = null; const ctrlKey = { v: '' };
  document.body.innerHTML = `<div class="host">
    <header><h1 class="gold">CHRISTMAS EXPERIENCE 2026</h1><span class="muted">Regiezentrale</span><span class="sp"></span>
      <span id="conn" class="chip" style="font-size:12px"></span>
      <button class="hb" id="openTv">TV-Fenster öffnen</button>
      <span id="mainBtns"></span></header>
    <div class="grid">
      <div><div class="panel"><h2>Abendprogramm</h2><ul class="prog-list" id="prog"></ul></div></div>
      <div><div class="tabs" id="tabs"></div><div id="main"></div></div>
      <div><div class="panel" id="status"></div>
        <div class="panel"><h2>Musik</h2><div id="music"></div></div>
        <div class="panel"><h2>Moderator</h2><textarea class="f" id="sayTxt" placeholder="Text für die Moderatorstimme …"></textarea>
          <div class="row" style="margin-top:8px"><button class="hb gold" id="sayBtn">Sprechen</button><select class="f" id="sayQuick" style="flex:1"><option value="">Schnelltexte …</option>
          <option>Liebe Familie, bitte nehmt eure Plätze ein. Es geht gleich weiter!</option><option>Applaus für unsere Gewinner!</option><option>Achtung, Achtung – jetzt wird es spannend!</option><option>Frohe Weihnachten, liebe Familie Nigg!</option></select></div></div>
        <div class="panel"><h2>Effekte</h2><div class="row"><button class="hb" data-act="fx" data-p='{"name":"confetti"}'>Konfetti</button><button class="hb" data-act="fx" data-p='{"name":"fireworks"}'>Feuerwerk</button><button class="hb" data-act="fx" data-p='{"name":"reveal"}'>Goldener Glanz</button><button class="hb" data-act="fx" data-p='{"name":"trophy"}'>Trophäe</button></div></div>
      </div></div></div>`;

  const send = async (t, p) => { const r = await conn.send(t, p); if (r && !r.ok) toast(r.error || 'Fehler'); return r; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
    send(b.dataset.act, b.dataset.p ? JSON.parse(b.dataset.p) : undefined);
  });
  const B = (label, act, p, cls = '', extra = '') => `<button class="hb ${cls}" data-act="${act}" ${p !== undefined ? `data-p='${esc(JSON.stringify(p))}'` : ''} ${extra}>${label}</button>`;
  $('#openTv').onclick = () => { const k = hostKey(); window.open(`#/tv${k ? '?key=' + k : ''}`, 'xmas-tv'); };
  $('#sayBtn').onclick = () => { const t = $('#sayTxt').value.trim(); if (t) send('say', { text: t }); };
  $('#sayQuick').onchange = (e) => { if (e.target.value) { send('say', { text: e.target.value }); e.target.value = ''; } };

  const TABS = [['live', 'Regie'], ['prep', 'Vorbereitung'], ['content', 'Inhalte'], ['songs', 'Lieder & Timecodes'], ['film', 'Kinofilm 23:59'], ['musiclib', 'Musikbibliothek'], ['people', 'Teilnehmer'], ['settings', 'Einstellungen'], ['test', 'Testmodus']];
  const drawTabs = () => { $('#tabs').innerHTML = TABS.map(([k, l]) => `<button class="hb ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join(''); $$('#tabs [data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; drawTabs(); drawMain(true); })); };
  drawTabs();

  let lastReq = 0; conn.on((c) => { S = c.state; O = c.online; const nr = (S?.joinRequests || []).length; if (nr > lastReq) toast(`Beitrittsanfrage: ${S.joinRequests.at(-1).name} – bitte in der Regie prüfen`); lastReq = nr; drawHeader(c); drawProg(); drawStatus(c); drawMusic(); drawMain(false); });

  function drawHeader(c) {
    const st = c.mode === 'local' ? '<span class="warn">● Einzelgerätemodus (ohne Server)</span>' : c.status === 'online' ? '<span class="ok">● Server verbunden</span>' : '<span class="bad">● Verbindung wird wiederhergestellt …</span>';
    $('#conn').innerHTML = st;
    const e = S.evening;
    $('#mainBtns').innerHTML = e.phase === 'idle' || e.phase === 'finished' ? B('Weihnachtsabend starten', 'evening:start', undefined, 'gold', `data-confirm="Den Weihnachtsabend jetzt starten? Spielstände werden zurückgesetzt."`)
      : (e.phase === 'paused' ? B('▶ Fortsetzen', 'evening:resume', undefined, 'gold') : B('❚❚ Pause', 'evening:pause')) + ' ' + B('Nächster Punkt ›', 'item:next', undefined, 'gold') + ' ' + B('Beenden', 'evening:stop', undefined, 'red sm', 'data-confirm="Abend beenden und zur Startseite zurückkehren?"');
  }

  function drawProg() {
    const cur = S.evening.current;
    $('#prog').innerHTML = S.program.map((p, i) => `<li class="${p.status} ${i === cur ? 'active' : ''}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="tm">${esc(p.time)}</span><span class="t">${esc(p.title)}</span>
      <span class="acts">${B('▶', 'item:go', { index: i }, 'sm', 'title="Jetzt starten"')}${p.type !== 'gifts' ? B(p.status === 'skipped' ? '↺' : '⤼', 'item:skip', { index: i }, 'sm', 'title="Überspringen"') + B('↑', 'item:move', { index: i, dir: -1 }, 'sm') + B('↓', 'item:move', { index: i, dir: 1 }, 'sm') : ''}</span></li>`).join('');
  }

  function drawStatus(c) {
    const tvOk = S.tv.lastSeen && conn.now() - S.tv.lastSeen < 6000; const it = currentItem(S); const nx = S.program.find((p, i) => i > S.evening.current && p.status === 'pending');
    const base = S.settings.publicUrl || (c.info?.ips?.[0] ? `http://${c.info.ips[0]}:${c.info.port}` : location.origin);
    const ju = joinUrl(base, S.room.code, S.room.pin);
    $('#status').innerHTML = `<h2>Status</h2><div class="kv">
      <span>Aktuell</span><span>${it ? esc(it.title) : '—'}</span><span>Als Nächstes</span><span>${nx ? esc(nx.title) : '—'}</span>
      <span>Erledigt</span><span>${S.program.filter((p) => p.status === 'done').length} / ${S.program.length}</span>
      <span>TV</span><span>${tvOk ? `<span class="ok">verbunden</span>${S.tv.audioUnlocked ? '' : ' · <span class="warn">Ton noch nicht aktiviert</span>'}` : '<span class="bad">nicht verbunden</span>'}</span>
      <span>Medien</span><span>${S.tv.mediaDur ? `${S.tv.mediaPlaying ? '▶' : '❚❚'} ${fmt(S.tv.mediaTime)} / ${fmt(S.tv.mediaDur)}` : '—'}</span></div>
      <h3>Teilnehmer</h3>${S.participants.map((p) => `<div class="pl"><span class="sw" style="background:${p.color}"></span><span style="flex:1">${esc(p.name)}</span><span class="${O?.players?.[p.id] ? 'ok' : 'muted'}">${O?.players?.[p.id] ? '● online' : 'offline'}</span><b style="width:50px;text-align:right">${S.game.scores[p.id] || 0}</b></div>`).join('')}
      ${(S.joinRequests || []).length ? `<h3 class="warn">Beitrittsanfragen – bitte prüfen</h3>${S.joinRequests.map((r) => `<div class="pl" style="gap:8px"><span style="flex:1"><b>${esc(r.name)}</b> <span class="muted">· ${esc(r.device)}</span></span>${B('Zulassen', 'join:approve', { id: r.id }, 'sm gold')}${B('Ablehnen', 'join:deny', { id: r.id }, 'sm')}</div>`).join('')}<p class="muted" style="font-size:12px">Nur zulassen, wenn die Person gerade wirklich ihr Handy verbindet.</p>` : ''}
      ${(S.devices || []).length ? `<h3>Zugelassene Geräte</h3>${S.devices.map((r) => `<div class="pl" style="gap:8px"><span style="flex:1">${esc(r.name)} <span class="muted">· ${esc(r.device)}</span></span>${B('Entfernen', 'device:remove', { id: r.id }, 'sm', `data-confirm="Gerät von ${esc(r.name)} entfernen?"`)}</div>`).join('')}` : ''}
      ${conn.mode === 'server' ? `<h3>Beitreten</h3><div class="row" style="align-items:flex-start"><div style="width:110px">${qrSVG(ju)}</div><div style="flex:1;font-size:12px;word-break:break-all">Raum <b>${esc(S.room.code)}</b> · PIN <b>${esc(S.room.pin)}</b><br><span class="muted">${esc(ju)}</span><div style="margin-top:6px">${B('Neue PIN', 'room:newPin', undefined, 'sm', 'data-confirm="Neue PIN erzeugen? Bereits verbundene Handys bleiben verbunden, neue Geräte brauchen den neuen QR-Code."')}</div></div></div>` : '<p class="muted">Handys können nur im Server-Modus beitreten (siehe Anleitung). Alle Spiele funktionieren auch über die Regie-Eingabe.</p>'}`;
  }

  function drawMusic() {
    const m = S.music; const lib = S.library;
    $('#music').innerHTML = `<div style="font-size:13px;min-height:18px">${S.tv.musicTitle ? '♪ ' + esc(S.tv.musicTitle) : `<span class="muted">${lib.length ? 'Keine Wiedergabe' : 'Noch keine Musik importiert'}</span>`}${S.tv.musicBlocked ? ' <span class="warn">(TV: Ton aktivieren!)</span>' : ''}</div>
      <div class="prog" style="margin:6px 0"><i style="width:${S.tv.musicDur ? (S.tv.musicTime / S.tv.musicDur) * 100 : 0}%"></i></div>
      <div class="row">${B('⏮', 'music', { cmd: 'prev' }, 'sm')}${B(m.playing ? '❚❚' : '▶', 'music', { cmd: 'toggle' }, 'sm gold')}${B('⏭', 'music', { cmd: 'next' }, 'sm')}${B('Zufall', 'music', { cmd: 'shuffle' }, 'sm ' + (m.shuffle ? 'on' : ''))}${B('Wiederholen', 'music', { cmd: 'repeat' }, 'sm ' + (m.repeat ? 'on' : ''))}</div>
      <div class="row"><select class="f" id="mcat">${MUSIC_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === m.category ? 'selected' : ''}>${c.name} (${lib.filter((t) => t.cat === c.id).length})</option>`).join('')}</select></div>
      <div class="row"><span class="muted">Lautstärke</span><input type="range" id="mvol" min="0" max="1" step="0.05" value="${m.volume}" style="flex:1"></div>
      ${S.spotify[m.category] ? `<div class="row"><a class="hb sm" href="${esc(S.spotify[m.category])}" target="_blank" rel="noopener">Spotify-Playlist öffnen ↗</a><span class="muted">läuft extern, nicht über die App</span></div>` : ''}`;
    $('#mcat').onchange = (e) => send('music', { cmd: 'category', value: e.target.value });
    $('#mvol').onchange = (e) => send('music', { cmd: 'volume', value: +e.target.value });
  }

  // ---------- Hauptbereich ----------
  function drawMain(force) {
    if (tab === 'live') return drawLive(force);
    if (!force) { if (tab === 'prep' || tab === 'test') { const k = JSON.stringify([S.tv, O, S.evening.current]); if (k === ctrlKey.v) return; ctrlKey.v = k; } else return; }
    ctrlKey.v = '';
    ({ prep: drawPrep, content: drawContent, songs: drawSongs, film: drawFilmTab, musiclib: drawLib, people: drawPeople, settings: drawSettings, test: drawTest }[tab])();
  }

  function liveKey() { const it = currentItem(S); return JSON.stringify([it?.id, it?.status, S.evening.phase, S.evening.announceUntil > conn.now(), S.game, S.song, S.movie, S.selectedFilm, S.tv.netflix, S.bookPage, S.escape, S.missions, S.gifts, S.prayerShowVerse, O, S.tv.mediaTime | 0]); }
  function drawLive(force) {
    if (!force && document.activeElement?.matches('#main input, #main select, #main textarea')) return;
    const k = liveKey(); if (!force && k === ctrlKey.v) return; ctrlKey.v = k;
    const it = currentItem(S); const m = $('#main');
    if (!it) { m.innerHTML = `<div class="panel"><h2>Bereit</h2><p>Der Abend ist noch nicht gestartet. Auf dem TV läuft die Startseite mit Countdown.</p><div class="row">${B('Weihnachtsabend starten', 'evening:start', undefined, 'gold', 'data-confirm="Jetzt starten?"')}</div><p class="muted" style="margin-top:12px">Tipp: Im Tab «Testmodus» jeden Programmpunkt einzeln ausprobieren.</p></div>`; return; }
    const ann = S.evening.announceUntil > conn.now();
    let html = `<div class="now-card"><div class="lbl">Läuft · ${TYPE_LABEL[it.type]}</div><div class="ttl">${esc(it.title)}</div><div class="muted">${esc(it.subtitle)}</div>
      <div class="row" style="margin-top:12px">${ann ? B('Ankündigung überspringen', 'item:live') : B('Ankündigung wiederholen', 'item:replayIntro', undefined, 'sm')}${B('Nächster Programmpunkt ›', 'item:next', undefined, 'gold')}</div>
      <p class="muted" style="margin-top:8px">${it.auto ? 'Wechselt automatisch weiter, sobald das Medium zu Ende ist.' : 'Wartet auf deine Bestätigung – es wird nie automatisch unterbrochen.'}</p></div>`;
    html += `<div class="panel" style="margin-top:16px">${(LIVE[it.type] || (() => '<p class="muted">Keine besonderen Steuerungen. Musik rechts steuern.</p>'))(it)}</div>`;
    m.innerHTML = html; bindLive(it);
  }
  const nameOf = (pid) => S.participants.find((p) => p.id === pid)?.name || '?';
  const LIVE = {
    intro: () => `<h2>Intro</h2><p>${S.intro.video ? 'Importiertes Intro-Video wird abgespielt.' : 'Programmierte Kinosequenz (ca. 90 s) läuft – mit Glocken, Kamerafahrt, Namen, Titel und Begrüssung.'}</p><p class="muted">Überspringen = «Nächster Programmpunkt».</p>`,
    missions: () => `<h2>Missionen</h2><div class="row">${B('Neu verteilen', 'missions:deal', undefined, '', 'data-confirm="Alle Missionen neu verteilen?"')}</div>
      <h3>Zuteilung (nur für dich sichtbar)</h3>${S.participants.map((p) => `<div class="pl"><b style="width:80px">${esc(p.name)}</b><span style="flex:1">${esc(S.missions.assigned[p.id] || '—')}</span><span class="${O?.players?.[p.id] ? 'ok' : 'muted'}">${O?.players?.[p.id] ? 'Handy ✓' : 'kein Handy'}</span></div>`).join('')}
      <p class="muted">Wer kein Handy hat: Mission diskret vorlesen oder aufschreiben.</p>`,
    netflix: () => { const f = S.films[S.selectedFilm]; return `<h2>Netflix-Film</h2><div class="row">${S.films.map((x, i) => B(esc(x.title), 'film:select', { index: i }, i === S.selectedFilm ? 'on' : '')).join('')}</div>
      ${f ? `<div class="row" style="margin-top:12px"><a class="hb gold" href="${esc(f.url)}" target="_blank" rel="noopener">Auf Netflix öffnen ↗</a>${B('Film läuft – Musik aus', 'film:started')}</div><p class="muted">Der Film läuft direkt in Netflix (TV-App oder Browser). Die App steuert Netflix nicht. Nach dem Film hier «Nächster Programmpunkt» drücken.</p>` : '<p class="muted">Film auswählen – wird auf dem TV hervorgehoben.</p>'}`; },
    apero: () => '<h2>Apéro</h2><p>Gemütliche Weihnachtswelt mit Musik («Modern Christmas»). Kategorie rechts anpassbar.</p>',
    fondue: () => '<h2>Fondue Chinoise</h2><p>Kaminwelt «En Guete» – keine Fragen, keine Aufgaben, kein Moderator. Bleibt aktiv, bis du weiterdrückst.</p>',
    dessert: () => '<h2>Dessert</h2><p>Gemütliche Atmosphäre mit Musik.</p>',
    prayer: () => `<h2>Gebet</h2><p>Stille Kerzenwelt, keine Musik, keine Stimme.</p><div class="row">${B(S.prayerShowVerse ? 'Bibelstelle ausblenden' : 'Bibelstelle einblenden', 'prayer:verse', { show: !S.prayerShowVerse })}</div>`,
    book: () => `<h2>Weihnachtsbuch</h2><p>Seite: <b>${S.bookPage < 0 ? 'Einband' : S.bookPage + 1 + ' / ' + S.book.pages.length}</b></p><div class="row">${B('‹ Zurück', 'book:page', { page: S.bookPage - 1 })}${B('Umblättern ›', 'book:page', { page: S.bookPage + 1 }, 'gold')}</div><p class="muted">Bilder/Texte pro Seite unter «Inhalte».</p>`,
    songs: () => { const so = S.song, sg = S.songs[so.index]; const lines = sg.verses.flat().length; return `<h2>Weihnachtslieder</h2><div class="row">${S.songs.map((x, i) => B(esc(x.title), 'song', { cmd: 'select', index: i }, i === so.index ? 'on' : '')).join('')}</div>
      <p style="margin-top:10px">Aufnahme: ${sg.audio ? '<span class="ok">vorhanden</span>' : '<span class="bad">fehlt</span>'} · Zeitmarken: ${sg.cues?.filter((x) => x != null).length === lines ? '<span class="ok">vollständig</span>' : `<span class="warn">${sg.cues?.filter((x) => x != null).length || 0} / ${lines}</span>`}</p>
      <div class="row">${B(so.playing ? '❚❚ Pause' : '▶ Abspielen', 'song', { cmd: so.playing ? 'pause' : 'play' }, 'gold')}${B('−5 s', 'song', { cmd: 'seek', value: -5 })}${B('+5 s', 'song', { cmd: 'seek', value: 5 })}${B('Von vorn', 'song', { cmd: 'restart' })}${B('Nächstes Lied ›', 'song', { cmd: 'next' })}</div>
      <h3>Manuelle Zeilensteuerung ${so.manualLine >= 0 ? `(Zeile ${so.manualLine + 1})` : '(aus – Synchronisation über Zeitmarken)'}</h3>
      <div class="row">${B('‹ Zeile', 'song', { cmd: 'line', line: so.manualLine - 1 })}${B('Zeile ›', 'song', { cmd: 'line', line: so.manualLine + 1 }, 'gold')}${B('Automatik', 'song', { cmd: 'line', line: -1 })}</div>
      <p class="muted">Die Musik-Wiedergabe läuft über die TV-Lautsprecher. Hintergrundmusik ist während der Lieder pausiert.</p>`; },
    film: () => { const st = S.story, n = st?.nodes[S.movie.node]; if (!n) return '<p>Keine story.json geladen.</p>';
      return `<h2>CHRISTMAS: 23:59</h2><p>Kapitel ${n.chapter} · <b>${esc(n.title)}</b> <span class="muted">(${esc(S.movie.node)})</span> ${S.movie.ended ? '<span class="ok">Film beendet</span>' : ''}</p>
      <p class="muted">${esc(n.synopsis)}</p>
      ${S.movie.awaitChoice ? `<div class="panel" style="border-color:var(--gold2)"><h2>Entscheidung</h2><p style="font-size:16px">${esc(n.choice.question)}</p><div class="row">${n.choice.options.map((o, i) => B(`${i ? 'B' : 'A'}: ${esc(o.label)}`, 'movie:choose', { option: i }, 'gold', `data-confirm="Entscheidung «${esc(o.label)}» bestätigen?"`)).join('')}</div></div>` : ''}
      <div class="row">${B('▶', 'movie:cmd', { cmd: 'play' })}${B('❚❚', 'movie:cmd', { cmd: 'pause' })}${B('−10 s', 'movie:cmd', { cmd: 'seek', value: -10 })}${B('+10 s', 'movie:cmd', { cmd: 'seek', value: 10 })}${B('Untertitel', 'movie:cmd', { cmd: 'subs' })}${B('Szene neu', 'movie:cmd', { cmd: 'restartNode' })}${B('Szene überspringen ›', 'movie:skipNode')}</div>
      <div class="row"><span class="muted">Zeit: ${fmt(S.tv.mediaTime)} / ${fmt(S.tv.mediaDur || n.duration)}</span></div>
      <h3>Verlauf</h3><p class="muted">${S.movie.history.map((h) => esc(h)).join(' → ')}</p>
      <div class="row">${B('Film neu starten', 'movie:restart', undefined, 'red sm', 'data-confirm="Film von vorn beginnen?"')}<select class="f" id="jump" style="width:auto"><option value="">Zu Szene springen …</option>${Object.entries(st.nodes).map(([id, x]) => `<option value="${id}">${id} · ${esc(x.title)}</option>`).join('')}</select></div>`; },
    review: () => `<h2>Jahresrückblick</h2><p>${S.review.video ? 'Fertig geschnittener Film wird abgespielt.' : `${S.review.items.length} Fotos/Videos als animierte Diashow.`}</p><div class="row">${B('Neu starten', 'review:restart')}</div>`,
    gameshow: () => gameCtrl(),
    escape: () => { const e = S.escape; return `<h2>Escape-Room</h2><p>${e.stage < 0 ? 'Einleitung läuft.' : e.stage >= e.riddles.length ? '<span class="ok">Gelöst!</span>' : `Rätsel ${e.stage + 1}: <b>${esc(e.riddles[e.stage].title)}</b> – Lösung: <code>${esc(e.riddles[e.stage].answer)}</code>`}</p>
      <div class="row">${e.stage < 0 ? B('Escape-Room starten', 'escape:start', undefined, 'gold') : ''}${e.stage >= 0 && e.stage < e.riddles.length ? B(e.showHint ? 'Hinweis ausblenden' : 'Hinweis zeigen', 'escape:hint') + B('Rätsel überspringen', 'escape:stage', { stage: e.stage + 1 }) : ''}${B('Neu beginnen', 'escape:stage', { stage: -1 }, 'sm')}</div>
      <div class="row"><input class="f" id="code" placeholder="Lösung eingeben (für alle ohne Handy)" style="flex:1"><button class="hb" id="codeBtn">Prüfen</button></div>
      <h3>Versuche</h3>${e.tries.map((t) => `<div class="muted">${esc(t.who === 'host' ? 'Regie' : nameOf(t.who))}: ${esc(t.value)}</div>`).join('') || '<p class="muted">—</p>'}<p class="muted">Hinweise genutzt: ${e.hints}</p>`; },
    reveal: () => { const i = S.missions.revealIndex, p = S.participants[i]; return `<h2>Missionen auflösen</h2><div class="row">${B('‹', 'missions:reveal', { index: i - 1 })}${B('Nächste Person ›', 'missions:reveal', { index: i + 1 }, 'gold')}</div>
      ${p ? `<p style="font-size:16px;margin-top:12px"><b>${esc(p.name)}</b>: ${esc(S.missions.assigned[p.id] || '')}</p><div class="row">${B('✓ Erfüllt (+300)', 'missions:mark', { pid: p.id, done: true }, 'gold')}${B('✗ Nicht erfüllt', 'missions:mark', { pid: p.id, done: false }, 'red')}</div>` : '<p class="muted">Titelbild läuft.</p>'}`; },
    gifts: () => `<h2>Bescherung</h2><p>${S.gifts.index < 0 ? 'Titel' : S.gifts.index >= S.gifts.order.length ? 'Abschluss «Frohe Weihnachten»' : `An der Reihe: <b>${esc(nameOf(S.gifts.order[S.gifts.index]))}</b>`}</p>
      <div class="row">${B('‹', 'gifts:prev')}${B('Nächste Person ›', 'gifts:next', undefined, 'gold')}${B('Reihenfolge mischen', 'gifts:shuffle', undefined, 'sm')}</div><p class="muted">Reihenfolge: ${S.gifts.order.map(nameOf).join(' → ')}</p>`,
  };
  function gameCtrl() {
    const g = S.game, round = g.rounds[g.round], q = round?.questions[g.q], ans = g.answers[g.round + ':' + g.q] || {};
    let h = `<h2>Spielshow</h2><div class="row">${g.rounds.map((r, i) => B(esc(r.title), 'game:round', { round: i }, i === g.round ? 'on' : '')).join('')}${B('🏆 Finale', 'game:final', undefined, 'gold', 'data-confirm="Siegerehrung zeigen?"')}</div>
      <div class="row">${g.teams.on ? B('Teams aus', 'game:teamsOff', undefined, 'sm') + `<span class="muted">${esc(g.teams.names.A)}: ${g.teams.A.map(nameOf).join(', ')} · ${esc(g.teams.names.B)}: ${g.teams.B.map(nameOf).join(', ')}</span>` : B('Zwei Teams auslosen', 'game:teams', undefined, 'sm')}</div>`;
    if (round) h += `<h3>${esc(round.title)} – Fragen</h3><div class="row">${round.questions.map((x, i) => B(String(i + 1), 'game:question', { q: i }, i === g.q ? 'on' : '')).join('')}</div>`;
    if (q) {
      h += `<div class="panel" style="margin-top:12px"><p style="font-size:16px">${esc(q.q)}</p>`;
      if (round.type === 'quiz') h += `<p class="muted">Richtig: ${esc(q.options[q.correct])} · ${q.points} Punkte (+50 für die schnellste richtige Antwort)</p>`;
      if (round.type === 'estimate') h += `<p class="muted">Lösung: ${esc(q.answer)} ${esc(q.unit || '')} · ${q.points} Punkte für die beste Schätzung</p>`;
      if (round.type === 'taboo') h += `<p class="muted">Verboten: ${esc((q.taboo || []).join(', '))}</p><div class="row">${S.participants.map((p) => B(esc(p.name), 'game:taboo', { pid: p.id, seconds: 60 }, g.tabooPlayer === p.id ? 'on' : '')).join('')}</div>`;
      h += `<div class="row">${g.state === 'open' ? B('Schliessen', 'game:close') : (round.type !== 'taboo' ? B('Öffnen (ohne Zeit)', 'game:open', { seconds: 0 }) + B('Öffnen 20 s', 'game:open', { seconds: 20 }, 'gold') + B('Öffnen 45 s', 'game:open', { seconds: 45 }) : '')}${(round.type === 'quiz' || round.type === 'estimate' || round.type === 'taboo') && g.state !== 'revealed' ? B('Auflösen', 'game:reveal', undefined, 'gold') : ''}</div>`;
      if (round.type === 'buzzer') h += `<h3>Buzzer-Reihenfolge</h3>${g.buzz.map((b, i) => `<div class="pl"><b style="flex:1">${i + 1}. ${esc(nameOf(b.pid))}</b>${B(`✓ +${q.points}`, 'game:award', { pid: b.pid, points: q.points, why: 'Buzzer richtig' }, 'sm gold')}${B('✗ −50', 'game:award', { pid: b.pid, points: -50, why: 'Buzzer falsch' }, 'sm red')}</div>`).join('') || '<p class="muted">Noch niemand gebuzzert.</p>'}${B('Buzzer zurücksetzen', 'game:open', { seconds: 0 }, 'sm')}`;
      if (round.type === 'taboo' && g.tabooPlayer) h += `<div class="row">${B(`✓ Erraten: +${q.points} für ${esc(nameOf(g.tabooPlayer))}`, 'game:award', { pid: g.tabooPlayer, points: q.points, why: 'Tabu erklärt' }, 'gold')}</div>`;
      if (round.type === 'quiz' || round.type === 'estimate') h += `<h3>Antworten (privat)</h3>${S.participants.map((p) => `<div class="pl"><span style="width:80px">${esc(p.name)}</span><span style="flex:1">${ans[p.id] ? esc(round.type === 'quiz' ? 'ABCD'[ans[p.id].value] + ' · ' + q.options[ans[p.id].value] : ans[p.id].value) : `<span class="muted">—</span>`}</span>${!ans[p.id] && g.state === 'open' ? (round.type === 'quiz' ? q.options.map((_, i) => B('ABCD'[i], 'answer', { pid: p.id, value: i }, 'sm')).join('') : `<input class="f est" data-pid="${p.id}" style="width:90px" placeholder="Zahl">`) : ''}</div>`).join('')}<p class="muted">Ohne Handy: Antwort hier stellvertretend eintragen.</p>`;
      h += '</div>';
    }
    h += `<h3>Punkte anpassen</h3>${S.participants.map((p) => `<div class="pl"><span style="flex:1">${esc(p.name)}</span><b style="width:50px">${g.scores[p.id] || 0}</b>${B('+100', 'game:award', { pid: p.id, points: 100 }, 'sm')}${B('+50', 'game:award', { pid: p.id, points: 50 }, 'sm')}${B('−50', 'game:award', { pid: p.id, points: -50 }, 'sm')}</div>`).join('')}<div class="row">${B('Alle Punkte zurücksetzen', 'game:resetScores', undefined, 'sm red', 'data-confirm="Wirklich alle Punkte löschen?"')}</div>`;
    return h;
  }
  function bindLive(it) {
    $('#jump') && ($('#jump').onchange = (e) => e.target.value && send('movie:jump', { node: e.target.value }));
    $('#codeBtn') && ($('#codeBtn').onclick = async () => { const r = await send('escape:try', { value: $('#code').value }); if (r?.ok) toast(r.correct ? 'Richtig!' : 'Leider falsch'); });
    $$('.est').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') send('answer', { pid: inp.dataset.pid, value: inp.value }); }));
    // Eingabefelder nicht durch Live-Updates zerstören
    $$('#main input, #main select').forEach((el) => el.addEventListener('focus', () => (ctrlKey.lock = true)));
  }

  // ---------- Vorbereitung (Medienprüfung) ----------
  async function drawPrep() {
    const m = $('#main'); m.innerHTML = '<div class="panel"><h2>Vorbereitung</h2><p>Prüfe Medien …</p></div>';
    const check = async (src) => !!src && await mediaExists(src);
    const rows = [];
    const add = (ok, label, detail = '') => rows.push(`<li><span class="${ok === true ? 'ok' : ok === 'warn' ? 'warn' : 'bad'}">${ok === true ? '✓' : ok === 'warn' ? '!' : '✗'}</span> ${label} ${detail ? `<span class="muted">– ${detail}</span>` : ''}</li>`);
    const tvOk = S.tv.lastSeen && conn.now() - S.tv.lastSeen < 6000;
    add(conn.mode === 'server' ? true : 'warn', 'Server-Modus', conn.mode === 'server' ? 'Handys können beitreten' : 'Einzelgerätemodus: Handys können nicht beitreten (Server starten, siehe Anleitung)');
    add(tvOk ? true : false, 'TV verbunden', tvOk ? (S.tv.audioUnlocked ? 'Ton aktiv' : 'Ton am TV einmal aktivieren') : 'TV-Fenster öffnen');
    add(Object.keys(O?.players || {}).length ? true : 'warn', 'Handys verbunden', `${Object.keys(O?.players || {}).length} von ${S.participants.length}`);
    add(location.protocol === 'https:' || location.hostname === 'localhost' ? true : 'warn', 'Sichere Verbindung (für PWA-Installation)', location.protocol === 'https:' ? 'HTTPS aktiv' : 'Im WLAN ohne HTTPS funktioniert alles, nur die Installation als App ist eingeschränkt');
    MUSIC_CATEGORIES.forEach((c) => { const n = S.library.filter((t) => t.cat === c.id).length; add(n ? true : 'warn', `Musik «${c.name}»`, n ? `${n} Titel` : 'keine Titel importiert'); });
    for (const sg of S.songs) { const lines = sg.verses.flat().length; const has = await check(sg.audio); const cues = (sg.cues || []).filter((x) => x != null).length; add(has ? true : false, `Lied «${esc(sg.title)}» – Instrumentalaufnahme`, has ? '' : 'fehlt (unter «Lieder & Timecodes» importieren)'); add(cues === lines ? true : false, `Lied «${esc(sg.title)}» – Zeitmarken`, `${cues} / ${lines} Zeilen synchronisiert${cues === lines ? '' : ' – Synchronisation noch nicht fertig'}`); }
    add(S.intro.video ? (await check(S.intro.video)) : 'warn', 'Intro-Video', S.intro.video ? '' : 'optional – sonst läuft die programmierte Kinosequenz');
    const nodes = Object.entries(S.story?.nodes || {}); const miss = []; for (const [id, n] of nodes) if (!(await check(n.video))) miss.push(id);
    add(!miss.length, `Kinofilm 23:59 – Videos`, miss.length ? `${miss.length} von ${nodes.length} Szenen fehlen: ${miss.join(', ')}` : 'alle vorhanden');
    add(S.review.video || S.review.items.length ? true : false, 'Jahresrückblick', S.review.video ? 'fertiger Film' : `${S.review.items.length} Fotos/Videos`);
    add(S.book.pages.some((p) => p.text || p.image) ? true : 'warn', 'Weihnachtsbuch', 'Bilder/Texte zur Geschichte optional');
    add('warn', 'Netflix-Verfügbarkeit', 'Filme vor Weihnachten in der Schweiz prüfen (Links öffnen Netflix-Suche)');
    add(S.selectedFilm >= 0 ? true : 'warn', 'Netflix-Film ausgewählt', S.films[S.selectedFilm]?.title || 'noch nicht – kann auch live gewählt werden');
    m.innerHTML = `<div class="panel"><h2>Vorbereitung</h2><ul class="check-list" style="list-style:none;padding:0">${rows.join('')}</ul><div class="row" style="margin-top:12px"><button class="hb" id="rechk">Erneut prüfen</button></div></div>`;
    $('#rechk').onclick = () => drawPrep();
  }

  // ---------- Inhalte ----------
  function saveCfg(key, value) { return send('config:set', { key, value }).then((r) => r?.ok && toast('Gespeichert')); }
  async function upload(file, dir) { toast('Lade hoch: ' + file.name); try { const src = await conn.upload(file, dir); toast('Hochgeladen'); return src; } catch (e) { toast('Fehler: ' + e.message); return null; } }
  const fileBtn = (id, accept, multi) => `<input type="file" id="${id}" accept="${accept}" ${multi ? 'multiple' : ''} style="max-width:260px">`;

  function drawContent() {
    const m = $('#main');
    m.innerHTML = `
    <div class="panel"><h2>Programm</h2>${S.program.map((p, i) => `<div class="row"><input class="f pt" data-i="${i}" data-k="time" value="${esc(p.time)}" style="width:70px"><input class="f pt" data-i="${i}" data-k="title" value="${esc(p.title)}" style="flex:1"><input class="f pt" data-i="${i}" data-k="subtitle" value="${esc(p.subtitle)}" style="flex:1.4"></div>`).join('')}<div class="row" style="margin-top:10px"><button class="hb gold" id="svProg">Programm speichern</button></div></div>
    <div class="panel"><h2>Intro</h2><label class="l">Begrüssungstext (Moderatorstimme)</label><textarea class="f" id="welcome">${esc(S.intro.welcome)}</textarea><label class="l">Professionelles Intro-Video (optional)</label><div class="row">${fileBtn('introVid', 'video/*')}<span class="muted">${esc(S.intro.video || 'keins – programmierte Sequenz')}</span>${S.intro.video ? '<button class="hb sm red" id="introClr">entfernen</button>' : ''}</div><div class="row" style="margin-top:10px"><button class="hb gold" id="svIntro">Speichern</button></div></div>
    <div class="panel"><h2>Netflix-Filme</h2><div id="films">${S.films.map((f, i) => `<div class="row" style="border-bottom:1px solid rgba(255,255,255,.06);padding-bottom:8px"><input class="f ff" data-i="${i}" data-k="title" value="${esc(f.title)}" style="flex:1"><input class="f ff" data-i="${i}" data-k="duration" value="${esc(f.duration)}" style="width:110px"><input class="f ff" data-i="${i}" data-k="url" value="${esc(f.url)}" style="flex:1.4"><textarea class="f ff" data-i="${i}" data-k="desc" style="min-height:44px">${esc(f.desc)}</textarea><input class="f ff" data-i="${i}" data-k="cover" value="${esc(f.cover)}" placeholder="Cover-Bild-URL oder Upload" style="flex:1">${fileBtn('cov' + i, 'image/*')}<button class="hb sm red" data-rmf="${i}">Entfernen</button></div>`).join('')}</div><div class="row" style="margin-top:10px"><button class="hb" id="addFilm">+ Film</button><button class="hb gold" id="svFilms">Filme speichern</button></div><p class="muted">Cover-Bilder bitte nur aus eigener, rechtmässiger Quelle verwenden.</p></div>
    <div class="panel"><h2>Weihnachtsbuch</h2><label class="l">Titel</label><input class="f" id="bookT" value="${esc(S.book.title)}"><div id="pages">${S.book.pages.map((p, i) => `<div style="border-top:1px solid rgba(255,255,255,.08);margin-top:10px;padding-top:8px"><div class="row"><b>Seite ${i + 1}</b><input class="f bp" data-i="${i}" data-k="title" value="${esc(p.title)}" style="flex:1"><button class="hb sm red" data-rmp="${i}">✕</button></div><textarea class="f bp" data-i="${i}" data-k="text">${esc(p.text)}</textarea><div class="row">Bild/Video: ${fileBtn('pg' + i, 'image/*,video/*')}<span class="muted">${esc(p.image || '—')}</span></div></div>`).join('')}</div><div class="row" style="margin-top:10px"><button class="hb" id="addPage">+ Seite</button><button class="hb gold" id="svBook">Buch speichern</button></div></div>
    <div class="panel"><h2>Gebet</h2><label class="l">Bibelstelle (optional)</label><textarea class="f" id="pv">${esc(S.prayer.verse)}</textarea><input class="f" id="pr" value="${esc(S.prayer.ref)}" placeholder="Stellenangabe"><div class="row" style="margin-top:10px"><button class="hb gold" id="svPrayer">Speichern</button></div></div>
    <div class="panel"><h2>Jahresrückblick 2026</h2><label class="l">Eröffnung</label><input class="f" id="ro" value="${esc(S.review.opening)}"><label class="l">Abschluss</label><input class="f" id="rc" value="${esc(S.review.closing)}">
      <label class="l">Fotos & Videos (mehrere möglich)</label>${fileBtn('revFiles', 'image/*,video/*', true)}
      <div id="revItems">${S.review.items.map((x, i) => `<div class="row"><span style="width:28px">${i + 1}</span><span class="muted" style="width:160px;overflow:hidden">${esc(x.src.split('/').pop())}</span><input class="f ri" data-i="${i}" data-k="caption" value="${esc(x.caption || '')}" placeholder="Bildunterschrift" style="flex:1"><input class="f ri" data-i="${i}" data-k="season" value="${esc(x.season || '')}" placeholder="z. B. Frühling" style="width:120px"><button class="hb sm" data-mvr="${i}">↑</button><button class="hb sm red" data-rmr="${i}">✕</button></div>`).join('')}</div>
      <label class="l">Musik für die Diashow</label><div class="row">${fileBtn('revMus', 'audio/*')}<span class="muted">${esc(S.review.music || '—')}</span></div>
      <label class="l">Oder: fertig geschnittener Film (ersetzt die Diashow)</label><div class="row">${fileBtn('revVid', 'video/*')}<span class="muted">${esc(S.review.video || '—')}</span>${S.review.video ? '<button class="hb sm red" id="revVidClr">entfernen</button>' : ''}</div>
      <div class="row" style="margin-top:10px"><button class="hb gold" id="svRev">Rückblick speichern</button></div></div>
    <div class="panel"><h2>Geheime Missionen</h2><label class="l">Eine Mission pro Zeile</label><textarea class="f" id="mpool" style="min-height:180px">${esc((S.missions.pool || []).join('\n'))}</textarea><div class="row" style="margin-top:10px"><button class="hb gold" id="svMis">Speichern</button>${B('Jetzt neu verteilen', 'missions:deal', undefined, '', 'data-confirm="Missionen neu verteilen?"')}</div></div>
    <div class="panel"><h2>Spielshow (JSON)</h2><p class="muted">Rundentypen: <code>quiz</code> (options, correct = Index ab 0), <code>estimate</code> (answer, unit), <code>buzzer</code>, <code>taboo</code> (taboo-Wörter). Punkte pro Frage in <code>points</code>.</p><textarea class="f" id="gjson" style="min-height:260px;font-family:monospace;font-size:12px">${esc(JSON.stringify(S.game.rounds, null, 2))}</textarea><div class="row" style="margin-top:10px"><button class="hb gold" id="svGame">Speichern</button></div></div>
    <div class="panel"><h2>Escape-Room (JSON)</h2><textarea class="f" id="ejson" style="min-height:220px;font-family:monospace;font-size:12px">${esc(JSON.stringify({ intro: S.escape.intro, outro: S.escape.outro, riddles: S.escape.riddles }, null, 2))}</textarea><div class="row" style="margin-top:10px"><button class="hb gold" id="svEsc">Speichern</button></div></div>`;
    const prog = JSON.parse(JSON.stringify(S.program)), films = JSON.parse(JSON.stringify(S.films)), book = JSON.parse(JSON.stringify(S.book)), review = JSON.parse(JSON.stringify(S.review));
    $$('.pt').forEach((el) => (el.oninput = () => (prog[el.dataset.i][el.dataset.k] = el.value)));
    $('#svProg').onclick = () => saveCfg('program', prog);
    $('#introVid').onchange = async (e) => { const s = await upload(e.target.files[0], 'intro'); if (s) saveCfg('intro', { ...S.intro, welcome: $('#welcome').value, video: s }); };
    $('#introClr') && ($('#introClr').onclick = () => saveCfg('intro', { ...S.intro, video: '' }).then(() => drawContent()));
    $('#svIntro').onclick = () => saveCfg('intro', { ...S.intro, welcome: $('#welcome').value });
    $$('.ff').forEach((el) => (el.oninput = () => (films[el.dataset.i][el.dataset.k] = el.value)));
    films.forEach((_, i) => ($('#cov' + i).onchange = async (e) => { const s = await upload(e.target.files[0], 'covers'); if (s) { films[i].cover = s; saveCfg('films', films).then(drawContent); } }));
    $$('[data-rmf]').forEach((b) => (b.onclick = () => { films.splice(+b.dataset.rmf, 1); saveCfg('films', films).then(drawContent); }));
    $('#addFilm').onclick = () => { films.push({ title: 'Neuer Film', desc: '', duration: '', url: 'https://www.netflix.com/', cover: '', hue: Math.floor(Math.random() * 360) }); saveCfg('films', films).then(drawContent); };
    $('#svFilms').onclick = () => saveCfg('films', films);
    $('#bookT').oninput = (e) => (book.title = e.target.value);
    $$('.bp').forEach((el) => (el.oninput = () => (book.pages[el.dataset.i][el.dataset.k] = el.value)));
    book.pages.forEach((_, i) => ($('#pg' + i).onchange = async (e) => { const s = await upload(e.target.files[0], 'book'); if (s) { book.pages[i].image = s; saveCfg('book', book).then(drawContent); } }));
    $$('[data-rmp]').forEach((b) => (b.onclick = () => { book.pages.splice(+b.dataset.rmp, 1); saveCfg('book', book).then(drawContent); }));
    $('#addPage').onclick = () => { book.pages.push({ title: 'Kapitel ' + (book.pages.length), text: '', image: '' }); saveCfg('book', book).then(drawContent); };
    $('#svBook').onclick = () => saveCfg('book', book);
    $('#svPrayer').onclick = () => saveCfg('prayer', { verse: $('#pv').value, ref: $('#pr').value });
    $$('.ri').forEach((el) => (el.oninput = () => (review.items[el.dataset.i][el.dataset.k] = el.value)));
    $$('[data-rmr]').forEach((b) => (b.onclick = () => { review.items.splice(+b.dataset.rmr, 1); saveCfg('review', review).then(drawContent); }));
    $$('[data-mvr]').forEach((b) => (b.onclick = () => { const i = +b.dataset.mvr; if (i > 0) { [review.items[i - 1], review.items[i]] = [review.items[i], review.items[i - 1]]; saveCfg('review', review).then(drawContent); } }));
    $('#revFiles').onchange = async (e) => { for (const f of e.target.files) { const s = await upload(f, 'review'); if (s) review.items.push({ src: s, caption: '', season: '' }); } saveCfg('review', review).then(drawContent); };
    $('#revMus').onchange = async (e) => { const s = await upload(e.target.files[0], 'review'); if (s) { review.music = s; saveCfg('review', review).then(drawContent); } };
    $('#revVid').onchange = async (e) => { const s = await upload(e.target.files[0], 'review'); if (s) { review.video = s; saveCfg('review', review).then(drawContent); } };
    $('#revVidClr') && ($('#revVidClr').onclick = () => { review.video = ''; saveCfg('review', review).then(drawContent); });
    $('#svRev').onclick = () => { review.opening = $('#ro').value; review.closing = $('#rc').value; saveCfg('review', review); };
    $('#svMis').onclick = () => saveCfg('missionPool', $('#mpool').value.split('\n').map((x) => x.trim()).filter(Boolean));
    $('#svGame').onclick = () => { try { const v = JSON.parse($('#gjson').value); if (!Array.isArray(v)) throw 0; saveCfg('gameRounds', v); } catch { toast('JSON ist ungültig'); } };
    $('#svEsc').onclick = () => { try { const v = JSON.parse($('#ejson').value); if (!Array.isArray(v.riddles)) throw 0; saveCfg('escapeData', v); } catch { toast('JSON ist ungültig'); } };
  }

  // ---------- Lieder & Timecode-Editor ----------
  let songSel = 0, cueAudio = null, tapIdx = 0;
  function drawSongs() {
    const sg = JSON.parse(JSON.stringify(S.songs[songSel])); const lines = sg.verses.flat(); sg.cues = sg.cues || [];
    const m = $('#main');
    m.innerHTML = `<div class="panel"><h2>Lieder & Timecodes</h2><div class="row">${S.songs.map((x, i) => `<button class="hb ${i === songSel ? 'on' : ''}" data-ss="${i}">${esc(x.title)}</button>`).join('')}</div>
      <label class="l">Instrumentalaufnahme (muss zur Anzahl Strophen passen)</label><div class="row">${fileBtn('sAud', 'audio/*')}<span class="muted">${esc(sg.audio || 'fehlt')}</span></div>
      <label class="l">Szene</label><select class="f" id="sScene" style="width:auto">${[['bells', 'Goldene Glocken & Dorf'], ['nativity', 'Krippe'], ['shepherds', 'Hirten bei Bethlehem'], ['chapel', 'Verschneite Kapelle'], ['fireplace', 'Kamin'], ['night', 'Winternacht']].map(([v, l]) => `<option value="${v}" ${sg.scene === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <label class="l">Text (Strophen durch Leerzeile trennen)</label><textarea class="f" id="sTxt" style="min-height:200px">${esc(sg.verses.map((v) => v.join('\n')).join('\n\n'))}</textarea>
      <div class="row" style="margin-top:8px"><button class="hb gold" id="sSave">Text & Szene speichern</button><span class="muted">${esc(sg.credit || '')}</span></div></div>
      <div class="panel"><h2>Timecode-Editor</h2>
        <p class="muted">Aufnahme hier am Laptop abspielen und bei jedem Zeilenbeginn <b>Leertaste</b> oder «Tap» drücken. Werte danach fein justieren und speichern. Die Synchronisation auf dem TV nutzt die echte Wiedergabezeit der Aufnahme.</p>
        <div class="row"><button class="hb" id="cPlay">▶ / ❚❚</button><button class="hb" id="cBack">−3 s</button><button class="hb" id="cZero">Von vorn</button><button class="hb gold" id="cTap">Tap (Zeile ${tapIdx + 1})</button><span id="cTime" class="muted">0:00</span><button class="hb sm" id="cRst">Tap-Zeile auf 1</button></div>
        <table class="cue-table" style="margin-top:10px"><tbody>${lines.map((l, i) => `<tr data-r="${i}"><td class="muted">${i + 1}</td><td><input class="f cue" data-i="${i}" value="${sg.cues[i] ?? ''}" placeholder="s"></td><td><button class="hb sm" data-nd="${i}" data-v="-0.1">−.1</button><button class="hb sm" data-nd="${i}" data-v="0.1">+.1</button><button class="hb sm" data-go="${i}">▶</button></td><td>${esc(l)}</td></tr>`).join('')}</tbody></table>
        <div class="row" style="margin-top:10px"><button class="hb gold" id="cSave">Zeitmarken speichern</button><button class="hb red sm" id="cClr">Alle löschen</button><span class="muted">${sg.cues.filter((x) => x != null && x !== '').length} / ${lines.length} gesetzt</span></div></div>`;
    $$('[data-ss]').forEach((b) => (b.onclick = () => { songSel = +b.dataset.ss; tapIdx = 0; cueAudio?.pause(); cueAudio = null; drawSongs(); }));
    const saveSongs = (patch) => { const all = JSON.parse(JSON.stringify(S.songs)); Object.assign(all[songSel], patch); return saveCfg('songs', all); };
    $('#sAud').onchange = async (e) => { const s = await upload(e.target.files[0], 'songs'); if (s) saveSongs({ audio: s }).then(drawSongs); };
    $('#sSave').onclick = () => { const verses = $('#sTxt').value.split(/\n\s*\n/).map((v) => v.split('\n').map((x) => x.trim()).filter(Boolean)).filter((v) => v.length); saveSongs({ verses, scene: $('#sScene').value }).then(drawSongs); };
    const cues = sg.cues.slice(); const setCue = (i, v) => { cues[i] = v == null || v === '' || isNaN(v) ? null : Math.round(v * 100) / 100; const inp = $(`.cue[data-i="${i}"]`); if (inp) inp.value = cues[i] ?? ''; };
    $$('.cue').forEach((el) => (el.oninput = () => setCue(+el.dataset.i, parseFloat(el.value.replace(',', '.')))));
    $$('[data-nd]').forEach((b) => (b.onclick = () => setCue(+b.dataset.nd, (cues[+b.dataset.nd] || 0) + parseFloat(b.dataset.v))));
    const ensure = async () => { if (!cueAudio && sg.audio) { cueAudio = new Audio(await mediaUrl(sg.audio)); } return cueAudio; };
    $$('[data-go]').forEach((b) => (b.onclick = async () => { const a = await ensure(); if (!a) return toast('Keine Aufnahme'); a.currentTime = Math.max(0, (cues[+b.dataset.go] || 0) - 1); a.play(); }));
    $('#cPlay').onclick = async () => { const a = await ensure(); if (!a) return toast('Bitte zuerst Aufnahme importieren'); a.paused ? a.play() : a.pause(); };
    $('#cBack').onclick = () => cueAudio && (cueAudio.currentTime -= 3);
    $('#cZero').onclick = () => cueAudio && (cueAudio.currentTime = 0);
    $('#cRst').onclick = () => { tapIdx = 0; $('#cTap').textContent = 'Tap (Zeile 1)'; };
    const tap = () => { if (!cueAudio) return; setCue(tapIdx, cueAudio.currentTime); tapIdx = Math.min(lines.length - 1, tapIdx + 1); $('#cTap').textContent = `Tap (Zeile ${tapIdx + 1})`; };
    $('#cTap').onclick = tap;
    document.onkeydown = (e) => { if (tab === 'songs' && e.code === 'Space' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') { e.preventDefault(); tap(); } };
    $('#cSave').onclick = () => saveSongs({ cues }).then(drawSongs);
    $('#cClr').onclick = () => { if (confirm('Alle Zeitmarken löschen?')) saveSongs({ cues: [] }).then(drawSongs); };
    clearInterval(drawSongs.t); drawSongs.t = setInterval(() => { if (!cueAudio || tab !== 'songs') return; const t = cueAudio.currentTime; const el = $('#cTime'); if (el) el.textContent = fmt(t) + '.' + Math.floor((t % 1) * 10); let cur = -1; cues.forEach((c, i) => { if (c != null && c <= t) cur = i; }); $$('.cue-table tr').forEach((tr) => tr.classList.toggle('cur', +tr.dataset.r === cur)); }, 100);
  }

  // ---------- Kinofilm-Medien ----------
  async function drawFilmTab() {
    const st = S.story; const m = $('#main'); if (!st) { m.innerHTML = '<div class="panel">Keine story.json</div>'; return; }
    const ids = Object.keys(st.nodes); const have = {}; await Promise.all(ids.map(async (id) => { have[id] = [await mediaExists(st.nodes[id].video), await mediaExists(st.nodes[id].subtitles)]; }));
    const mainPath = (() => { let tot = 0, id = st.start; const seen = new Set(); while (id && !seen.has(id)) { seen.add(id); const n = st.nodes[id]; tot += n.duration || 0; id = n.choice ? n.choice.options[0].next : n.next; } return tot; })();
    m.innerHTML = `<div class="panel"><h2>CHRISTMAS: 23:59 – Medien</h2><p>${esc(st.note || '')}</p><p class="muted">Geplante Länge Route A: ca. ${Math.round(mainPath / 60)} Minuten Filmmaterial. Es wird kein Film vorgetäuscht: fehlende Szenen sind unten rot markiert und zeigen auf dem TV nur eine Platzhaltertafel.</p>
      <div class="row"><a class="hb" href="story.json" download="story.json">story.json herunterladen</a><label class="hb">story.json importieren<input type="file" id="stImp" accept=".json" hidden></label></div>
      <table class="cue-table" style="margin-top:12px"><tbody>${ids.map((id) => { const n = st.nodes[id]; return `<tr><td><b>${id}</b></td><td>Kap. ${n.chapter}</td><td>${esc(n.title)}</td><td>${n.duration}s</td><td>${have[id][0] ? '<span class="ok">Video ✓</span>' : '<span class="bad">Video fehlt</span>'} ${have[id][1] ? '<span class="ok">UT ✓</span>' : '<span class="muted">UT –</span>'}</td><td><label class="hb sm">Video<input type="file" data-vid="${id}" accept="video/*" hidden></label><label class="hb sm">UT (.vtt)<input type="file" data-vtt="${id}" accept=".vtt" hidden></label></td></tr>`; }).join('')}</tbody></table></div>`;
    const setNode = (id, k, v) => { const s2 = JSON.parse(JSON.stringify(st)); s2.nodes[id][k] = v; return saveCfg('story', s2); };
    $$('[data-vid]').forEach((el) => (el.onchange = async (e) => { const s = await upload(e.target.files[0], 'film'); if (s) setNode(el.dataset.vid, 'video', s).then(drawFilmTab); }));
    $$('[data-vtt]').forEach((el) => (el.onchange = async (e) => { const s = await upload(e.target.files[0], 'film'); if (s) setNode(el.dataset.vtt, 'subtitles', s).then(drawFilmTab); }));
    $('#stImp').onchange = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j.nodes || !j.start) throw 0; saveCfg('story', j).then(drawFilmTab); } catch { toast('Ungültige story.json'); } };
  }

  // ---------- Musikbibliothek ----------
  function drawLib() {
    const lib = JSON.parse(JSON.stringify(S.library));
    $('#main').innerHTML = `<div class="panel"><h2>Musikbibliothek</h2><p class="muted">Nur eigene, lizenzierte oder rechtmässig nutzbare Aufnahmen importieren (MP3, M4A, WAV, OGG).</p>
      <div class="row"><select class="f" id="libCat" style="width:auto">${MUSIC_CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select>${fileBtn('libFiles', 'audio/*', true)}</div>
      <table class="cue-table" style="margin-top:12px"><tbody>${lib.map((t, i) => `<tr><td><input class="f lt" data-i="${i}" data-k="title" value="${esc(t.title)}"></td><td><input class="f lt" data-i="${i}" data-k="artist" value="${esc(t.artist || '')}" placeholder="Interpret"></td><td><select class="f lt" data-i="${i}" data-k="cat">${MUSIC_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === t.cat ? 'selected' : ''}>${c.name}</option>`).join('')}</select></td><td>${B('▶', 'music', { cmd: 'track', value: t }, 'sm')}${B('+ Warteschlange', 'music', { cmd: 'queue', value: t }, 'sm')}<button class="hb sm red" data-rml="${i}">✕</button></td></tr>`).join('') || '<tr><td class="muted">Noch keine Titel.</td></tr>'}</tbody></table>
      <div class="row" style="margin-top:10px"><button class="hb gold" id="libSave">Änderungen speichern</button>${B('Warteschlange leeren', 'music', { cmd: 'clearQueue' }, 'sm')}</div></div>
      <div class="panel"><h2>Spotify-Playlists (extern)</h2><p class="muted">Spotify wird nur über externe Links geöffnet – die App steuert Spotify nicht und gibt keine Kontrolle vor. Während Spotify läuft, App-Musik pausieren.</p>${MUSIC_CATEGORIES.map((c) => `<label class="l">${c.name}</label><input class="f sp" data-c="${c.id}" value="${esc(S.spotify[c.id] || '')}" placeholder="https://open.spotify.com/playlist/…">`).join('')}<div class="row" style="margin-top:10px"><button class="hb gold" id="spSave">Speichern</button></div></div>`;
    $('#libFiles').onchange = async (e) => { const cat = $('#libCat').value; for (const f of e.target.files) { const s = await upload(f, 'music'); if (s) lib.push({ id: Date.now() + Math.random().toString(36).slice(2, 6), title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), artist: '', cat, src: s }); } saveCfg('library', lib).then(drawLib); };
    $$('.lt').forEach((el) => (el.oninput = el.onchange = () => (lib[el.dataset.i][el.dataset.k] = el.value)));
    $$('[data-rml]').forEach((b) => (b.onclick = () => { lib.splice(+b.dataset.rml, 1); saveCfg('library', lib).then(drawLib); }));
    $('#libSave').onclick = () => saveCfg('library', lib);
    $('#spSave').onclick = () => { const sp = {}; $$('.sp').forEach((el) => (sp[el.dataset.c] = el.value.trim())); saveCfg('spotify', sp); };
  }

  // ---------- Teilnehmer ----------
  function drawPeople() {
    const ps = JSON.parse(JSON.stringify(S.participants));
    $('#main').innerHTML = `<div class="panel"><h2>Teilnehmer</h2>${ps.map((p, i) => `<div class="row"><input type="color" class="pc" data-i="${i}" value="${p.color}" style="width:40px;height:34px;border:none;background:none"><input class="f pn" data-i="${i}" value="${esc(p.name)}" style="flex:1"><span class="${O?.players?.[p.id] ? 'ok' : 'muted'}" style="width:70px">${O?.players?.[p.id] ? 'online' : 'offline'}</span><button class="hb sm red" data-rm="${i}">Entfernen</button></div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="hb" id="pAdd">+ Person</button><button class="hb gold" id="pSave">Speichern</button></div><p class="muted">Namen sind überall in der App bearbeitbar (Intro, Missionen, Spielshow, Bescherung).</p></div>`;
    $$('.pn').forEach((el) => (el.oninput = () => (ps[el.dataset.i].name = el.value)));
    $$('.pc').forEach((el) => (el.oninput = () => (ps[el.dataset.i].color = el.value)));
    $$('[data-rm]').forEach((b) => (b.onclick = () => { if (confirm('Person entfernen?')) { ps.splice(+b.dataset.rm, 1); saveCfg('participants', ps).then(drawPeople); } }));
    $('#pAdd').onclick = () => { ps.push({ id: 'p' + Date.now().toString(36), name: 'Gast', color: '#D4AF70' }); saveCfg('participants', ps).then(drawPeople); };
    $('#pSave').onclick = () => saveCfg('participants', ps);
  }

  // ---------- Einstellungen ----------
  function drawSettings() {
    const st = S.settings; const vs = voices();
    $('#main').innerHTML = `<div class="panel"><h2>Einstellungen</h2>
      <label class="l">Familie</label><input class="f" id="s_family" value="${esc(st.family)}">
      <label class="l">Untertitel</label><input class="f" id="s_subtitle" value="${esc(st.subtitle)}">
      <div class="row"><div style="flex:1"><label class="l">Datum</label><input class="f" type="date" id="s_date" value="${esc(st.date)}"></div><div style="flex:1"><label class="l">Startzeit (Europe/Zurich)</label><input class="f" type="time" id="s_startTime" value="${esc(st.startTime)}"></div></div>
      <p class="muted">Countdown läuft bis ${zurichDate(st.date, st.startTime).toLocaleString('de-CH', { timeZone: 'Europe/Zurich', dateStyle: 'full', timeStyle: 'short' })}.</p>
      <label class="l">Grafikmodus</label><select class="f" id="s_graphics"><option value="performance" ${st.graphics === 'performance' ? 'selected' : ''}>Performance (schwächere Laptops)</option><option value="high" ${st.graphics === 'high' ? 'selected' : ''}>High Quality</option><option value="ultra" ${st.graphics === 'ultra' ? 'selected' : ''}>Cinematic Ultra (Bloom, Filmkorn, maximale Partikel)</option></select>
      <p class="muted">Die Bildrate wird automatisch überwacht – bei Rucklern reduziert die App selbständig die Auflösung.</p>
      <label class="l"><input type="checkbox" id="s_reducedMotion" ${st.reducedMotion ? 'checked' : ''}> Reduzierte Bewegungen</label>
      <label class="l"><input type="checkbox" id="s_tts" ${st.tts ? 'checked' : ''}> Moderatorstimme bei Ankündigungen</label>
      <label class="l">Stimme (Browser-Sprachausgabe auf dem TV-Gerät)</label><select class="f" id="s_voice"><option value="">Automatisch (Deutsch)</option>${vs.map((v) => `<option ${v.name === st.voice ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
      <label class="l">Öffentliche HTTPS-Adresse (optional, für den QR-Code im Online-Betrieb)</label><input class="f" id="s_publicUrl" value="${esc(st.publicUrl)}" placeholder="https://weihnachten.example.ch">
      <div class="row" style="margin-top:12px"><button class="hb gold" id="sSave">Speichern</button></div></div>
      <div class="panel"><h2>Admin</h2><p class="muted">Nur wer das Admin-Passwort kennt, kommt in die Regie. Beim Ändern werden alle anderen Admin-Geräte abgemeldet.</p>
        <div class="row"><input class="f" type="password" id="pwOld" placeholder="Aktuelles Passwort" autocomplete="current-password"><input class="f" type="password" id="pwNew" placeholder="Neues Passwort (mind. 8 Zeichen)" autocomplete="new-password"><button class="hb" id="pwSet">Passwort ändern</button><button class="hb red" id="logout">Abmelden</button></div></div>
      <div class="panel"><h2>Sicherung</h2><div class="row"><button class="hb" id="exp">Gesamten Stand exportieren</button><label class="hb">Importieren<input type="file" id="imp" accept=".json" hidden></label>${B('Alles zurücksetzen', 'reset', undefined, 'red', 'data-confirm="ALLES zurücksetzen (Inhalte, Punkte, Verbindungen)? Medien-Dateien bleiben erhalten."')}</div></div>`;
    $('#sSave').onclick = () => { const v = {}; ['family', 'subtitle', 'date', 'startTime', 'graphics', 'voice', 'publicUrl'].forEach((k) => (v[k] = $('#s_' + k).value)); v.reducedMotion = $('#s_reducedMotion').checked; v.tts = $('#s_tts').checked; saveCfg('settings', v).then(drawSettings); };
    $('#logout').onclick = () => { logout(); location.reload(); };
    $('#pwSet').onclick = async () => {
      const old = $('#pwOld').value, nw = $('#pwNew').value; if (nw.length < 8) return toast('Neues Passwort: mindestens 8 Zeichen');
      if (conn.mode === 'server') {
        const r = await fetch('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: hostKey(), old, password: nw }) }).then((x) => x.json()).catch(() => ({ ok: false, error: 'Keine Verbindung' }));
        if (!r.ok) return toast(r.error); store.set('hostKey', r.key); toast('Passwort geändert'); setTimeout(() => location.reload(), 800);
      } else {
        const sv = store.get('adminLocal'); if (sv && (await pbkdf2(old, sv.salt)) !== sv.hash) return toast('Aktuelles Passwort falsch');
        const salt = crypto.getRandomValues(new Uint32Array(4)).join('-'); store.set('adminLocal', { salt, hash: await pbkdf2(nw, salt) }); toast('Passwort geändert');
      }
      $('#pwOld').value = $('#pwNew').value = '';
    };
    $('#exp').onclick = () => { const b = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'christmas-experience-2026-sicherung.json'; a.click(); };
    $('#imp').onchange = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); for (const k of ['settings', 'participants', 'program', 'library', 'spotify', 'intro', 'films', 'songs', 'book', 'prayer', 'story', 'review']) if (j[k]) await send('config:set', { key: k, value: j[k] }); if (j.missions?.pool) await send('config:set', { key: 'missionPool', value: j.missions.pool }); if (j.game?.rounds) await send('config:set', { key: 'gameRounds', value: j.game.rounds }); if (j.escape?.riddles) await send('config:set', { key: 'escapeData', value: j.escape }); toast('Importiert'); } catch { toast('Datei ungültig'); } };
  }

  // ---------- Testmodus ----------
  function drawTest() {
    $('#main').innerHTML = `<div class="panel"><h2>Testmodus</h2><p>Jeden Programmpunkt vorab auf dem TV prüfen. Danach «Test beenden» – der Abend startet am 24. Dezember wieder ganz von vorn.</p>
      <div class="row">${S.program.map((p, i) => B(`${i + 1}. ${esc(p.title)}`, 'item:go', { index: i }, 'sm')).join('')}</div>
      <div class="row" style="margin-top:12px">${B('Test beenden & zurücksetzen', 'evening:stop', undefined, 'red')}</div>
      <h3>Ton & Stimme (an diesem Gerät)</h3><div class="row"><button class="hb" id="tBell">Glocke testen</button><button class="hb" id="tVoice">Stimme testen</button></div>
      <h3>Effekte auf dem TV</h3><div class="row">${B('Konfetti', 'fx', { name: 'confetti' })}${B('Feuerwerk', 'fx', { name: 'fireworks' })}${B('Trophäe', 'fx', { name: 'trophy' })}${B('Moderator-Test', 'say', { text: 'Test, Test. Hier spricht der Weihnachtsmoderator.' })}</div>
      <h3>Verbindungsprüfung</h3><div class="kv"><span>Modus</span><span>${conn.mode === 'server' ? 'Server (Mehrgeräte)' : 'Einzelgerät'}</span><span>Handys online</span><span>${Object.keys(O?.players || {}).length}</span><span>TV</span><span>${S.tv.lastSeen && conn.now() - S.tv.lastSeen < 6000 ? 'online' : 'offline'}</span><span>Uhrzeit Server</span><span>${new Date(conn.now()).toLocaleTimeString('de-CH')}</span></div></div>`;
    $('#tBell').onclick = async () => { await unlockAudio(); bell(659.25, 0, 0.2); bell(784, 0.15, 0.2); };
    $('#tVoice').onclick = () => speak('Liebe Familie Nigg. Willkommen zu einem ganz besonderen Weihnachtsabend.', { voice: S.settings.voice });
  }

  // Live-Bereich regelmässig auffrischen (Countdown, Medienzeit), ohne Eingaben zu stören
  setInterval(() => { if (S && tab === 'live' && !document.activeElement?.matches('#main input, #main select, #main textarea')) drawLive(false); if (S) drawStatus(conn); }, 1000);
}
