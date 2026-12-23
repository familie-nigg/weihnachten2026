// Host-Modus: professionelle Regiezentrale auf dem Laptop.
import { $, $$, esc, fmt, toast, joinUrl, TYPE_LABEL, zurichDate } from './ui.js';
import { qrSVG } from './qr.js';
import { mediaUrl, mediaExists, hostKey, store, logout, pbkdf2 } from './net.js';
import { currentItem, GIFT_GROUPS, giftName } from './engine.js';
import { bell, speak, voices, unlockAudio } from './audio.js';
import { MUSIC_CATEGORIES } from './defaults.js';
import { RIDDLES as ESC_RIDDLES, current as escCurrent } from './escape.js';
import { printCertificate, printCheatSheet } from './cert.js';

export function startHost(conn) {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  let tab = q.get('tab') || 'live'; let S = null, O = null; const ctrlKey = { v: '' };
  const mini = q.get('mini') === '1'; if (mini) tab = 'live';
  document.body.innerHTML = `<div class="host${mini ? ' mini' : ''}">
    <header><h1 class="gold">CHRISTMAS EXPERIENCE 2026</h1><span class="muted">Regiezentrale</span><span class="sp"></span>
      <span id="conn" class="chip" style="font-size:12px"></span>
      <button class="hb" id="openTv">TV-Fenster öffnen</button><button class="hb" id="cheat" title="Ablauf und Lösungen drucken">Spickzettel</button>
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
  $('#cheat').onclick = () => S && printCheatSheet(S, ESC_RIDDLES);
  $('#sayBtn').onclick = () => { const t = $('#sayTxt').value.trim(); if (t) send('say', { text: t }); };
  $('#sayQuick').onchange = (e) => { if (e.target.value) { send('say', { text: e.target.value }); e.target.value = ''; } };

  const TABS = [['live', 'Regie'], ['prep', 'Vorbereitung'], ['content', 'Inhalte'], ['songs', 'Lieder & Timecodes'], ['film', 'Kinofilm'], ['musiclib', 'Musikbibliothek'], ['people', 'Teilnehmer'], ['settings', 'Einstellungen'], ['test', 'Testmodus']];
  const drawTabs = () => { $('#tabs').innerHTML = TABS.map(([k, l]) => `<button class="hb ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join(''); $$('#tabs [data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; drawTabs(); drawMain(true); })); };
  drawTabs();

  let firstDrawn = false;
  let lastReq = 0; queueMicrotask(() => conn.on((c) => { S = c.state; O = c.online; const nr = (S?.joinRequests || []).length; if (nr > lastReq) toast(`Beitrittsanfrage: ${S.joinRequests.at(-1).name} – bitte in der Regie prüfen`); lastReq = nr; drawHeader(c); drawProg(); drawStatus(c); drawMusic(); drawMain(!firstDrawn); firstDrawn = true; }));

  function drawHeader(c) {
    const st = c.mode === 'relay-host' ? `<span class="ok">● Online · ${Object.keys(c.online?.players || {}).length} Handys</span>` : c.mode === 'local' ? (c.relayError ? '<span class="bad">● Keine Verbindung</span>' : '<span class="warn">● Verbinde mit Internet …</span>') : c.status === 'online' ? `<span class="ok">● Laptop-Server · ${Object.keys(c.online?.players || {}).length} Handys</span>` : '<span class="bad">● Verbindung wird wiederhergestellt …</span>';
    $('#conn').innerHTML = st;
    const e = S.evening;
    $('#mainBtns').innerHTML = e.phase === 'idle' || e.phase === 'finished' ? B('▶ Weihnachtsabend starten', 'evening:start', undefined, 'gold')
      : (e.phase === 'paused' ? B('▶ Fortsetzen', 'evening:resume', undefined, 'gold') : B('❚❚ Pause', 'evening:pause')) + ' ' + B('Nächster Punkt ›', 'item:next', undefined, 'gold') + ' ' + B('↺ Neu starten', 'evening:start', undefined, 'sm', 'data-confirm="Den Abend von vorne starten? Punkte, Missionen und Glücksrad werden zurückgesetzt."') + ' ' + B('Beenden', 'evening:stop', undefined, 'red sm', 'data-confirm="Abend beenden und zur Startseite zurückkehren?"');
  }

  function drawProg() {
    const cur = S.evening.current;
    $('#prog').innerHTML = S.program.map((p, i) => `<li class="${p.status} ${i === cur ? 'active' : ''}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="tm">${esc(p.time)}</span><span class="t">${esc(p.title)}</span>
      <span class="acts">${B('▶', 'item:go', { index: i }, 'sm', 'title="Jetzt starten"')}${p.type !== 'gifts' ? B(p.status === 'skipped' ? '↺' : '⤼', 'item:skip', { index: i }, 'sm', 'title="Überspringen"') + B('↑', 'item:move', { index: i, dir: -1 }, 'sm') + B('↓', 'item:move', { index: i, dir: 1 }, 'sm') : ''}</span></li>`).join('');
  }

  function drawStatus(c) {
    const tvOk = S.tv.lastSeen && conn.now() - S.tv.lastSeen < 6000; const it = currentItem(S); const nx = S.program.find((p, i) => i > S.evening.current && p.status === 'pending');
    const base = S.settings.publicUrl || (c.info?.ips?.[0] ? `http://${c.info.ips[0]}:${c.info.port}` : location.origin);
    const ju = conn.joinLink || joinUrl(base, S.room.code, S.room.pin);
    $('#status').innerHTML = `<h2>Status</h2><div class="kv">
      <span>Aktuell</span><span>${it ? esc(it.title) : '—'}</span><span>Als Nächstes</span><span>${nx ? esc(nx.title) : '—'}</span>
      <span>Erledigt</span><span>${S.program.filter((p) => p.status === 'done').length} / ${S.program.length}</span>
      <span>TV</span><span>${tvOk ? `<span class="ok">verbunden</span>${S.tv.audioUnlocked ? '' : ' · <span class="warn">Ton noch nicht aktiviert</span>'}` : '<span class="bad">nicht verbunden</span>'}</span>
      <span>Medien</span><span>${S.tv.mediaDur ? `${S.tv.mediaPlaying ? '▶' : '❚❚'} ${fmt(S.tv.mediaTime)} / ${fmt(S.tv.mediaDur)}` : '—'}</span></div>
      <h3>Teilnehmer</h3>${S.participants.map((p) => `<div class="pl"><span class="sw" style="background:${p.color}"></span><span style="flex:1">${esc(p.name)}</span><span class="${O?.players?.[p.id] ? 'ok' : 'muted'}">${O?.players?.[p.id] ? '● online' : 'offline'}</span><b style="width:50px;text-align:right">${S.game.scores[p.id] || 0}</b></div>`).join('')}
      ${(S.joinRequests || []).length ? `<h3 class="warn">Beitrittsanfragen – bitte prüfen</h3>${S.joinRequests.map((r) => `<div class="pl" style="gap:8px"><span style="flex:1"><b>${esc(r.name)}</b> <span class="muted">· ${esc(r.device)}</span></span>${B('Zulassen', 'join:approve', { id: r.id }, 'sm gold')}${B('Ablehnen', 'join:deny', { id: r.id }, 'sm')}</div>`).join('')}<p class="muted" style="font-size:12px">Nur zulassen, wenn die Person gerade wirklich ihr Handy verbindet.</p>` : ''}
      ${(S.devices || []).length ? `<h3>Zugelassene Geräte</h3>${S.devices.map((r) => `<div class="pl" style="gap:8px"><span style="flex:1">${esc(r.name)} <span class="muted">· ${esc(r.device)}</span></span>${B('Entfernen', 'device:remove', { id: r.id }, 'sm', `data-confirm="Gerät von ${esc(r.name)} entfernen?"`)}</div>`).join('')}` : ''}
      ${conn.joinLink && conn.mode !== 'server' ? `<h3>Beitreten (über Internet)</h3><div class="row" style="align-items:flex-start"><div style="width:110px">${qrSVG(ju)}</div><div style="flex:1;font-size:12px"><span class="${conn.mode === 'relay-host' ? 'ok' : 'warn'}">${conn.mode === 'relay-host' ? '● Online – Handys können beitreten' : conn.relayError ? '● Fehler: ' + esc(conn.relayError) : conn.relayStatus === 'reconnecting' ? '● Verbindung unterbrochen – neuer Versuch …' : '● Verbindung wird aufgebaut …'}</span><br><span class="muted">Handys scannen diesen QR-Code. Jedes Gerät musst du hier zulassen.</span><div style="margin-top:6px"><button class="hb sm" id="copyTv">TV-Link kopieren</button> <button class="hb sm" id="qrTv">TV-QR zeigen</button></div></div></div>` : ''}
            ${conn.mode === 'server' ? `<h3>Beitreten</h3><div class="row" style="align-items:flex-start"><div style="width:110px">${qrSVG(ju)}</div><div style="flex:1;font-size:12px;word-break:break-all">Raum <b>${esc(S.room.code)}</b> · PIN <b>${esc(S.room.pin)}</b><br><span class="muted">${esc(ju)}</span><div style="margin-top:6px">${B('Neue PIN', 'room:newPin', undefined, 'sm', 'data-confirm="Neue PIN erzeugen? Bereits verbundene Handys bleiben verbunden, neue Geräte brauchen den neuen QR-Code."')}</div></div></div>` : conn.joinLink ? '' : '<p class="muted">Verbindung zum Internet wird aufgebaut …</p>'}`;
    const ct = $('#copyTv'); if (ct) ct.onclick = () => { navigator.clipboard?.writeText(conn.tvLink).then(() => toast('TV-Link kopiert – nur auf dem Fernseher öffnen!'), () => prompt('TV-Link:', conn.tvLink)); };
    const qt = $('#qrTv'); if (qt) qt.onclick = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.85);display:grid;place-items:center;z-index:99'; d.innerHTML = `<div style="background:#fff;padding:20px;border-radius:12px;width:300px;text-align:center;color:#111">${qrSVG(conn.tvLink)}<p>Mit dem Fernseher/Tablet scannen.<br><b>Nicht teilen</b> – dieser Link zeigt den TV.</p><button class="hb">Schliessen</button></div>`; d.onclick = () => d.remove(); document.body.appendChild(d); };
  }

  function drawMusic() {
    const m = S.music; const lib = S.library;
    $('#music').innerHTML = `<div style="font-size:13px;min-height:18px">${S.tv.musicTitle ? '♪ ' + esc(S.tv.musicTitle) : `<span class="muted">${lib.length ? 'Keine Wiedergabe' : 'Noch keine Musik importiert'}</span>`}${S.tv.musicBlocked ? ' <span class="warn">(TV: Ton aktivieren!)</span>' : ''}</div>
      <div class="prog" style="margin:6px 0"><i style="width:${S.tv.musicDur ? (S.tv.musicTime / S.tv.musicDur) * 100 : 0}%"></i></div>
      <div class="row">${B('⏮', 'music', { cmd: 'prev' }, 'sm')}${B(m.playing ? '❚❚' : '▶', 'music', { cmd: 'toggle' }, 'sm gold')}${B('⏭', 'music', { cmd: 'next' }, 'sm')}${B('Zufall', 'music', { cmd: 'shuffle' }, 'sm ' + (m.shuffle ? 'on' : ''))}${B('Wiederholen', 'music', { cmd: 'repeat' }, 'sm ' + (m.repeat ? 'on' : ''))}</div>
      <div class="row"><select class="f" id="mcat">${MUSIC_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === m.category ? 'selected' : ''}>${c.name} (${lib.filter((t) => t.cat === c.id).length})</option>`).join('')}</select></div>
      <div class="row"><span class="muted" style="width:90px">🎵 Musik</span><input type="range" id="mvol" min="0" max="1" step="0.05" value="${m.volume}" style="flex:1"></div>
      ${[['voice', '🎙 Stimmen', 1], ['fx', '✨ Effekte', 0.8], ['ambience', '🔥 Atmosphäre', 0.5], ['film', '🎬 Filmton', 1], ['rate', '⏩ Sprechtempo', 1]].map(([k, l, d]) => `<div class="row"><span class="muted" style="width:90px">${l}</span><input type="range" class="vch" data-k="${k}" min="${k === 'rate' ? 0.7 : 0}" max="${k === 'rate' ? 1.3 : 1}" step="0.05" value="${S.volumes?.[k] ?? d}" style="flex:1"></div>`).join('')}
      ${S.spotify[m.category] ? `<div class="row"><a class="hb sm" href="${esc(S.spotify[m.category])}" target="_blank" rel="noopener">Spotify-Playlist öffnen ↗</a><span class="muted">läuft extern, nicht über die App</span></div>` : ''}`;
    $('#mcat').onchange = (e) => send('music', { cmd: 'category', value: e.target.value });
    $('#mvol').onchange = (e) => send('music', { cmd: 'volume', value: +e.target.value });
    $$('.vch').forEach((el) => (el.onchange = () => send('config:set', { key: 'volumes', value: { ...(S.volumes || {}), [el.dataset.k]: +el.value } })));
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
  const nameOf = (pid) => giftName(S, pid);
  const LIVE = {
    intro: () => `<h2>Intro</h2><p>${S.intro.video ? 'Importiertes Intro-Video wird abgespielt.' : 'Programmierte Kinosequenz (ca. 90 s) läuft – mit Glocken, Kamerafahrt, Namen, Titel und Begrüssung.'}</p><p class="muted">Überspringen = «Nächster Programmpunkt».</p>`,
    missions: () => `<h2>Missionen</h2><p>Jede Person erhält 3 geheime Missionen aus 3 verschiedenen Kategorien. Sie stehen privat auf dem Handy.</p><div class="row">${B('Neu verteilen', 'missions:deal', undefined, '', 'data-confirm="Alle Missionen neu verteilen?"')}</div>
      ${S.game.hostPlays ? '<p class="muted">Spieler-Modus aktiv: Zuteilung ausgeblendet (du spielst mit).</p>' : `<h3>Zuteilung (nur für dich sichtbar)</h3>${S.participants.map((p) => `<div class="pl" style="align-items:flex-start"><b style="width:80px">${esc(p.name)}</b><span style="flex:1">${(S.missions.assigned[p.id] || []).map((m) => esc(String(m).split('|').pop().trim())).join('<br>') || '—'}</span><span class="${O?.players?.[p.id] ? 'ok' : 'muted'}">${O?.players?.[p.id] ? 'Handy ✓' : 'kein Handy'}</span></div>`).join('')}`}
      <p class="muted">Wer kein Handy hat: Missionen diskret vorlesen oder aufschreiben.</p>`,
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
      return `<h2>DAS LETZTE LICHT</h2><p>Kapitel ${n.chapter} · <b>${esc(n.title)}</b> <span class="muted">(${esc(S.movie.node)})</span> ${S.movie.ended ? '<span class="ok">Film beendet</span>' : ''}</p>
      <p class="muted">${esc(n.synopsis)}</p>
      ${S.movie.awaitChoice ? `<div class="panel" style="border-color:var(--gold2)"><h2>Entscheidung</h2><p style="font-size:16px">${esc(n.choice.question)}</p><div class="row">${n.choice.options.map((o, i) => B(`${i ? 'B' : 'A'}: ${esc(o.label)}`, 'movie:choose', { option: i }, 'gold', `data-confirm="Entscheidung «${esc(o.label)}» bestätigen?"`)).join('')}</div></div>` : ''}
      <div class="row">${B('▶', 'movie:cmd', { cmd: 'play' })}${B('❚❚', 'movie:cmd', { cmd: 'pause' })}${B('−10 s', 'movie:cmd', { cmd: 'seek', value: -10 })}${B('+10 s', 'movie:cmd', { cmd: 'seek', value: 10 })}${B('Untertitel', 'movie:cmd', { cmd: 'subs' })}${B('Szene neu', 'movie:cmd', { cmd: 'restartNode' })}${B('Szene überspringen ›', 'movie:skipNode')}</div>
      <div class="row"><span class="muted">Zeit: ${fmt(S.tv.mediaTime)} / ${fmt(S.tv.mediaDur || n.duration)}</span></div>
      <h3>Verlauf</h3><p class="muted">${S.movie.history.map((h) => esc(h)).join(' → ')}</p>
      <div class="row">${B('Film neu starten', 'movie:restart', undefined, 'red sm', 'data-confirm="Film von vorn beginnen?"')}<select class="f" id="jump" style="width:auto"><option value="">Zu Szene springen …</option>${Object.entries(st.nodes).map(([id, x]) => `<option value="${id}">${id} · ${esc(x.title)}</option>`).join('')}</select></div>`; },
    review: () => `<h2>Jahresrückblick</h2><p>${S.review.video ? 'Fertig geschnittener Film wird abgespielt.' : `${S.review.items.length} Fotos/Videos als animierte Diashow.`}</p><div class="row">${B('Neu starten', 'review:restart')}</div>`,
    gameshow: () => gameCtrl(),
    escape: () => escapeCtrl(),
    reveal: () => { const mi = S.missions, i = mi.revealIndex, p = S.participants[i]; const list = p ? mi.assigned[p.id] || [] : []; const done = p ? mi.done[p.id] || [] : []; const self = p ? mi.self?.[p.id] || [] : [];
      return `<h2>Missionen auflösen</h2><div class="row">${B('‹ Person', 'missions:reveal', { index: i - 1 })}${B('Nächste Person ›', 'missions:reveal', { index: i + 1 }, 'gold')}</div>
      ${p ? `<p style="font-size:18px;margin-top:12px"><b>${esc(p.name)}</b> · Umschläge offen: ${mi.envelope}/3</p><div class="row">${mi.envelope < 3 ? B(`✉ Umschlag ${mi.envelope + 1} öffnen`, 'missions:envelope', { n: mi.envelope + 1 }, 'gold') : ''}${B('Alle schliessen', 'missions:envelope', { n: 0 }, 'sm')}</div>
        ${list.map((m, k) => `<div class="pl" style="align-items:flex-start"><span style="flex:1">${k + 1}. ${esc(String(m).split('|').pop().trim())} ${self[k] ? '<span class="muted">(selbst als erledigt markiert)</span>' : ''}</span>${B('✓ Erfüllt +100', 'missions:mark', { pid: p.id, i: k, done: true }, done[k] === true ? 'on sm' : 'sm gold')}${B('✗', 'missions:mark', { pid: p.id, i: k, done: false }, done[k] === false ? 'on sm' : 'sm red')}</div>`).join('')}` : '<p class="muted">Titelbild läuft. «Nächste Person» startet die Auflösung.</p>'}`; },
    gifts: () => { const g = S.gifts; const left = [...S.participants, ...GIFT_GROUPS].filter((p) => !g.order.includes(p.id)); const spinning = g.spin && conn.now() < g.spin.at + g.spin.dur;
      return `<h2>Bescherung · Glücksrad</h2><p>Gezogen: ${(spinning ? g.order.slice(0, -1) : g.order).map((id, k) => `<b>${k + 1}. ${esc(nameOf(id))}</b>`).join(' → ') || '—'}</p>
      <div class="row">${left.length ? B(spinning ? 'Rad dreht …' : '🎡 Glücksrad drehen', 'gifts:spin', undefined, 'gold') : ''}${g.order.length ? B('↶ Letzte Ziehung rückgängig', 'gifts:undo', undefined, 'sm', 'data-confirm="Letzte Ziehung zurücknehmen?"') : ''}${B('Neu beginnen', 'gifts:reset', undefined, 'sm red', 'data-confirm="Bescherung neu beginnen?"')}</div>
      ${left.length ? `<h3>Manuell wählen (Rad landet auf dieser Person)</h3><div class="row">${left.map((p) => B(esc(p.name), 'gifts:spin', { pid: p.id }, 'sm')).join('')}</div>` : ''}
      <div class="row" style="margin-top:12px">${B(g.finale ? 'Abschluss ausblenden' : '✨ «Frohe Weihnachten, ' + esc(S.settings.family) + '» + Kaminmodus', 'gifts:finale', { on: !g.finale }, g.finale ? 'sm' : 'gold')}</div>`; },
  };
  function escapeCtrl() {
    const e = S.escape; const ri = escCurrent(e); const r = ESC_RIDDLES[ri];
    if (!e.started) return `<h2>Escape-Room «Der verschlossene Weihnachtskoffer»</h2><p>Gespielt wird am Fernseher mit Maus/Trackpad. 8 Rätsel, ca. 25–30 Minuten. Die Lösungen stehen in ESCAPE_ROOM_SOLUTIONS.md.</p><div class="row">${B('Escape-Room starten', 'escape:start', undefined, 'gold')}</div>`;
    const solved = ESC_RIDDLES.filter((x) => e.flags[x.id]).length;
    return `<h2>Escape-Room</h2><p>${e.solvedAt ? '<span class="ok">Gelöst!</span>' : `Gelöst: ${solved}/8 · Aktuell: <b>${esc(r?.title || '')}</b>`} · Zeit: ${fmt((conn.now() - e.startedAt) / 1000)} · Hinweise: ${e.hintsUsed}</p>
      ${e.solvedAt ? '' : `<h3>Hinweis am Fernseher zeigen</h3><div class="row">${[1, 2, 3].map((l) => B(`Stufe ${l}${l === 3 ? ' (Lösung)' : ''}`, 'escape:hint', { level: l }, e.hint.level === l && e.hint.riddle === ri ? 'on' : l === 3 ? 'sm red' : 'sm')).join('')}${B('Ausblenden', 'escape:hint', { level: 0 }, 'sm')}</div>
      ${S.game.hostPlays ? '<p class="muted">Spieler-Modus: Lösungen ausgeblendet.</p>' : `<p class="muted">Lösung (nur Regie): ${esc(r?.hints[2] || '')}</p>`}`}
      <p class="muted">Letzte Meldung am TV: «${esc(e.msg)}»</p><p class="muted">Inventar: ${e.inv.join(', ') || '—'}</p>
      <div class="row">${B('Neu beginnen', 'escape:reset', undefined, 'sm red', 'data-confirm="Escape-Room zurücksetzen?"')}</div>`;
  }
  function gameCtrl() {
    const g = S.game, round = g.rounds[g.round], hp = g.hostPlays; const sol = (x) => (hp ? '<span class="muted">(ausgeblendet – Spieler-Modus)</span>' : x);
    let h = `<h2>Spielshow</h2><div class="row">${g.rounds.map((r, i) => B(`${i + 1}. ${esc(r.title)}`, 'game:round', { round: i }, i === g.round ? 'on' : '')).join('')}</div>
      <div class="row">${B('🏆 Siegerehrung', 'game:final', undefined, 'gold', 'data-confirm="Siegerehrung starten?"')}${g.state === 'final' ? B(`Nächster Platz aufdecken (${g.finalStep}/${S.participants.length})`, 'game:finalStep', { step: (g.finalStep || 0) + 1 }, 'gold') + `<button class="hb" id="urk">🖨 Siegerurkunde</button>` : ''}
      <label class="muted" style="margin-left:auto"><input type="checkbox" id="hostPlays" ${hp ? 'checked' : ''}> Spieler-Modus (ich spiele mit – Lösungen verstecken)</label></div>
      <div class="row">${g.teams.on ? `<span class="muted">${esc(g.teams.names.A)}: ${g.teams.A.map(nameOf).join(', ')} · ${esc(g.teams.names.B)}: ${g.teams.B.map(nameOf).join(', ')}</span>${B('Neu auslosen', 'game:teams', undefined, 'sm')}${B('Teams aus', 'game:teamsOff', undefined, 'sm')}` : B('Zwei Teams auslosen', 'game:teams', undefined, 'sm')}</div>`;
    if (round && g.state !== 'final') {
      h += `<div class="panel" style="margin-top:12px"><h3 style="margin-top:0">${esc(round.title)}</h3>`;
      if (round.type === 'quiz' || round.type === 'estimate' || round.type === 'buzzer') {
        const q = round.questions[g.q]; const ans = g.answers[g.round + ':' + g.q] || {};
        h += `<div class="row">${B('🎲 Nächste Frage (zufällig)', 'game:nextq', undefined, 'gold')}<span class="muted">${round.count || round.questions.length} Fragen im Pool · empfohlen ${round.plan} pro Abend</span></div>`;
        if (q) {
          const opts = q.players ? S.participants.map((p) => p.name) : q.options || [];
          h += `<p style="font-size:17px">${esc(q.q)}</p>`;
          if (round.type === 'quiz' && !q.free && !q.players) h += `<p class="muted">Richtig: ${sol(esc(opts[q.correct]))}${q.ref ? ' · ' + esc(q.ref) : ''}</p>`;
          if (round.type === 'estimate') h += `<p class="muted">Lösung: ${sol(`${esc(q.answer)} ${esc(q.unit || '')}`)}${!q.answer ? ' <span class="warn">Lösung fehlt – unter «Inhalte» eintragen</span>' : ''}</p>`;
          h += `<div class="row">${g.state === 'open' ? B('Schliessen', 'game:close') : g.state !== 'revealed' ? B('Öffnen 30 s', 'game:open', { seconds: 30 }, 'gold') + B('Öffnen 60 s', 'game:open', { seconds: 60 }) + B('Ohne Zeit', 'game:open', { seconds: 0 }, 'sm') : ''}
            ${g.state !== 'revealed' && round.type !== 'buzzer' && !(q.players || q.free) ? B('Auflösen', 'game:reveal', undefined, 'gold') : ''}</div>`;
          if (q.players && g.state !== 'revealed') h += `<h3>Richtige Antwort wählen & auflösen</h3><div class="row">${opts.map((o, i) => B(esc(o), 'game:reveal', { correct: i }, 'sm gold')).join('')}</div>`;
          if (q.free && g.state !== 'revealed') h += `<div class="row">${B('Antworten zeigen', 'game:reveal', undefined, 'gold')}</div>`;
          if (q.free && g.state === 'revealed') h += `<h3>Punkte vergeben (${round.points})</h3>${Object.entries(ans).map(([pid, a]) => `<div class="pl"><span style="flex:1"><b>${esc(nameOf(pid))}</b>: ${esc(a.value)}</span>${B('+' + round.points, 'game:award', { pid, points: round.points, why: 'Familienquiz' }, 'sm gold')}</div>`).join('')}`;
          if (round.type === 'buzzer') h += `<h3>Buzzer</h3>${g.buzz.map((b, i) => `<div class="pl"><b style="flex:1">${i + 1}. ${esc(nameOf(b.pid))}</b>${B('✓ +100', 'game:award', { pid: b.pid, points: 100 }, 'sm gold')}</div>`).join('')}`;
          if (round.type !== 'buzzer') h += `<h3>Antworten ${hp && g.state !== 'revealed' ? '(nur Anzahl)' : '(privat)'}</h3>${S.participants.map((p) => `<div class="pl"><span style="width:80px">${esc(p.name)}</span><span style="flex:1">${ans[p.id] ? (hp && g.state !== 'revealed' ? '✓ abgegeben' : esc(round.type === 'quiz' && !q.free ? 'ABCDEFGH'[ans[p.id].value] + ' · ' + opts[ans[p.id].value] : ans[p.id].value)) : '<span class="muted">—</span>'}</span>${!ans[p.id] && g.state === 'open' && !hp ? (round.type === 'quiz' && !q.free ? opts.map((_, i) => B('ABCDEFGH'[i], 'answer', { pid: p.id, value: i }, 'sm')).join('') : `<input class="f est" data-pid="${p.id}" style="width:110px" placeholder="eintragen ↵">`) : ''}</div>`).join('')}<p class="muted">Ohne Handy: Antwort hier stellvertretend eintragen.</p>`;
        }
      }
      if (round.type === 'millionaire') {
        const m = g.mil; const q = m && round.questions[m.qi];
        if (m?.auto) h += `<p><b>Läuft automatisch:</b> alle spielen mit, 10 Fragen à 25 Sekunden. ${({ intro: 'Startet gleich …', reading: `Frage ${m.level + 1} wird vorgelesen …`, open: `Frage ${m.level + 1} – ${m.count ?? Object.keys(m.ans || {}).length} von ${S.participants.length} haben geantwortet`, revealed: `Frage ${m.level + 1} aufgelöst`, done: 'Fertig – alle 10 Fragen gespielt.' })[m.state]}</p>
            ${q && m.state !== 'done' ? `<p style="font-size:16px">${esc(q.q || '')}</p><p class="muted">Richtig: ${sol(esc(q.options?.[q.correct] || ''))}</p>` : ''}
            <div class="row">${m.state !== 'done' ? B('⏭ Sofort weiter', 'mil:skip', undefined, 'gold') : ''}${B('↺ Millionär neu starten', 'game:round', { round: g.round })}</div>`;
        else if (!m) h += `<p>Wähle einen Kandidaten. Jede Person kommt höchstens einmal dran (${g.milDone.length} gespielt).</p><div class="row">${B('🎲 Zufälliger Kandidat', 'mil:start', { pid: 'random' }, 'gold')}${S.participants.map((p) => B(esc(p.name) + (g.milDone.includes(p.id) ? ' ✓' : ''), 'mil:start', { pid: p.id }, 'sm')).join('')}</div>`;
        else {
          h += `<p><b>${esc(nameOf(m.pid))}</b> · Stufe ${m.level + 1} · Status: ${({ ask: 'antwortet', locked: 'eingeloggt', right: 'richtig', wrong: 'falsch', won: 'gewonnen', stopped: 'ausgestiegen' })[m.state]}</p><p style="font-size:16px">${esc(q?.q || '')}</p>
            <p class="muted">Richtig: ${sol(esc(q?.options[q.correct] || ''))}</p>
            <div class="row">${m.state === 'ask' ? q.options.map((o, i) => m.hidden.includes(i) ? '' : B(`${'ABCD'[i]}: ${esc(o)}`, 'mil:answer', { value: i }, 'sm', 'data-confirm="Antwort für den Kandidaten einloggen?"')).join('') : ''}</div>
            <div class="row">${m.state === 'locked' ? B('Auflösen', 'mil:reveal', undefined, 'gold') : ''}${m.state === 'right' ? B('Nächste Stufe ›', 'mil:next', undefined, 'gold') : ''}${m.state === 'ask' ? ['fifty', 'family', 'swap'].map((k) => m.jokers[k] ? B({ fifty: '50:50', family: 'Familienjoker', swap: 'Frage tauschen' }[k], 'mil:joker', { kind: k }, 'sm') : '').join('') + (m.level ? B(`Aussteigen (${round.ladder[m.level - 1]})`, 'mil:stop', undefined, 'sm', 'data-confirm="Kandidat steigt aus?"') : '') : ''}${['right', 'wrong', 'won', 'stopped'].includes(m.state) || m.state === 'ask' ? B('Kandidat beenden', 'mil:end', undefined, 'sm red', 'data-confirm="Kandidat beenden?"') : ''}</div>`;
        }
      }
      if (round.type === 'buzz') {
        const b = g.bz; const q = b && round.questions[b.qi];
        h += `<p><b>Läuft automatisch.</b> ${b ? ({ intro: 'Startet gleich …', reading: `Frage ${b.n}: wird gezeigt`, open: `Frage ${b.n}: Buzzer frei`, answering: `Frage ${b.n}: ${esc(nameOf(b.pid))} antwortet`, result: `Frage ${b.n}: aufgelöst`, done: 'Fertig.' })[b.state] : ''}</p>`;
        if (q && !hp) h += `<p class="muted">Lösung: ${esc(q.options?.[q.correct] || '')}</p>`;
        if (b?.last && ['wrong', 'late', 'allwrong'].includes(b.last.kind) && b.last.pid) h += `<p>Letzte Antwort von ${esc(nameOf(b.last.pid))}: «${esc(b.last.given || '–')}» → falsch gewertet ${B('Doch richtig ✓', 'bz:override', undefined, 'sm')}</p>`;
        h += `<div class="row">${b && b.state !== 'done' ? B('⏭ Sofort weiter', 'bz:skip', undefined, 'gold') : ''}${B('↺ Runde neu starten', 'game:round', { round: g.round })}</div>`;
      }
      if (round.type === 'taboo') {
        const tb = g.taboo; const card = tb && round.questions[tb.card];
        if (tb?.auto) h += `<p><b>Läuft automatisch:</b> ${tb.turns} von ${round.plan || 4} Zügen. Die erklärende Person startet und wertet am eigenen Handy. ${tb.state === 'ready' ? B('▶ Start für ' + esc(nameOf(tb.explainer)), 'taboo:go', undefined, 'sm') : ''}</p>`;
        h += `<div class="row">${tb?.state === 'run' ? '' : B(`▶ ${esc(g.teams.names.A)} startet (60 s)`, 'taboo:turn', { team: 'A' }, 'gold') + B(`▶ ${esc(g.teams.names.B)} startet (60 s)`, 'taboo:turn', { team: 'B' }, 'gold')}</div>`;
        if (tb?.state === 'run') h += `<p><b>${esc(nameOf(tb.explainer))}</b> erklärt · <span id="tbt"></span> · ${tb.turnPts} erraten</p>${hp ? '' : `<p style="font-size:18px">Karte: <b>${esc(card?.q || '')}</b> <span class="muted">– verboten: ${esc((card?.taboo || []).join(', '))}</span></p>`}
          <div class="row">${B('✓ Erraten (+25 je Teammitglied)', 'taboo:correct', undefined, 'gold')}${B('Überspringen / Tabu-Wort', 'taboo:skip')}${B('Runde beenden', 'taboo:end', undefined, 'sm red')}</div>`;
        if (tb) h += `<p class="muted">Ergebnis: ${esc(g.teams.names.A)} ${tb.results.A} · ${esc(g.teams.names.B)} ${tb.results.B} (Teampunkte)</p>`;
      }
      if (round.type === 'fivesec') {
        const f = g.five; const q = f && round.questions[f.qi];
        h += `<div class="row">${B('Nächste Person & Aufgabe ›', 'five:next', undefined, 'gold')}${S.participants.map((p) => B(esc(p.name), 'five:next', { pid: p.id }, 'sm')).join('')}</div>`;
        if (f?.pid) h += `<p><b>${esc(nameOf(f.pid))}</b>: ${esc(q?.q || '')}</p><div class="row">${f.state === 'ready' ? B('▶ 5 Sekunden starten', 'five:go', undefined, 'gold') : ''}${['run', 'ready'].includes(f.state) ? B('✓ Geschafft +50', 'five:judge', { ok: true }, 'gold') + B('✗ Nicht geschafft', 'five:judge', { ok: false }, 'red') : ''}</div>`;
      }
      h += `<div class="row" style="margin-top:10px">${B('Zur Rundenübersicht am TV', 'game:round', { round: g.round }, 'sm')}</div></div>`;
    }
    h += `<h3>Punkte (manuell korrigierbar)</h3>${S.participants.map((p) => `<div class="pl"><span style="flex:1">${esc(p.name)}</span><input class="f scoreIn" data-pid="${p.id}" value="${g.scores[p.id] || 0}" style="width:80px">${B('+50', 'game:award', { pid: p.id, points: 50 }, 'sm')}${B('−50', 'game:award', { pid: p.id, points: -50 }, 'sm')}</div>`).join('')}
      <div class="row">${B('Alle Punkte zurücksetzen', 'game:resetScores', undefined, 'sm red', 'data-confirm="Wirklich alle Punkte löschen?"')}</div>
      <h3>Verlauf</h3><div class="muted" style="max-height:140px;overflow:auto">${g.log.slice(0, 15).map((l) => `${esc(nameOf(l.pid))}: ${l.pts > 0 ? '+' : ''}${l.pts} · ${esc(l.why)}`).join('<br>')}</div>`;
    return h;
  }
  function bindLive(it) {
    $('#jump') && ($('#jump').onchange = (e) => e.target.value && send('movie:jump', { node: e.target.value }));
    $$('.est').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') send('answer', { pid: inp.dataset.pid, value: inp.value }); }));
    $$('.scoreIn').forEach((inp) => inp.addEventListener('change', () => send('game:setScore', { pid: inp.dataset.pid, value: inp.value })));
    $('#hostPlays') && ($('#hostPlays').onchange = (e) => send('game:hostPlays', { on: e.target.checked }));
    $('#urk') && ($('#urk').onclick = () => printCertificate(S));
    if ($('#tbt')) { clearInterval(window._tbt); window._tbt = setInterval(() => { const el = $('#tbt'); if (!el || !S.game.taboo) return clearInterval(window._tbt); el.textContent = Math.max(0, Math.ceil((S.game.taboo.endsAt - conn.now()) / 1000)) + ' s'; }, 250); }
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
    add(conn.mode === 'server' || conn.mode === 'relay-host' ? true : 'warn', 'Verbindung für Handys', conn.mode === 'server' ? 'Laptop-Server – Handys im WLAN' : conn.mode === 'relay-host' ? 'Über Internet (Supabase) – Handys per QR-Code' : 'Keine Verbindung zu Supabase – Internet prüfen');
    add(tvOk ? true : false, 'TV verbunden', tvOk ? (S.tv.audioUnlocked ? 'Ton aktiv' : 'Ton am TV einmal aktivieren') : 'TV-Fenster öffnen');
    add(Object.keys(O?.players || {}).length ? true : 'warn', 'Handys verbunden', `${Object.keys(O?.players || {}).length} von ${S.participants.length}`);
    add(location.protocol === 'https:' || location.hostname === 'localhost' ? true : 'warn', 'Sichere Verbindung (für PWA-Installation)', location.protocol === 'https:' ? 'HTTPS aktiv' : 'Im WLAN ohne HTTPS funktioniert alles, nur die Installation als App ist eingeschränkt');
    MUSIC_CATEGORIES.forEach((c) => { const n = S.library.filter((t) => t.cat === c.id).length; add(n ? true : 'warn', `Musik «${c.name}»`, n ? `${n} Titel` : 'keine Titel importiert'); });
    for (const sg of S.songs) { const lines = sg.verses.flat().length; const has = await check(sg.audio); const cues = (sg.cues || []).filter((x) => x != null).length; add(has ? true : false, `Lied «${esc(sg.title)}» – Instrumentalaufnahme`, has ? '' : 'fehlt (unter «Lieder & Timecodes» importieren)'); add(cues === lines ? true : false, `Lied «${esc(sg.title)}» – Zeitmarken`, `${cues} / ${lines} Zeilen synchronisiert${cues === lines ? '' : ' – Synchronisation noch nicht fertig'}`); }
    add(S.intro.video ? (await check(S.intro.video)) : 'warn', 'Intro-Video', S.intro.video ? '' : 'optional – sonst läuft die programmierte Kinosequenz');
    const nodes = Object.entries(S.story?.nodes || {}); const miss = []; for (const [id, n] of nodes) if (!(await check(n.video))) miss.push(id);
    add(!miss.length, `Kinofilm – Videos`, miss.length ? `${miss.length} von ${nodes.length} Szenen fehlen: ${miss.join(', ')}` : 'alle vorhanden');
    const mk = modKeys(); const clips = mk.filter(([k]) => S.moderator?.clips?.[k]).length;
    add(clips === mk.length ? true : 'warn', 'Moderator-Stimme (ElevenLabs-Aufnahmen)', `${clips} von ${mk.length} Aufnahmen – fehlende spricht die Computerstimme`);
    const fam = S.game.rounds[0]?.questions || []; add(fam.length >= 6 ? true : 'warn', 'Familienquiz-Fragen', `${fam.length} Fragen`);
    const own = (S.game.rounds[2]?.questions || []).filter((q) => q.q.startsWith('Unsere Frage')); add(own.every((q) => q.answer) ? true : 'warn', 'Eigene Schätzfragen', own.every((q) => q.answer) ? 'Lösungen eingetragen' : 'Lösungen am Abend unter «Inhalte» eintragen (z. B. Lichter am Baum)');
    add((S.missions.pool || []).length >= S.participants.length * 3 ? true : false, 'Geheime Missionen', `${(S.missions.pool || []).length} im Pool, ${S.participants.length * 3} nötig`);
    add(S.program.at(-1)?.type === 'gifts' ? true : false, 'Bescherung als letzter Programmpunkt');
    add(S.participants.length >= 2 ? true : false, 'Teilnehmende', S.participants.map((p) => p.name).join(', '));
    add(S.book.pages.some((p) => p.text || p.image) ? true : 'warn', 'Weihnachtsbuch', 'Bilder/Texte zur Geschichte optional');
    add('warn', 'Netflix-Verfügbarkeit', 'Filme vor Weihnachten in der Schweiz prüfen (Links öffnen Netflix-Suche)');
    add(S.selectedFilm >= 0 ? true : 'warn', 'Netflix-Film ausgewählt', S.films[S.selectedFilm]?.title || 'noch nicht – kann auch live gewählt werden');
    const okN = rows.filter((r) => r.includes('class="ok"')).length; m.innerHTML = `<div class="panel"><h2>🎄 Weihnachts-Readiness-Check · ${Math.round(100 * okN / rows.length)} % bereit</h2><p class="muted">✓ bereit · ! empfohlen · ✗ fehlt noch</p><ul class="check-list" style="list-style:none;padding:0">${rows.join('')}</ul><div class="row" style="margin-top:12px"><button class="hb" id="rechk">Erneut prüfen</button></div></div>`;
    if (conn.mode !== 'server') {
      m.insertAdjacentHTML('afterbegin', `<div class="panel"><h2>📁 Medien auf diesen Laptop laden</h2><p class="muted">Film, Stimmen, Hintergründe und Musik bleiben privat in diesem Browser – sie werden nicht ins Internet hochgeladen. Wähle den Ordner <b>weihnachten2026/media</b>. Der Fernseher muss an diesem Laptop hängen (HDMI) oder im gleichen Browser laufen.</p><div class="row"><label class="hb gold">Medienordner wählen<input type="file" id="mediaDir" webkitdirectory multiple hidden></label><span id="mediaProg" class="muted"></span></div></div>`);
      const F = await import('./filmload.js'); const fst = () => F.film.state === 'load' ? `Wird geladen … ${F.film.pct} %` : F.film.state === 'ready' ? '✓ Film ist geladen – alles bereit' : F.film.state === 'error' ? '⚠️ ' + F.film.error : F.filmCode() ? 'Prüfe Film …' : 'Noch kein Film-Code';
      m.insertAdjacentHTML('afterbegin', `<div class="panel"><h2>🎬 Unser Film</h2><p class="muted">Der Film kommt verschlüsselt von der Webseite. Mit dem geheimen Film-Link oder dem Film-Code wird er hier einmal geladen (rund 400 MB) und läuft danach auch ohne Internet.</p><div class="row"><input class="f" id="filmC" placeholder="Film-Code oder Film-Link" autocomplete="off" style="max-width:340px"><button class="hb gold" id="filmGo">Film laden</button><span id="filmSt" class="muted">${fst()}</span></div></div>`);
      $('#filmGo').onclick = () => { if ($('#filmC').value.trim() && !F.setFilmCode($('#filmC').value)) return toast('Der Film-Code stimmt nicht'); $('#filmC').value = ''; if (!F.filmCode()) return toast('Bitte zuerst den Film-Code einfügen'); F.startFilm(); };
      addEventListener('film-progress', () => { const e = $('#filmSt'); if (e) e.textContent = fst(); });
      $('#mediaDir').onchange = async (e) => { const { importMediaFiles } = await import('./net.js'); const pr = $('#mediaProg'); const r = await importMediaFiles(e.target.files, (n, t, f) => { pr.textContent = `${n} / ${t} · ${f}`; }); pr.textContent = `✓ ${r.n} Dateien (${Math.round(r.bytes / 1e6)} MB) geladen`; toast('Medien geladen'); setTimeout(() => drawPrep(), 1500); };
    }
    $('#rechk').onclick = () => drawPrep();
  }

  // ---------- Inhalte ----------
  function saveCfg(key, value) { return send('config:set', { key, value }).then((r) => r?.ok && toast('Gespeichert')); }
  async function upload(file, dir) { toast('Lade hoch: ' + file.name); try { const src = await conn.upload(file, dir); toast('Hochgeladen'); return src; } catch (e) { toast('Fehler: ' + e.message); return null; } }
  const fileBtn = (id, accept, multi) => `<input type="file" id="${id}" accept="${accept}" ${multi ? 'multiple' : ''} style="max-width:260px">`;

  // Moderator-Anlässe: [Schlüssel, Beschriftung, automatischer Text]
  function modKeys() {
    const types = [['intro', 'Begrüssung / Intro'], ['missions', 'Missionen'], ['netflix', 'Weihnachtsfilm'], ['apero', 'Apéro'], ['book', 'Weihnachtsgeschichte'], ['dessert', 'Dessert'], ['gameshow', 'Spielshow'], ['escape', 'Escape-Room'], ['reveal', 'Missionen-Auflösung'], ['gifts', 'Bescherung (Intro)']];
    return [...types.map(([t, l]) => { const it = S.program.find((x) => x.type === t); return ['item_' + t, l, it ? `${it.title}. ${it.subtitle}.` : '']; }),
      ...S.participants.map((p) => ['gift:' + p.name, 'Glücksrad: ' + p.name, `${p.name}! Du bist an der Reihe. Frohe Weihnachten, ${p.name}!`]),
      ['finale', 'Schluss «Frohe Weihnachten»', `Frohe Weihnachten, ${S.settings.family}. Was für ein wundervoller Abend.`]];
  }
  function drawContent() {
    const m = $('#main');
    m.innerHTML = `
    <div class="panel"><h2>Programm</h2>${S.program.map((p, i) => `<div class="row"><input class="f pt" data-i="${i}" data-k="time" value="${esc(p.time)}" style="width:70px"><input class="f pt" data-i="${i}" data-k="title" value="${esc(p.title)}" style="flex:1"><input class="f pt" data-i="${i}" data-k="subtitle" value="${esc(p.subtitle)}" style="flex:1.4"></div>`).join('')}<div class="row" style="margin-top:10px"><button class="hb gold" id="svProg">Programm speichern</button></div></div>
    <div class="panel"><h2>Intro</h2><label class="l">Begrüssungstext (Moderatorstimme)</label><textarea class="f" id="welcome">${esc(S.intro.welcome)}</textarea><label class="l">Professionelles Intro-Video (optional)</label><div class="row">${fileBtn('introVid', 'video/*')}<span class="muted">${esc(S.intro.video || 'keins – programmierte Sequenz')}</span>${S.intro.video ? '<button class="hb sm red" id="introClr">entfernen</button>' : ''}</div><div class="row" style="margin-top:10px"><button class="hb gold" id="svIntro">Speichern</button></div></div>
    <div class="panel"><h2>Netflix-Filme</h2><div id="films">${S.films.map((f, i) => `<div class="row" style="border-bottom:1px solid rgba(255,255,255,.06);padding-bottom:8px"><input class="f ff" data-i="${i}" data-k="title" value="${esc(f.title)}" style="flex:1"><input class="f ff" data-i="${i}" data-k="duration" value="${esc(f.duration)}" style="width:110px"><input class="f ff" data-i="${i}" data-k="url" value="${esc(f.url)}" style="flex:1.4"><textarea class="f ff" data-i="${i}" data-k="desc" style="min-height:44px">${esc(f.desc)}</textarea><input class="f ff" data-i="${i}" data-k="cover" value="${esc(f.cover)}" placeholder="Cover-Bild-URL oder Upload" style="flex:1">${fileBtn('cov' + i, 'image/*')}<button class="hb sm red" data-rmf="${i}">Entfernen</button></div>`).join('')}</div><div class="row" style="margin-top:10px"><button class="hb" id="addFilm">+ Film</button><button class="hb gold" id="svFilms">Filme speichern</button></div><p class="muted">Cover-Bilder bitte nur aus eigener, rechtmässiger Quelle verwenden.</p></div>
    <div class="panel"><h2>Weihnachtsbuch</h2><label class="l">Titel</label><input class="f" id="bookT" value="${esc(S.book.title)}"><div id="pages">${S.book.pages.map((p, i) => `<div style="border-top:1px solid rgba(255,255,255,.08);margin-top:10px;padding-top:8px"><div class="row"><b>Seite ${i + 1}</b><input class="f bp" data-i="${i}" data-k="title" value="${esc(p.title)}" style="flex:1"><button class="hb sm red" data-rmp="${i}">✕</button></div><textarea class="f bp" data-i="${i}" data-k="text">${esc(p.text)}</textarea><div class="row">Bild/Video: ${fileBtn('pg' + i, 'image/*,video/*')}<span class="muted">${esc(p.image || '—')}</span></div></div>`).join('')}</div><div class="row" style="margin-top:10px"><button class="hb" id="addPage">+ Seite</button><button class="hb gold" id="svBook">Buch speichern</button></div></div>
    <div class="panel"><h2>Gebet</h2><label class="l">Bibelstelle (optional)</label><textarea class="f" id="pv">${esc(S.prayer.verse)}</textarea><input class="f" id="pr" value="${esc(S.prayer.ref)}" placeholder="Stellenangabe"><div class="row" style="margin-top:10px"><button class="hb gold" id="svPrayer">Speichern</button></div></div>
    <div class="panel"><h2>Geheime Missionen</h2><label class="l">Eine Mission pro Zeile</label><textarea class="f" id="mpool" style="min-height:180px">${esc((S.missions.pool || []).join('\n'))}</textarea><div class="row" style="margin-top:10px"><button class="hb gold" id="svMis">Speichern</button>${B('Jetzt neu verteilen', 'missions:deal', undefined, '', 'data-confirm="Missionen neu verteilen?"')}</div></div>
    <div class="panel"><h2>Persönliches Familienquiz</h2><p class="muted">Eine Frage pro Zeile. Normale Zeile = Antworten sind die Namen der Familie (richtige Person wählst du beim Auflösen). «frei:» am Anfang = freie Antwort, du vergibst die Punkte. Am besten heimlich ausfüllen!</p>
      <textarea class="f" id="famq" style="min-height:200px">${esc(S.game.rounds[0].questions.map((q) => (q.free ? 'frei: ' : '') + q.q).join('\n'))}</textarea>
      <h3>Unsere eigenen Schätzfragen (Lösung erst am Abend eintragen)</h3>${S.game.rounds[2].questions.map((q, i) => (q.q.startsWith('Unsere Frage') ? `<div class="row"><span style="flex:1">${esc(q.q.replace(/ \(Lösung.*\)/, ''))}</span><input class="f estA" data-i="${i}" value="${q.answer || ''}" placeholder="Lösung" style="width:110px"></div>` : '')).join('')}
      <div class="row" style="margin-top:10px"><button class="hb gold" id="svFam">Speichern</button></div></div>
    <div class="panel"><h2>Moderator</h2><p class="muted">Emotionale Stimme: Lade pro Anlass eine Sprachaufnahme hoch (z. B. von ElevenLabs, MP3). Ohne Aufnahme spricht die Computerstimme den Text. Bei Essen, Gebet, Liedern und Film schweigt der Moderator immer.</p>
      <label class="row"><input type="checkbox" id="modOn" ${S.moderator?.enabled !== false ? 'checked' : ''}> Moderator eingeschaltet</label>
      ${modKeys().map(([k, label, def]) => `<div class="row" style="border-top:1px solid rgba(255,255,255,.06);padding-top:6px"><b style="width:170px">${esc(label)}</b><input class="f modT" data-k="${k}" value="${esc(S.moderator?.texts?.[k] || '')}" placeholder="${esc(def)}" style="flex:1">${fileBtn('mod_' + k.replace(/[^a-z0-9]/gi, '_'), 'audio/*')}<span class="${S.moderator?.clips?.[k] ? 'ok' : 'muted'}">${S.moderator?.clips?.[k] ? '🎙 Aufnahme ✓' : 'keine Aufnahme'}</span>${S.moderator?.clips?.[k] ? `<button class="hb sm red" data-modclr="${esc(k)}">✕</button>` : ''}</div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="hb gold" id="svMod">Texte speichern</button></div></div>
    <details class="panel"><summary><b>Alle Spielshow-Fragen bearbeiten (JSON – zeigt alle Lösungen!)</b></summary><p class="muted">Nicht öffnen, wenn du mitspielst. Typen: quiz (options, correct = Index ab 0, ref), millionaire (level 1–10), estimate (answer, unit), taboo (taboo-Wörter), fivesec.</p><textarea class="f" id="gjson" style="min-height:260px;font-family:monospace;font-size:12px">${esc(JSON.stringify(S.game.rounds, null, 1))}</textarea><div class="row" style="margin-top:10px"><button class="hb gold" id="svGame">Speichern</button></div></details>`;
    const prog = JSON.parse(JSON.stringify(S.program)), films = JSON.parse(JSON.stringify(S.films)), book = JSON.parse(JSON.stringify(S.book));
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
    $('#svMis').onclick = () => saveCfg('missionPool', $('#mpool').value.split('\n').map((x) => x.trim()).filter(Boolean));
    $('#svFam').onclick = () => {
      const rounds = JSON.parse(JSON.stringify(S.game.rounds));
      rounds[0].questions = $('#famq').value.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => (/^frei:/i.test(x) ? { q: x.replace(/^frei:\s*/i, ''), free: true } : { q: x, players: true }));
      $$('.estA').forEach((el) => { const v = Number(String(el.value).replace(',', '.')); rounds[2].questions[+el.dataset.i].answer = isFinite(v) ? v : 0; });
      saveCfg('gameRounds', rounds);
    };
    $('#svMod').onclick = () => { const texts = {}; $$('.modT').forEach((el) => { if (el.value.trim()) texts[el.dataset.k] = el.value.trim(); }); saveCfg('moderator', { ...S.moderator, enabled: $('#modOn').checked, texts }); };
    $('#modOn').onchange = (e) => saveCfg('moderator', { ...S.moderator, enabled: e.target.checked });
    modKeys().forEach(([k]) => { const el = $('#mod_' + k.replace(/[^a-z0-9]/gi, '_')); if (el) el.onchange = async (e) => { const src = await upload(e.target.files[0], 'voice'); if (src) saveCfg('moderator', { ...S.moderator, clips: { ...(S.moderator?.clips || {}), [k]: src } }).then(drawContent); }; });
    $$('[data-modclr]').forEach((b) => (b.onclick = () => { const clips = { ...(S.moderator?.clips || {}) }; delete clips[b.dataset.modclr]; saveCfg('moderator', { ...S.moderator, clips }).then(drawContent); }));
    $('#svGame').onclick = () => { try { const v = JSON.parse($('#gjson').value); if (!Array.isArray(v)) throw 0; saveCfg('gameRounds', v); } catch { toast('JSON ist ungültig'); } };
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
    m.innerHTML = `<div class="panel"><h2>DAS LETZTE LICHT – Medien</h2><p>${esc(st.note || '')}</p><p class="muted">Geplante Länge Route A: ca. ${Math.round(mainPath / 60)} Minuten Filmmaterial. Es wird kein Film vorgetäuscht: fehlende Szenen sind unten rot markiert und zeigen auf dem TV nur eine Platzhaltertafel.</p>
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
      <div class="panel"><h2>E-Mail für die Siegerurkunde</h2><p class="muted">Der Sieger der Spielshow kann seine Urkunde am Handy per E-Mail anfordern. Dafür braucht der Laptop ein E-Mail-Konto zum Versenden. Bei Gmail: <b>smtp.gmail.com</b>, Port <b>465</b> und ein <b>App-Passwort</b> (Google-Konto → Sicherheit → App-Passwörter). Das Passwort bleibt nur auf diesem Laptop und wird nie angezeigt.</p>
        <p id="mStat" class="muted"></p>
        <div class="row"><input class="f" id="mHost" placeholder="Server, z. B. smtp.gmail.com"><input class="f" id="mPort" placeholder="465" style="max-width:90px"></div>
        <div class="row"><input class="f" id="mUser" type="email" placeholder="Absender-E-Mail" autocomplete="off"><input class="f" id="mPass" type="password" placeholder="App-Passwort" autocomplete="new-password"></div>
        <div class="row"><input class="f" id="mTest" type="email" placeholder="Test an (optional)"><button class="hb gold" id="mSave">Speichern</button><button class="hb sm red" id="mClear">Entfernen</button></div></div>
      <div class="panel"><h2>Sicherung</h2><div class="row"><button class="hb" id="exp">Gesamten Stand exportieren</button><label class="hb">Importieren<input type="file" id="imp" accept=".json" hidden></label>${B('Alles zurücksetzen', 'reset', undefined, 'red', 'data-confirm="ALLES zurücksetzen (Inhalte, Punkte, Verbindungen)? Medien-Dateien bleiben erhalten."')}</div></div>`;
    $('#sSave').onclick = () => { const v = {}; ['family', 'subtitle', 'date', 'startTime', 'graphics', 'voice', 'publicUrl'].forEach((k) => (v[k] = $('#s_' + k).value)); v.reducedMotion = $('#s_reducedMotion').checked; v.tts = $('#s_tts').checked; saveCfg('settings', v).then(drawSettings); };
    const mailCfg = (body) => fetch('/api/mail-config', { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'x-host-key': hostKey() || '' }, body: body ? JSON.stringify({ key: hostKey(), ...body }) : undefined }).then((x) => x.json()).catch(() => ({ ok: false, error: 'Nur mit Laptop-Server möglich' }));
    const mShow = (r) => { if (!$('#mStat')) return; $('#mStat').innerHTML = r.configured ? `✅ Eingerichtet: ${esc(r.user)} über ${esc(r.host)}:${r.port}` : '⚪ Noch nicht eingerichtet'; if (r.configured) { $('#mHost').value = r.host; $('#mPort').value = r.port; $('#mUser').value = r.user; } };
    if (conn.mode === 'server') mailCfg().then(mShow); else $('#mStat').textContent = 'Nur im Server-Modus (Laptop) verfügbar.';
    $('#mSave').onclick = async () => { const r = await mailCfg({ host: $('#mHost').value, port: $('#mPort').value || 465, user: $('#mUser').value, from: `Christmas Experience <${$('#mUser').value}>`, pass: $('#mPass').value, testTo: $('#mTest').value.trim() || undefined }); $('#mPass').value = ''; toast(r.ok ? ($('#mTest').value ? 'Gespeichert – Test-Mail verschickt' : 'Gespeichert') : r.error); if (r.configured !== undefined) mShow(r); else mailCfg().then(mShow); };
    $('#mClear').onclick = async () => { if (!confirm('E-Mail-Einstellungen entfernen?')) return; mShow(await mailCfg({ clear: true })); };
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
      <h3>Verbindungsprüfung</h3><div class="kv"><span>Modus</span><span>${conn.mode === 'server' ? 'Server (Mehrgeräte)' : conn.mode === 'relay-host' ? 'Internet (Supabase)' : 'Einzelgerät'}</span><span>Handys online</span><span>${Object.keys(O?.players || {}).length}</span><span>TV</span><span>${S.tv.lastSeen && conn.now() - S.tv.lastSeen < 6000 ? 'online' : 'offline'}</span><span>Uhrzeit Server</span><span>${new Date(conn.now()).toLocaleTimeString('de-CH')}</span></div></div>`;
    $('#tBell').onclick = async () => { await unlockAudio(); bell(659.25, 0, 0.2); bell(784, 0.15, 0.2); };
    $('#tVoice').onclick = () => speak('Liebe Familie Nigg. Willkommen zu einem ganz besonderen Weihnachtsabend.', { voice: S.settings.voice });
  }

  // Live-Bereich regelmässig auffrischen (Countdown, Medienzeit), ohne Eingaben zu stören
  setInterval(() => { if (S && tab === 'live' && !document.activeElement?.matches('#main input, #main select, #main textarea')) drawLive(false); if (S) drawStatus(conn); }, 1000);
}
