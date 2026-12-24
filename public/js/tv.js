// TV-Modus: die Hauptbühne. Rein zustandsgesteuert; keine sichtbaren Bedienelemente während laufender Inhalte.
import { Stage } from './fx.js';
import { MusicPlayer, unlockAudio, introScore, speak, chime, setChannels, ambience } from './audio.js';
import { mediaUrl, mediaExists } from './net.js';
import * as D from './defaults.js';
import { $, esc, letters, pad, fmt, zurichDate, SCENE_FOR, TYPE_LABEL, joinUrl, TROPHY_SVG } from './ui.js';
import { qrSVG } from './qr.js';
import { currentItem, giftName, giftPool } from './engine.js';
import { gameKey, renderGame } from './tv-game.js';
import { escapeKey, renderEscape } from './tv-escape.js';
import { revealKey, renderReveal, giftsKey, renderGifts } from './tv-extra.js';

export async function startTV(conn, { home = false } = {}) {
  let fwTimer = null;
  const preloaded = new Map();
  const fadeOut = (a) => { const i = setInterval(() => { a.volume = Math.max(0, a.volume - 0.05); if (a.volume <= 0) { a.pause(); clearInterval(i); } }, 100); };
  const nameOf = (pid) => giftName(S, pid);
  let lastSec = -1;
  document.body.innerHTML = `<video id="bgv" muted loop playsinline preload="auto"></video><canvas id="stage"></canvas><div class="layer tv" id="L"></div><div class="layer tv" id="O"></div><div class="layer tv" id="sub"></div>`;
  const L = $('#L'), O = $('#O'), SUB = $('#sub');
  const st0 = conn.state;
  const stage = new Stage($('#stage'), { mode: st0?.settings.graphics || 'high', reduced: st0?.settings.reducedMotion });
  // Echte Video-Hintergründe (media/bg/<typ>.mp4) statt gezeichneter Szenen, falls vorhanden
  const bgv = $('#bgv'), bgOk = {}; let bgOn = false;
  const rawSet = stage.set.bind(stage);
  stage.set = (scene, params, fade) => rawSet(bgOn && !['intro', 'black', 'snowblack'].includes(scene) ? 'clear' : scene, bgOn ? {} : params, fade);
  let bgWant = '';
  async function useBg(type) {
    let src = `/media/bg/${type}.mp4`; bgWant = type;
    if (type === 'escape' && await mediaExists('/media/bg/hut.mp4')) { src = '/media/bg/hut.mp4'; bgOk.escape = true; } if (bgWant !== type) return; // 3D-Hütte aus Blender
    document.body.classList.toggle('hut3d', src.endsWith('hut.mp4'));
    if (!(type in bgOk)) bgOk[type] = type !== 'film' && type !== 'intro' && await mediaExists(src);
    if (bgWant !== type) return;
    bgOn = bgOk[type];
    if (bgOn) { if (bgv.dataset.k !== src) { bgv.dataset.k = src; bgv.src = await mediaUrl(src); bgv.load(); } bgv.play().catch(() => {}); bgv.classList.add('on'); document.body.classList.add('bgon'); stage.set('clear'); }
    else { bgv.classList.remove('on'); document.body.classList.remove('bgon'); setTimeout(() => { if (!bgOn) bgv.pause(); }, 1600); }
  }
  const bgOff = () => { bgWant = ''; bgOn = false; bgv.classList.remove('on'); document.body.classList.remove('bgon'); };
  const music = new MusicPlayer((s) => report(s));
  let S = null, key = '', unlocked = false, lastFx = null, lastSay = null, lastMusicSeq = null, lastSongSeq = null, lastMovieSeq = null, reviewSeq = null;
  let introStop = null, introPlayed = null, mediaEl = null, songAudio = null, songLines = [], tick = null, statusExtra = {};
  let joinBase = location.origin;
  if (conn.info?.ips?.length && /localhost|127\.0\.0\.1/.test(location.hostname)) joinBase = `http://${conn.info.ips[0]}:${conn.info.port}`;

  // ---------- Audio freischalten (Browser-Autoplay) ----------
  const unlockUI = () => {
    if (unlocked) return; const u = document.createElement('div'); u.id = 'unlock';
    u.innerHTML = `<div class="glass" style="padding:5vh 7vh;text-align:center;max-width:80vh"><div class="kicker">Bühne bereit</div><h2 class="title-m gold" style="margin:2vh 0">Ton & Vollbild aktivieren</h2><p style="font-size:2vh;opacity:.8;line-height:1.6">Browser erlauben Musik erst nach einem Klick. Einmal klicken oder Enter drücken – danach läuft alles automatisch.</p><button class="btn primary" id="go">Aktivieren</button></div>`;
    document.body.appendChild(u);
    const go = async () => { unlocked = true; u.remove(); await unlockAudio(); try { await document.documentElement.requestFullscreen?.(); } catch {} send('tv:status', { audioUnlocked: true }); if (S) { applyMusic(true); render(true); } };
    u.querySelector('#go').onclick = go; addEventListener('keydown', function k(e) { if (e.key === 'Enter' && !unlocked) { removeEventListener('keydown', k); go(); } });
  };
  if (!home) unlockUI();

  const send = (t, p) => conn.send(t, p).catch(() => {});
  function report(extra) { Object.assign(statusExtra, extra); }
  setInterval(() => { if (['server', 'local', 'relay'].includes(conn.mode)) send('tv:status', { audioUnlocked: unlocked, ...statusExtra, mediaTime: mediaEl?.currentTime || songAudio?.currentTime || 0, mediaDur: mediaEl?.duration || songAudio?.duration || 0, mediaPlaying: !!((mediaEl && !mediaEl.paused) || (songAudio && !songAudio.paused)) }); }, 1500);

  // Mauszeiger nur bei Bewegung zeigen
  let mt; addEventListener('mousemove', () => { document.body.classList.add('cursor'); document.querySelectorAll('.tv').forEach((e) => e.classList.add('cursor')); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('cursor') || document.querySelectorAll('.tv').forEach((e) => e.classList.remove('cursor')), 2500); });
  // Tastatur (Einzelgeräte-Ersatz): → nächster Punkt, P Pause, F Vollbild, H Regie öffnen
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if ((home || conn.mode === 'server') && (e.key === 'ArrowRight' || e.key === 'PageDown')) send(S?.evening.current >= 0 ? 'item:next' : 'evening:start');
    if (e.key === 'p') send(S?.evening.phase === 'paused' ? 'evening:resume' : 'evening:pause');
    if (e.key === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    if (e.key === 'h') window.open('#/host', 'xmas-host', 'width=1400,height=900');
  });

  queueMicrotask(() => conn.on((c) => { S = c.state; onState(c); })); // erst nach allen Deklarationen rendern

  function onState(c) {
    stage.setMode(S.settings.graphics, S.settings.reducedMotion);
    setChannels(S.volumes || {}); if (mediaEl) mediaEl.volume = Math.min(1, S.volumes?.film ?? 1);
    if (unlocked) { const it0 = currentItem(S); const fire = (it0 && ['apero', 'fondue', 'dessert', 'escape'].includes(it0.type)) || (it0?.type === 'gifts' && S.gifts.finale); ambience(S.evening.phase === 'running' && fire ? 'fire' : ''); }
    music.setLibrary(S.library); music.shuffle = S.music.shuffle; music.repeat = S.music.repeat; music.setVolume(S.music.volume);
    if (lastFx !== null && S.fx.seq !== lastFx) { stage.burst(S.fx.name); if (unlocked) chime(S.fx.name); }
    lastFx = S.fx.seq;
    if (lastSay !== null && S.say.seq !== lastSay && unlocked) say(S.say.text);
    lastSay = S.say.seq;
    applyMusic(false);
    render(false);
  }

  function say(text) {
    music.setDuck(0.25); SUB.innerHTML = `<div class="subtitle-bar fade-up">${esc(text)}</div>`;
    let done = false; const end = () => { if (done) return; done = true; music.setDuck(1); setTimeout(() => (SUB.innerHTML = ''), 1500); };
    speak(text, { voice: S.settings.voice, onend: end }); setTimeout(end, 3000 + text.length * 90);
  }

  function applyMusic(force) {
    const m = S.music; if (!unlocked) return;
    if (!force && m.seq === lastMusicSeq) return; lastMusicSeq = m.seq;
    const it = currentItem(S); const blocked = it && ['netflix', 'songs', 'prayer', 'film'].includes(it.type) && m.cmd !== 'play' && m.cmd !== 'track';
    if (S.evening.phase === 'paused' || !m.playing || blocked) { music.pause(); return; }
    if (m.cmd === 'track' && m.track) { music.playing = true; music.load(m.track); return; }
    if (m.cmd === 'queue') return;
    if (m.cmd === 'next') return music.next();
    if (m.cmd === 'prev') return music.prev();
    music.category(m.category); music.play();
  }

  // ---------- Rendering ----------
  function screenKey() {
    const it = currentItem(S); const e = S.evening; const now = conn.now();
    if (home || e.phase === 'idle') return 'home';
    if (e.phase === 'finished') return 'finished';
    if (!it) return 'home';
    const ann = now < e.announceUntil ? 'A' : 'L';
    let sub = '';
    if (it.type === 'songs') sub = S.song.index;
    if (it.type === 'film') sub = S.movie.node + ':' + S.movie.awaitChoice + ':' + S.movie.ended;
    if (it.type === 'netflix') sub = S.selectedFilm + ':' + !!S.tv.netflix;
    if (it.type === 'gameshow') sub = gameKey(S, conn.now());
    if (it.type === 'escape') sub = escapeKey(S);
    if (it.type === 'reveal') sub = revealKey(S);
    if (it.type === 'gifts') sub = giftsKey(S);
    if (it.type === 'book') sub = JSON.stringify(S.book.pages.map((p) => [p.title, p.image]));
    if (it.type === 'prayer') sub = S.prayerShowVerse;
    if (it.type === 'review') sub = S.reviewSeq;
    if (it.type === 'intro') sub = e.itemStartedAt;
    return [it.id, ann, sub].join('|');
  }

  function render(force) {
    if (!S) return;
    if (document.getElementById('certOv') && !(currentItem(S)?.type === 'gameshow' && S.game.state === 'final')) document.getElementById('certOv').remove();
    if (!(currentItem(S)?.type === 'gameshow' && S.game.state === 'final')) document.querySelector('.trophy3d-fixed')?.remove();
    const k = screenKey();
    const e = S.evening; const paused = e.phase === 'paused' && !home;
    if (paused !== O._p) { O._p = paused; O.innerHTML = paused ? `<div class="center fade-in" style="background:rgba(0,0,0,.6)"><div class="kicker">Kurze Pause</div><h1 class="title-l gold" style="margin-top:2vh">Gleich geht es weiter</h1><div class="ornament"></div></div>` : ''; }
    // dynamische Teile ohne Neuaufbau
    updateDynamic();
    if (k === key && !force) return;
    // Film-Entscheidung: letztes Filmbild stehen lassen, nur die Abstimmung darüberlegen
    if (!force && mediaEl && currentItem(S)?.type === 'film' && S.movie.awaitChoice && key === [currentItem(S).id, 'L', S.movie.node + ':false:' + S.movie.ended].join('|')) { key = k; return rFilm(currentItem(S)); }
    const prevKey = key; key = k; cleanup(prevKey.split('|')[0] !== k.split('|')[0] || prevKey.split('|')[2] !== k.split('|')[2] || prevKey.split('|')[1] !== k.split('|')[1]);
    const it = currentItem(S);
    if (k === 'home') return renderHome();
    if (k === 'finished') { stage.set('gifts'); L.innerHTML = `<div class="center"><div class="kicker fade-up">${esc(S.settings.family)}</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh">${letters('Frohe Weihnachten', 0.3, 0.08)}</h1><div class="ornament fade-in" style="animation-delay:2s"></div></div>`; fireworksLoop(); return; }
    const idx = S.program.indexOf(it);
    if (k.split('|')[1] === 'A') return renderAnnounce(it, idx);
    renderItem(it, idx);
  }

  function cleanup(full) {
    clearInterval(tick); tick = null;
    if (full) {
      if (introStop) { introStop(); introStop = null; }
      if (mediaEl) { if (mediaEl.tagName === 'AUDIO') { mediaEl.onended = mediaEl.onerror = null; music.setDuck(1); } mediaEl.pause(); mediaEl.removeAttribute('src'); mediaEl.load?.(); mediaEl = null; }
      if (songAudio) { songAudio.pause(); songAudio = null; }
      clearInterval(fwTimer); speechSynthesis?.cancel();
    }
  }

  function fireworksLoop() { clearInterval(fwTimer); fwTimer = setInterval(() => stage.burst('fireworks'), 3800); stage.burst('victory'); }

  function progressDots(idx) { return `<div class="prog-dots">${S.program.map((p, i) => `<i class="${i < idx ? 'done' : i === idx ? 'now' : ''}"></i>`).join('')}</div>`; }

  // ---------- Startseite / Countdown ----------
  function renderHome() {
    bgOff(); stage.set('home');
    const st = S.settings; const target = zurichDate(st.date, st.startTime);
    const ju = conn.joinLink || joinUrl(st.publicUrl || joinBase, S.room.code, S.room.pin || '');
    const showQR = !home && conn.mode === 'server' && S.room.pin;
    L.innerHTML = `
      <div class="center" style="padding-bottom:4vh">
        <div class="kicker fade-up" style="animation-delay:.2s">${esc(st.family)} · präsentiert</div>
        <h1 class="title-xl gold zoom-title" style="margin-top:2.5vh">${esc(st.title.replace(/ (\d{4})$/, ' $1')).replace('EXPERIENCE', 'EXPERIENCE<br>')}</h1>
        <div class="ornament fade-in" style="animation-delay:1.2s"></div>
        <div class="sub fade-up" style="animation-delay:1.4s">${esc(st.subtitle)}</div>
        <div class="kicker fade-up" style="animation-delay:1.8s;margin-top:2vh;letter-spacing:.4em">24. Dezember 2026</div>
        <div class="countdown fade-up" id="cd" style="animation-delay:2.2s"></div>
        ${home ? `<div class="menu fade-up" style="animation-delay:2.8s">
          <button class="btn primary" data-a="start">Weihnachtsabend starten</button>
          <button class="btn" data-a="program">Abendprogramm</button>
          <button class="btn" data-a="prep">Vorbereitungsmodus</button>
          <button class="btn" data-a="test">Testmodus</button>
          <button class="btn ghost" data-a="settings">Einstellungen</button></div>` : ''}
      </div>
      ${showQR ? `<div class="glass qrbox fade-up" style="position:absolute;right:4vh;bottom:4vh;animation-delay:3s">${qrSVG(ju)}<div style="margin-top:1.4vh;font-size:1.5vh;letter-spacing:.2em" class="gold">MIT DEM HANDY BEITRETEN</div><div style="font-size:1.3vh;opacity:.6;margin-top:.6vh">Raum ${esc(S.room.code)}</div></div>` : ''}
      ${!home ? `<div style="position:absolute;left:4vh;bottom:4vh" class="names fade-up">${S.participants.map((p) => `<span class="name-pill ${conn.online?.players?.[p.id] ? 'on' : ''}" style="font-size:2vh;padding:.8vh 2vh">${esc(p.name)}</span>`).join('')}</div>` : ''}`;
    const cd = $('#cd');
    const upd = () => { const d = Math.max(0, target - conn.now()); const s = Math.floor(d / 1000); cd.innerHTML = [[Math.floor(s / 86400), 'Tage'], [Math.floor(s / 3600) % 24, 'Stunden'], [Math.floor(s / 60) % 60, 'Minuten'], [s % 60, 'Sekunden']].map(([v, l]) => `<div class="cd"><b class="gold">${pad(v)}</b><small>${l}</small></div>`).join(''); };
    upd(); tick = setInterval(upd, 1000);
    if (home) L.querySelectorAll('[data-a]').forEach((b) => (b.onclick = async () => {
      const a = b.dataset.a; await unlockAudio(); unlocked = true;
      if (a === 'start') { const r = await send('evening:start'); if (r?.ok === false) { alert('Nur der Gastgeber kann den Abend starten (Host-Link verwenden).'); return; } try { await document.documentElement.requestFullscreen?.(); } catch {} location.hash = '#/tv'; }
      if (a === 'program') showProgram();
      if (a === 'prep') location.hash = '#/host?tab=prep';
      if (a === 'test') location.hash = '#/host?tab=test';
      if (a === 'settings') location.hash = '#/host?tab=settings';
    }));
  }
  function showProgram() {
    const cur = S.evening.current;
    O.innerHTML = `<div class="center fade-in" style="background:rgba(2,4,3,.9)" id="pg"><div class="kicker">Abendprogramm</div><h2 class="title-l gold" style="margin:1.5vh 0 1vh">24. Dezember 2026</h2>
      ${canCtl ? `<p style="opacity:.7;margin:0 0 2.5vh;font-size:1.9vh">Klicke auf einen Programmpunkt, um ihn sofort zu starten.</p>` : '<div style="height:2vh"></div>'}
      <div style="columns:2;column-gap:6vh;text-align:left;font-size:2.2vh">${S.program.map((p, i) => `<div class="pg-item ${i === cur ? 'now' : ''}" data-go="${i}" style="break-inside:avoid;display:flex;gap:2vh"><span class="gold serif" style="width:4vh">${pad(i + 1)}</span><span style="opacity:.5;width:7vh">${esc(p.time || '')}</span><span>${esc(p.title)}${p.status === 'done' ? ' <span style="opacity:.5">✓</span>' : ''}${i === cur ? ' <span class="gold">◀ läuft</span>' : ''}</span></div>`).join('')}</div>
      <div class="row" style="margin-top:4vh;gap:2vh;display:flex;justify-content:center">${canCtl ? `<button class="btn ${S.settings.autoRun ? 'primary' : ''}" id="pgAuto">${S.settings.autoRun ? '✓ Automatischer Ablauf an' : 'Alles automatisch abspielen'}</button>` : ''}<button class="btn" id="cl">Schliessen</button></div></div>`;
    $('#cl').onclick = () => (O.innerHTML = '');
    if (canCtl) {
      O.querySelectorAll('[data-go]').forEach((d) => (d.onclick = async () => { O.innerHTML = ''; if (S.evening.current < 0) await send('evening:start'); send('item:go', { index: +d.dataset.go }); }));
      $('#pgAuto').onclick = async () => { await send('config:set', { key: 'settings', value: { ...S.settings, autoRun: !S.settings.autoRun } }); if (S.evening.current < 0 && !S.settings.autoRun) await send('evening:start'); setTimeout(showProgram, 300); };
    }
  }

  // ---------- Steuerleiste am Computer (Einzelgerät / Regie auf diesem Laptop) ----------
  const canCtl = conn.mode === 'local' || conn.mode === 'relay-host';
  if (canCtl && !home) {
    const dock = document.createElement('div'); dock.id = 'dock'; document.body.appendChild(dock);
    // Ein Knopf für alles: tut immer das nächste Sinnvolle im aktuellen Programmpunkt
    const nextStep = () => {
      const it = currentItem(S), ph = S.evening.phase; if (S.evening.current < 0 || !it || ph === 'finished') return ph === 'finished' ? null : ['Abend starten', 'evening:start'];
      if (ph === 'paused') return ['Weiter', 'evening:resume']; if (S.evening.announceUntil > conn.now()) return ['Los', 'item:live'];
      const done = ['Nächster Punkt', 'item:next'];
      if (it.type === 'songs') return S.song.index < S.songs.length - 1 ? ['Nächstes Lied', 'song', { cmd: 'next' }] : done;
      if (it.type === 'book') return S.bookPage < S.book.pages.length - 1 ? ['Umblättern', 'book:page', { page: S.bookPage + 1 }] : done;
      if (it.type === 'review') return ['Rückblick überspringen', 'item:next', undefined, true];
      if (it.type === 'film') return S.movie.ended ? done : S.movie.awaitChoice ? null : ['Szene überspringen', 'movie:skipNode', undefined, true];
      if (it.type === 'gameshow') return S.game.state === 'final' && (S.game.finalStep ?? 0) >= S.participants.length ? done : null;
      if (it.type === 'escape') return S.escape.solvedAt ? done : S.escape.started ? ['Weiter', 'tv:esc', { do: 'auto' }] : ['Los geht’s', 'tv:esc', { do: 'start' }];
      if (it.type === 'reveal') { const m = S.missions, i = m.revealIndex; return i < 0 ? ['Auflösen', 'missions:reveal', { index: 0 }] : m.envelope < 3 ? [`Umschlag ${m.envelope + 1} öffnen`, 'missions:envelope', { n: m.envelope + 1 }] : i < S.participants.length - 1 ? ['Nächste Person', 'missions:reveal', { index: i + 1 }] : done; }
      if (it.type === 'gifts') { const g = S.gifts; if (g.finale || (g.spin && conn.now() < g.spin.at + g.spin.dur + 600)) return null; return giftPool(S).some((id) => !g.order.includes(id)) ? ['Rad drehen', 'gifts:spin'] : ['Abschluss', 'gifts:finale', { on: true }]; }
      return it.type === 'intro' ? ['Intro überspringen', 'item:next', undefined, true] : done;
    };
    let sure = 0, lastGo = 0;
    const goNext = () => { const n = nextStep(); if (!n || Date.now() - lastGo < 700) return; if (n[3] && Date.now() - sure > 3500) { sure = Date.now(); drawDock(); setTimeout(drawDock, 3600); return; } sure = 0; lastGo = Date.now(); send(n[1], n[2]); setTimeout(drawDock, 150); };
    addEventListener('keydown', (e) => { if (e.target.matches?.('input,textarea,select') || e.metaKey || e.ctrlKey || !unlocked) return; if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goNext(); } });
    const drawDock = () => {
      if (!S) return; const run = S.evening.current >= 0;
      const html = run ? `<button data-d="prev" title="Vorheriger Punkt">◀</button>
        <button data-d="pause">${S.evening.phase === 'paused' ? '▶ Weiter' : '❚❚ Pause'}</button>
        ${(() => { const n = nextStep(); return n ? `<button class="gold" data-d="step">${n[3] && Date.now() - sure < 3500 ? 'Wirklich? Nochmals klicken' : n[0] + ' ▶'}</button>` : '<button disabled style="opacity:.55">Läuft automatisch …</button>'; })()}<button data-d="next" title="Ganzen Programmpunkt überspringen">⏭</button><span class="sep"></span>
        <button data-d="prog">☰ Programm</button><button data-d="ctl">🎛 Steuerung</button>
        <button data-d="auto" class="${S.settings.autoRun ? 'on' : ''}">${S.settings.autoRun ? '✓ Automatisch' : 'Automatisch'}</button>`
        : `<button class="gold" data-d="start">▶ Weihnachtsabend starten</button><button data-d="prog">☰ Programm</button><button data-d="auto" class="${S.settings.autoRun ? 'on' : ''}">${S.settings.autoRun ? '✓ Automatisch' : 'Automatisch'}</button>`;
      if (html !== dock._h) { dock._h = html; dock.innerHTML = html; } // nur bei Änderung neu zeichnen (Knöpfe bleiben klickbar)
    };
    dock.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-d]')?.dataset.d; if (!d) return;
      if (d === 'step') return goNext();
      if (d === 'next') { if (nextStep()?.[1] !== 'item:next' && !confirm('Diesen Programmpunkt beenden und zum nächsten gehen?')) return; send('item:next'); }
      if (d === 'prev') { const i = Math.max(0, S.evening.current - 1); send('item:go', { index: i }); }
      if (d === 'pause') send(S.evening.phase === 'paused' ? 'evening:resume' : 'evening:pause');
      if (d === 'start') send('evening:start');
      if (d === 'prog') showProgram();
      if (d === 'auto') send('config:set', { key: 'settings', value: { ...S.settings, autoRun: !S.settings.autoRun } });
      if (d === 'ctl') toggleCtl();
    });
    const toggleCtl = () => {
      const ex = document.getElementById('ctlPanel'); if (ex) { ex.remove(); dock.classList.remove('pin'); return; }
      const p = document.createElement('div'); p.id = 'ctlPanel';
      p.innerHTML = `<button class="btn x" style="padding:.6vh 1.4vh;font-size:1.6vh">✕</button><iframe src="#/host?mini=1" title="Steuerung"></iframe>`;
      p.querySelector('iframe').src = location.pathname + '#/host?mini=1';
      p.querySelector('.x').onclick = toggleCtl; document.body.appendChild(p); dock.classList.add('pin');
    };
    setInterval(drawDock, 1000); setTimeout(drawDock, 300);
    // Automatischer Ablauf: ruhige Programmpunkte wechseln nach ihrer geplanten Dauer, Medien nach ihrem Ende
    const PASSIVE = ['missions', 'netflix', 'apero', 'fondue', 'book', 'prayer', 'dessert'];
    const slotMin = (i) => { const a = S.program[i]?.time, b = S.program[i + 1]?.time; if (!a || !b) return 10; const m = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5); let d = m(b) - m(a); if (d <= 0) d += 1440; return Math.min(120, Math.max(3, d)); };
    setInterval(() => {
      if (!S?.settings.autoRun || S.evening.phase !== 'running') return; const it = currentItem(S); if (!it || !PASSIVE.includes(it.type)) return;
      if (conn.now() - (S.evening.itemStartedAt || conn.now()) > slotMin(S.evening.current) * 60000) send('item:next');
    }, 5000);
  }

  // ---------- Ankündigung (eigenes Intro je Programmpunkt) ----------
  function renderAnnounce(it, idx) {
    bgOff(); stage.set('announce'); document.body.classList.add('announcing'); document.body.classList.remove('voting');
    // 3D-Ankündigung aus Blender: Objekt oben, Titel unten. Fehlt das Video, bleibt die bisherige Ansicht.
    const V3 = ['missions', 'netflix', 'apero', 'fondue', 'songs', 'book', 'prayer', 'film', 'dessert', 'gameshow', 'escape', 'reveal', 'gifts'].includes(it.type) && S.settings.fx3d !== false;
    L.innerHTML = `${V3 ? `<video class="ann3d" src="media/fx/a_${it.type}.mp4" autoplay muted playsinline preload="auto"></video><div class="ann-shade"></div>` : ''}<div class="center announce ${V3 ? 'has3d' : ''}">${progressDots(idx)}
      <div class="num fade-up" style="animation-delay:.3s">${pad(idx + 1)} / ${pad(S.program.length)}</div>
      <div class="kicker fade-up" style="animation-delay:.7s;margin-top:2vh">${esc(TYPE_LABEL[it.type] || '')}</div>
      <h1 class="title-xl gold reveal-letters" style="margin-top:2vh;max-width:90vw">${letters(it.title, 1, 0.05)}</h1>
      <div class="ornament fade-in" style="animation-delay:2.2s"></div>
      <div class="sub fade-up" style="animation-delay:2.6s">${esc(it.subtitle)}</div></div>`;
    { const av = L.querySelector('.ann3d'), box = L.querySelector('.announce'); if (av) { av.onerror = () => { av.remove(); L.querySelector('.ann-shade')?.remove(); box.classList.remove('has3d'); }; av.onplaying = () => av.classList.add('on'); av.play?.().catch(() => {}); } }
    if (unlocked) { chime('reveal'); if (['intro', 'missions', 'netflix', 'apero', 'fondue', 'film', 'gameshow', 'escape', 'reveal', 'gifts', 'dessert', 'book', 'songs', 'prayer', 'review'].includes(it.type)) { const u = 'item:' + it.id + ':' + S.evening.itemStartedAt; setTimeout(() => { if (['film', 'review'].includes(it.type) && !(S.evening.announceUntil > conn.now())) return; voice('item_' + it.type, u, `${it.title}. ${it.subtitle}.`); }, 2600); } }
    const left = S.evening.announceUntil - conn.now(); setTimeout(() => render(), Math.max(200, left + 50));
    if (canCtl) { L.querySelector('.announce')?.addEventListener('click', () => send('item:live')); L.querySelector('.announce')?.insertAdjacentHTML('beforeend', '<div class="fade-in" style="position:absolute;bottom:4vh;left:0;right:0;text-align:center;opacity:.55;font-size:1.6vh;letter-spacing:.2em">KLICKEN ZUM ÜBERSPRINGEN</div>'); }
  }

  // ---------- Programmpunkte ----------
  function renderItem(it, idx) {
    document.body.classList.remove('announcing');
    { const nx = S.program.slice(idx + 1).find((p) => p.status !== 'skipped'); const want = [nx && 'a_' + nx.type, { gameshow: 'trophy', gifts: 'gift', escape: 'koffer', intro: 'intro' }[it.type], it.type === 'gameshow' && 'sting'].filter(Boolean); setTimeout(() => want.forEach((n) => { if (fxPre.has(n)) return; fxPre.add(n); fetch('media/fx/' + n + '.mp4').then((q) => q.blob()).catch(() => fxPre.delete(n)); }), 5000); }
    const T = it.type; bgOn = !!bgOk[T]; stage.set(SCENE_FOR[T] || 'night'); useBg(T);
    const R = { intro: rIntro, missions: rMissions, netflix: rNetflix, apero: () => rMood('Apéro', 'Zum Wohl', 'Ein Glas auf diesen besonderen Abend'), fondue: rFondue, songs: rSongs, book: rBook, prayer: rPrayer, film: rFilm, review: rReview, dessert: () => rMood('Dessert', 'Süsse Weihnachten', 'Zeit für Süsses, Gespräche und Gemütlichkeit'), gameshow: rGame, escape: rEscape, reveal: rReveal, gifts: rGifts }[T];
    R ? R(it, idx) : (L.innerHTML = `<div class="center"><h1 class="title-l gold">${esc(it.title)}</h1></div>`);
  }

  function rMood(kick, title, sub) {
    L.innerHTML = `<div class="center"><div class="kicker fade-up">${esc(kick)}</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh">${letters(title, 0.4, 0.07)}</h1><div class="ornament fade-in" style="animation-delay:1.8s"></div><div class="sub fade-up" style="animation-delay:2.2s">${esc(sub)}</div></div><div class="lower"><span></span><span class="chip" id="np" style="opacity:0;transition:opacity 1.5s"></span></div>`;
    tick = setInterval(() => { const np = $('#np'); if (np) { np.style.opacity = statusExtra.musicTitle ? .85 : 0; np.innerHTML = `♪&nbsp; ${esc(statusExtra.musicTitle || '')}`; } }, 1000);
  }
  function rFondue() {
    L.innerHTML = `<div style="position:absolute;left:7vw;top:12vh"><div class="kicker fade-up" style="animation-delay:1s">Fondue Chinoise</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh;font-size:12vh">${letters('En Guete', 1.6, 0.12)}</h1><div class="rule fade-in" style="margin:3vh 0;animation-delay:3s"></div></div>`;
  }
  function rPrayer() {
    const p = S.prayer; L.innerHTML = S.prayerShowVerse && p.verse ? `<div class="center" style="justify-content:flex-start;padding-top:16vh"><div class="sub fade-up" style="animation-delay:2s;font-size:3.4vh;max-width:70vw;line-height:1.6">«${esc(p.verse)}»</div><div class="kicker fade-up" style="animation-delay:3.2s;margin-top:2.4vh">${esc(p.ref)}</div></div>` : '';
  }

  // Intro: programmierte Kinosequenz (60–90 s) oder importiertes Video
  async function rIntro(it) {
    const started = S.evening.itemStartedAt; const intro = S.intro;
    if (intro.video && await mediaExists(intro.video)) return playVideoItem(await mediaUrl(intro.video), it, 'intro');
    const names = S.participants.map((p) => p.name);
    let shown = '';
    const step = () => {
      const t = (conn.now() - started) / 1000;
      if (t > 92) { clearInterval(tick); send('tv:ended', { itemId: it.id, kind: 'intro' }); return; }
      // Kamera & Szene
      if (t < 10) stage.set('snowblack', { alpha: Math.min(1, t / 6) }, 0.1);
      else if (t < 20) stage.set('intro', { tree: false, starAlpha: Math.min(1, (t - 10) / 4), dust: 0.3, camX: -(t - 10) * 0.02, zoom: 1 + (t - 10) * 0.01, village: false, bigStar: Math.min(1, Math.max(0, (t - 13) / 4)) });
      else if (t < 35) stage.set('intro', { tree: false, camX: -0.2 - (t - 20) * 0.09, zoom: 1.1 + (t - 20) * 0.03, zoomY: 0.75 });
      else if (t < 50) stage.set('intro', { tree: true, treeX: 0.5, treeH: 0.82, lights: Math.min(1, (t - 36) / 9), starGlow: Math.min(1, (t - 38) / 5), camX: 0, zoom: 1.25 - Math.min(0.25, (t - 35) * 0.03), dust: 1 });
      else stage.set('intro', { tree: true, treeX: 0.5, treeH: 0.82, lights: 1, camX: 0, dust: 1.2, zoom: 1 + Math.max(0, t - 50) * 0.002 });
      // Texte
      const seg = t < 12 ? 'a' : t < 20 ? 'b' : t < 35 ? 'c' : t < 50 ? 'd' : t < 65 ? 'e' : t < 75 ? 'f' : 'g';
      if (seg === shown) return; shown = seg;
      if (seg === 'a') L.innerHTML = `<div class="center"><div class="kicker fade-in" style="animation-delay:4s;opacity:0">${esc(S.settings.family)} präsentiert</div></div>`;
      if (seg === 'b') L.innerHTML = '';
      if (seg === 'c') L.innerHTML = `<div class="center"><div class="sub fade-up" style="animation-delay:2s;font-size:3.2vh">Es gibt Nächte, in denen das Licht ein wenig heller scheint …</div></div>`;
      if (seg === 'd') L.innerHTML = `<div class="center" style="justify-content:flex-end;padding-bottom:10vh"><div class="sub fade-up" style="animation-delay:4s;font-size:3.2vh">… und Familien ganz nah zusammenrücken.</div></div>`;
      if (seg === 'e') L.innerHTML = `<div class="center"><div class="kicker fade-up">Mit</div><div class="names" style="margin-top:3vh;max-width:84vw;padding:3vh 4vh;border-radius:3vh;background:radial-gradient(ellipse,rgba(2,6,10,.6),transparent 70%)">${names.map((n, i) => `<span class="title-m gold fade-up" style="animation-delay:${0.8 + i * 1.6}s;margin:1vh 2vh">${esc(n)}</span>`).join('')}</div></div>`;
      if (seg === 'f' && t < 68) play3d('intro', 'fxintro:' + started); // 3D-Titel aus Blender
      if (seg === 'f') L.innerHTML = `<div class="center"><h1 class="title-xl title3d zoom-title" style="font-size:11vh">CHRISTMAS<br>EXPERIENCE 2026</h1><div class="sub fade-up" style="animation-delay:3s">${esc(S.settings.subtitle)}</div></div>`;
      if (seg === 'g') { L.innerHTML = `<div class="center"><div class="kicker fade-up">Willkommen</div><h1 class="title-l gold fade-up" style="animation-delay:.6s;margin-top:2vh">${esc(S.settings.family)}</h1><div class="ornament fade-in" style="animation-delay:1.4s"></div></div>`; if (unlocked && t < 80) voice('welcome', 'welcome:' + started, S.intro.welcome); stage.burst('confetti'); }
    };
    if (unlocked && conn.now() - started < 3000 && introPlayed !== started) { introPlayed = started; introStop = introScore(); }
    step(); tick = setInterval(step, 250);
  }

  async function playVideoItem(url, it, kind) {
    L.innerHTML = `<div class="vwrap"><video playsinline preload="auto"></video></div>`; mediaEl = L.querySelector('video'); mediaEl.src = url;
    mediaEl.onended = () => send('tv:ended', { itemId: it.id, kind }); const el = mediaEl; el.classList.add('fadefilm');
    if (kind === 'review') { // Moderator ausreden lassen – ausser die Ansage wurde übersprungen
      if (S.evening.announceUntil - S.evening.itemStartedAt < 13000) { modGen++; modStop?.(); } let talked = false; const t0 = Date.now();
      while (modStop && Date.now() - t0 < 20000) { talked = true; await new Promise((k) => setTimeout(k, 150)); } if (talked) await new Promise((k) => setTimeout(k, 1500)); if (mediaEl !== el) return;
    }
    requestAnimationFrame(() => el.classList.add('on'));
    try { await mediaEl.play(); } catch {}
  }

  function rMissions() {
    const ju = conn.joinLink || joinUrl(S.settings.publicUrl || joinBase, S.room.code, S.room.pin || '');
    L.innerHTML = `<div class="center"><div class="kicker fade-up">Streng geheim</div><h1 class="title-l gold fade-up" style="animation-delay:.4s;margin:2vh 0 1vh">Eure geheimen Missionen</h1>
      <div class="sub fade-up" style="animation-delay:.8s;font-size:2.4vh;max-width:70vw">Jeder erhält einen Auftrag – sichtbar nur auf dem eigenen Handy. Erfüllt ihn bis zum Ende des Abends, ohne aufzufliegen.</div>
      <div class="envelopes" style="margin-top:5vh">${S.participants.map((p, i) => `<div class="env ${conn.online?.players?.[p.id] ? 'joined' : ''}" style="--r:${(i % 2 ? 1 : -1) * (2 + i)}deg;animation-delay:${1 + i * 0.2}s"><b>${esc(p.name)}</b><div style="height:9vh"></div></div>`).join('')}</div></div>
      ${conn.mode === 'server' && S.room.pin ? `<div class="glass qrbox fade-up" style="position:absolute;right:4vh;bottom:4vh;animation-delay:2s">${qrSVG(ju)}<div style="margin-top:1.2vh;font-size:1.4vh;letter-spacing:.2em" class="gold">SCANNEN & MISSION ÖFFNEN</div></div>` : ''}`;
  }

  function rNetflix() {
    const sel = S.selectedFilm, f = S.films[sel];
    if (!f && !S.tv.netflix) { L.innerHTML = `<div class="center"><div class="kicker fade-up">Filmzeit</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh;max-width:94vw;font-size:min(9vh,5vw)">${letters('Jetzt schauen wir einen Film', 0.4, 0.05)}</h1><div class="ornament fade-in" style="animation-delay:1.8s"></div><div class="sub fade-up" style="animation-delay:2.2s">Popcorn bereit? Decken bereit? Ab aufs Sofa!</div></div>`; return; }
    if (S.tv.netflix) { stage.set('black'); L.innerHTML = `<div class="center fade-in" style="animation-delay:1s"><div class="kicker">Film läuft</div><div class="sub" style="margin-top:2vh;opacity:.6">${f ? `Viel Vergnügen mit «${esc(f.title)}»` : 'Viel Vergnügen!'}</div></div>`; return; }
    L.innerHTML = `<div class="center"><div class="kicker fade-up"><span class="nf-badge">NETFLIX</span> · Weihnachtsfilm</div><h1 class="title-l gold fade-up" style="animation-delay:.3s;margin:2vh 0 5vh">Heute schauen wir</h1>
      <div class="film-grid ${sel >= 0 ? 'has-sel' : ''}">${S.films.map((x, i) => `<div class="cover fade-up ${i === sel ? 'sel' : ''}" style="animation-delay:${0.5 + i * 0.12}s;background-image:${x.cover ? `url('${esc(x.cover)}'),` : ''}linear-gradient(160deg,hsl(${x.hue},45%,28%),hsl(${x.hue},55%,8%))"><span class="d">${esc(x.duration)}</span><div class="t">${esc(x.title)}</div></div>`).join('')}</div>
      ${f ? `<div class="sub fade-up" style="animation-delay:.6s;margin-top:5vh;font-size:2.3vh;max-width:70vw;line-height:1.6">${esc(f.desc)}</div>` : ''}</div>`;
    S.films.forEach(async (x, i) => { if (x.cover && !x.cover.startsWith('http')) { const u = await mediaUrl(x.cover); const el = L.querySelectorAll('.cover')[i]; if (el && u) el.style.backgroundImage = `url('${u}'),linear-gradient(160deg,#333,#111)`; } });
  }

  // ---------- Weihnachtslieder mit Zeitmarken ----------
  async function rSongs() {
    const so = S.song, song = S.songs[so.index]; if (!song) return;
    stage.set(song.scene || 'bells');
    songLines = []; song.verses.forEach((v, vi) => v.forEach((l) => songLines.push({ text: l, verse: vi })));
    L.innerHTML = `<div class="song-title"><div class="kicker fade-up">Lied ${so.index + 1} von ${S.songs.length}</div><h1 class="title-l gold reveal-letters" style="margin-top:1.5vh">${letters(song.title, 0.3, 0.06)}</h1></div><div class="sub" id="songcd" style="position:absolute;left:0;right:0;top:24vh;text-align:center;font-size:3vh;color:var(--gold2)"></div><div class="lyrics" id="ly"></div>${song.audioCredit ? `<div style="position:absolute;bottom:2vh;right:3vh;font-size:1.3vh;opacity:.45">${esc(song.credit || '')} · ${esc(song.audioCredit)}</div>` : ''}`;
    const ly = $('#ly');
    let lastIdx = -2;
    const draw = (idx) => {
      if (idx === lastIdx) return; lastIdx = idx;
      const ci = Math.max(0, idx); const v = songLines[ci]?.verse ?? 0; const vs = songLines.findIndex((l) => l.verse === v); const ve = vs + song.verses[v].length;
      const start = Math.max(vs, Math.min(ci - 1, ve - 4)); const lines = songLines.slice(start, Math.min(ve, start + 4));
      ly.innerHTML = `<div class="kicker" style="margin-bottom:2vh;opacity:.6">${v + 1}. Strophe</div>` + lines.map((l, k) => { const gi = start + k; return `<div class="line ${gi === idx ? 'now' : gi < idx ? 'past' : ''}">${esc(l.text)}</div>`; }).join('');
      const ttl = $('.song-title'); if (ttl) ttl.style.opacity = idx >= 0 ? 0.35 : 1;
    };
    draw(-1);
    const cues = song.cues || [];
    if (song.audio && unlocked) {
      const url = await mediaUrl(song.audio);
      if (url) { songAudio = new Audio(url); songAudio.preload = 'auto'; songAudio.onended = () => send('tv:ended', { itemId: currentItem(S).id, kind: 'songEnded' }); }
    }
    // Synchronisation über die echte Wiedergabezeit der Aufnahme
    const loop = () => {
      if (!songAudio && S.song.manualLine < 0) return draw(-1);
      if (S.song.manualLine >= 0 || !cues.length) return draw(S.song.manualLine);
      const t = songAudio.currentTime; let i = -1; for (let k = 0; k < cues.length; k++) if (cues[k] != null && cues[k] <= t) i = k; draw(i);
      const cd = $('#songcd'); if (cd) { const first = cues.find((x) => x != null); const left = Math.ceil((first ?? 0) - t); cd.textContent = i < 0 && left > 0 ? (songAudio.paused ? 'Gleich geht es los …' : `Vorspiel – Einsatz in ${left} s`) : ''; }
    };
    tick = setInterval(loop, 60);
    lastSongSeq = null; applySong();
  }
  function applySong() {
    if (!songAudio || S.song.seq === lastSongSeq) return; const c = S.song.cmd; lastSongSeq = S.song.seq;
    if (c === 'seek') songAudio.currentTime = Math.max(0, songAudio.currentTime + (S.song.arg || 0));
    if (c === 'restart') songAudio.currentTime = 0;
    if (c === 'seekTo') songAudio.currentTime = S.song.arg || 0;
    if (S.song.playing && S.evening.phase !== 'paused') { if (c === 'load') { const a = songAudio; setTimeout(() => modQ.then(() => setTimeout(() => { if (a === songAudio && S.song.playing) a.play().catch(() => {}); }, 5000)), 3200); } else songAudio.play().catch(() => {}); } else songAudio.pause();
  }

  // ---------- Buch ----------
  async function rBook() {
    const b = S.book, pages = b.pages; const n = pages.length;
    const leaf = (front, back, i, turned) => `<div class="page ${turned ? 'turned' : ''}" style="z-index:${turned ? i : 100 - i}"><div class="leaf">${front}</div><div class="leaf back">${back}</div></div>`;
    const img = (p) => p?.plate ? `<div class="plate"><div class="pic"><img data-src="${esc(p.image)}" alt=""></div><div class="ornament"></div><h3>${esc(p.title)}</h3></div>` : p?.image ? (/\.(mp4|webm|mov)$/i.test(p.image) ? `<video data-src="${esc(p.image)}" muted loop playsinline preload="metadata"></video>` : `<img data-src="${esc(p.image)}" alt="">`) : `<div style="height:100%;display:flex;align-items:center;justify-content:center"><div style="width:60%;opacity:.5" class="ornament"></div></div>`;
    const txt = (p, i) => `<div class="tx">${p.cont || p.plate ? '' : `<h3>${esc(p.title)}</h3>`}${esc(p.text).split('\n').map((x, k) => `<p class="${!p.cont && !k && !/^[«1]/.test(x) ? 'cap' : ''}">${x}</p>`).join('')}</div><i class="pn">${i}</i>`;
    const cover = `<div class="leaf cover-leaf" style="position:absolute;inset:0"><div style="font-family:var(--serif);font-size:2vh;letter-spacing:.5em">${esc(S.settings.family)}</div><div class="ornament"></div><h2 class="title-m gold" style="font-size:4vh;padding:0 3vh;line-height:1.25;overflow-wrap:normal;hyphens:none">${esc(b.title)}</h2><div class="ornament"></div><div style="font-family:var(--serif);font-size:1.8vh;letter-spacing:.4em">WEIHNACHTEN 2026</div></div>`;
    let html = `<div class="book3d"><div class="base"></div><div class="page cover-front" data-i="0" style="z-index:200">${cover}<div class="leaf back">${img(pages[0])}</div></div>`;
    for (let i = 1; i <= n; i++) html += leaf(txt(pages[i - 1], i), img(pages[i]), i, false);
    html += `</div>`;
    L.innerHTML = html;
    L.querySelectorAll('.book3d .tx').forEach((t) => { let f = 3.3; t.style.fontSize = f + 'vh'; const room = () => t.parentNode.clientHeight - innerHeight * 0.115; while (t.offsetHeight > room() && f > 2.2) t.style.fontSize = (f -= 0.08) + 'vh'; }); // so gross wie möglich
    for (const el of L.querySelectorAll('[data-src]')) el.src = await mediaUrl(el.dataset.src);
    const turn = () => { const p = S.bookPage; L.querySelectorAll('.book3d .page').forEach((pg, i) => { const t = i <= p; pg.classList.toggle('turned', t); pg.style.zIndex = t ? 10 + i : 300 - i; const near = i >= p - 1 && i <= p + 2; pg.style.visibility = near ? '' : 'hidden'; pg.querySelectorAll('video').forEach((v) => { if (i === p) v.play().catch(() => {}); else v.pause(); }); }); }; // nur die sichtbare Doppelseite wird gezeichnet – kein Ruckeln
    // Vorlesen: Die Erzählstimme liest die Seite und blättert dann selber um
    const std = D.BOOK.voice && pages.length === D.BOOK.pages.length && pages.every((p, i) => p.text === D.BOOK.pages[i].text); let au = null, on = false, wait = 0;
    const quiet = () => { clearTimeout(wait); if (au) { au.onended = null; au.pause(); au = null; } music.setDuck(1); };
    const read = () => { quiet(); if (!on || S.bookPage < 0) return; const p = S.bookPage; const a = au = new Audio('media/voice/mod/story_' + p + '.mp3'); mediaEl = a; a.volume = Math.min(1, S.volumes?.voice ?? 1); music.setDuck(0.22);
      const next = () => { if (au !== a) return; au = null; music.setDuck(1); if (p < n - 1) wait = setTimeout(() => { if (on && S.bookPage === p && currentItem(S)?.type === 'book' && S.evening.phase === 'running') send('book:page', { page: p + 1 }); }, 1600); else { on = false; label(); } };
      a.onended = next; a.onerror = () => { if (au === a) { on = false; quiet(); label(); } }; wait = setTimeout(() => a.play().catch(() => {}), 1900); };
    if (std && (conn.mode === 'local' || conn.mode === 'relay-host')) L.insertAdjacentHTML('beforeend', '<button class="btn primary book-read" id="bookRead"></button>');
    const label = () => { const b = $('#bookRead'); if (b) b.textContent = on ? '❚❚ Selber lesen' : S.bookPage < 0 ? '▶ Vorlesen lassen' : '▶ Vorlesen'; }; label();
    if ($('#bookRead')) $('#bookRead').onclick = (e) => { e.stopPropagation(); on = !on; label(); if (!on) return quiet(); modGen++; modStop?.(); if (S.bookPage < 0) send('book:page', { page: 0 }); else read(); };
    const book = L.querySelector('.book3d');
    setTimeout(turn, 60); tick = setInterval(() => { if (!book.isConnected) { quiet(); return; } if (au && S.evening.phase === 'paused' && !au.paused) au.pause(); else if (au && S.evening.phase === 'running' && au.paused && au.currentTime > 0 && !au.ended) au.play().catch(() => {}); if (L._bp !== S.bookPage) { L._bp = S.bookPage; turn(); label(); read(); } }, 200);
  }

  // ---------- Interaktiver Kinofilm ----------
  async function rFilm(it) {
    if (!S.movie.awaitChoice) document.body.classList.remove('voting');
    const story = S.story; const node = story?.nodes[S.movie.node];
    if (!node) { L.innerHTML = `<div class="center"><h1 class="title-l gold">${esc(it.title)}</h1></div>`; return; }
    if (S.movie.ended) { L.innerHTML = `<div class="center fade-in"><div class="kicker">Ende</div><h1 class="title-l gold" style="margin-top:2vh">${esc(story.title)}</h1><div class="sub" style="margin-top:2vh">${esc(story.subtitle)}</div></div>`; return; }
    const url = await mediaUrl(node.video); const has = await mediaExists(node.video);
    if (key.split('|')[2] !== S.movie.node + ':' + S.movie.awaitChoice + ':' + S.movie.ended) return; // veraltet
    if (S.movie.awaitChoice) return showChoice(node, has);
    if (!has) {
      const F = conn.mode === 'server' ? null : await import('./filmload.js').catch(() => null); const code = F?.filmCode();
      if (key.split('|')[2] !== S.movie.node + ':' + S.movie.awaitChoice + ':' + S.movie.ended) return;
      L.innerHTML = `<div class="center fade-in"><div class="kicker">Das letzte Licht</div><h1 class="title-l gold" style="margin:2vh 0 3vh">${code ? 'Der Film wird geladen' : F ? 'Film freischalten' : 'Video fehlt'}</h1>${code ? '<div class="filmbar"><i id="fbar"></i></div><p id="fbt" style="font-size:2.4vh;opacity:.8;margin-top:2vh">Einen Moment …</p><p style="font-size:1.9vh;opacity:.55">Er startet von selbst, sobald er bereit ist.</p>' : F ? '<p style="font-size:2.4vh;opacity:.8;max-width:80vh">Einmal den Film-Code oder Film-Link hier einfügen. Danach lädt der Film und startet von selbst.</p><div style="display:flex;gap:1.5vh;margin-top:2vh"><input id="fcode" class="f" autocomplete="off" placeholder="Film-Code oder Link" style="font-size:2.2vh;padding:1.4vh 2vh;width:52vh"><button class="btn primary" id="fgo">Laden</button></div>' : `<p>Erwartete Datei: media/${esc(node.video)}</p>`}</div>`;
      const fg = $('#fgo'); if (fg) fg.onclick = () => { if (F.setFilmCode($('#fcode').value)) { F.startFilm(); render(true); } else $('#fcode').value = ''; };
      if (code) { F.startFilm(); tick = setInterval(() => { const b = $('#fbar'); if (!b) return clearInterval(tick); b.style.width = F.film.pct + '%'; $('#fbt').textContent = F.film.state === 'error' ? F.film.error + ' – neuer Versuch folgt' : F.film.pct + ' %'; }, 400); }
      return;
    }
    L.innerHTML = `<div class="vwrap"><video playsinline preload="auto" crossorigin="anonymous"></video></div><div class="decision" id="dec"></div>`;
    mediaEl = L.querySelector('video'); mediaEl.src = url;
    if (node.subtitles && await mediaExists(node.subtitles)) { const tr = document.createElement('track'); tr.kind = 'subtitles'; tr.srclang = 'de'; tr.label = 'Deutsch'; tr.src = await mediaUrl(node.subtitles); tr.default = true; tr.onload = () => { for (const c of tr.track.cues || []) c.line = -2; }; mediaEl.appendChild(tr); }
    // Der Moderator darf fertig reden, dann eine kurze Pause, erst dann beginnt die Szene
    { const el = mediaEl, first = S.movie.node === story.start; el.classList.add('fadefilm'); const t0 = Date.now(); let talked = false;
      if (first && S.evening.announceUntil - S.evening.itemStartedAt < 16000 && S.evening.announceUntil > S.evening.itemStartedAt) { modGen++; modStop?.(); } // Ansage bewusst übersprungen
      while (modStop && Date.now() - t0 < 25000) { talked = true; await new Promise((k) => setTimeout(k, 150)); if (mediaEl !== el) return; }
      if (talked) { await new Promise((k) => setTimeout(k, 2000)); if (mediaEl !== el) return; }
      requestAnimationFrame(() => el.classList.add('on')); }
    mediaEl.onended = () => send('tv:ended', { itemId: it.id, kind: 'movieNode', node: S.movie.node });
    lastMovieSeq = S.movie.seq; mediaEl.volume = 1;
    try { if (S.evening.phase !== 'paused') await mediaEl.play(); } catch {}
    // beide möglichen Folgeszenen vorladen
    const nexts = node.choice ? node.choice.options.map((o) => o.next) : node.next ? [node.next] : [];
    for (const nx of nexts) { const n2 = story.nodes[nx]; if (n2 && !preloaded.has(nx) && await mediaExists(n2.video)) { const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.src = await mediaUrl(n2.video); preloaded.set(nx, v); } }
  }
  function showChoice(node, hasVideo) {
    // letztes Filmbild bleibt sichtbar (Video ist am Ende pausiert)
    if (!mediaEl) L.innerHTML = `<div class="vwrap" style="background:radial-gradient(circle,#10291F,#000)"></div>`;
    let dec = $('#dec'); if (!dec) { dec = document.createElement('div'); dec.className = 'decision'; dec.id = 'dec'; L.appendChild(dec); }
    const paint = () => {
      const m = S.movie; if (!m?.awaitChoice || !dec.isConnected) { document.body.classList.remove('voting'); return clearInterval(tick); } document.body.classList.add('voting');
      const v = Object.values(m.votes || {}), c = [0, 1].map((k) => v.filter((x) => x === k).length), left = Math.max(0, Math.ceil(((m.voteEnds || 0) - conn.now()) / 1000));
      const k = JSON.stringify([m.votes, m.picked, m.node]); 
      if (dec.dataset.k !== k) { dec.dataset.k = k;
        dec.innerHTML = `<div class="kicker">${m.picked != null ? (m.tie ? 'Gleichstand – das Los entscheidet' : 'Ihr habt entschieden') : 'Eure Entscheidung'}</div><h2 class="title-m gold" style="margin-top:1.5vh">${esc(node.choice.question)}</h2><div class="opts">${node.choice.options.map((o, n) => `<div class="opt ${m.picked === n ? 'pick' : m.picked != null ? 'lost' : ''}"><b>${n ? 'B' : 'A'}</b>${esc(o.label)}<div class="vbar"><i style="width:${v.length ? c[n] / v.length * 100 : 0}%"></i></div><div class="vwho">${S.participants.filter((p) => m.votes?.[p.id] === n).map((p) => `<span style="--c:${p.color}">${esc(p.name)}</span>`).join('') || '&nbsp;'}</div></div>`).join('')}</div><div class="vtime"></div>`;
        if (canCtl) dec.querySelectorAll('.opt').forEach((el, n) => { el.style.cursor = 'pointer'; el.onclick = () => send('movie:choose', { option: n }); }); }
      const tm = dec.querySelector('.vtime'); if (tm) tm.innerHTML = m.picked != null ? '' : left > 0 ? `<b>${left}</b> Stimmt am Handy ab` : v.length ? '' : 'Stimmt am Handy ab – oder klickt hier auf A oder B';
    };
    clearInterval(tick); paint(); tick = setInterval(paint, 250);
    voice('film_vote', 'fvote:' + S.movie.node + ':' + S.evening.itemStartedAt, 'Jetzt entscheidet ihr! Stimmt am Handy ab.');
    requestAnimationFrame(() => dec.classList.add('on'));
  }
  { let had = -1; addEventListener('film-progress', async () => { const F = await import('./filmload.js'); if (F.film.done === had) return; had = F.film.done; const n = S?.story?.nodes[S.movie?.node]; if (n && currentItem(S)?.type === 'film' && !mediaEl && await mediaExists(n.video)) render(true); }); } // startet, sobald die aktuelle Szene da ist
  addEventListener('film-ready', () => { if (S && currentItem(S)?.type === 'film' && !mediaEl) render(true); }); // Film fertig geladen
  // Filmsteuerung durch den Gastgeber
  setInterval(() => {
    if (!S || !mediaEl || currentItem(S)?.type !== 'film') return;
    if (S.movie.seq !== lastMovieSeq) { lastMovieSeq = S.movie.seq; const c = S.movie.cmd;
      if (c === 'pause') mediaEl.pause(); if (c === 'play') mediaEl.play().catch(() => {}); if (c === 'seek') mediaEl.currentTime += S.movie.arg || 0; if (c === 'restartNode') mediaEl.currentTime = 0;
      if (c === 'subs') [...mediaEl.textTracks].forEach((t) => (t.mode = t.mode === 'showing' ? 'hidden' : 'showing'));
      if (c === 'volume') mediaEl.volume = S.movie.arg ?? 1; }
    if (S.evening.phase === 'paused' && !mediaEl.paused) mediaEl.pause();
  }, 200);

  // ---------- Jahresrückblick ----------
  async function rReview(it) {
    const r = S.review;
    if (r.video && await mediaExists(r.video)) return playVideoItem(await mediaUrl(r.video), it, 'review');
    const items = r.items || []; const per = 6.5; const total = 6 + items.length * per + 7;
    let audio = null; if (r.music && unlocked) { const u = await mediaUrl(r.music); if (u) { audio = new Audio(u); audio.volume = 0.8; audio.play().catch(() => {}); mediaEl = audio; } }
    const urls = await Promise.all(items.map((x) => mediaUrl(x.src)));
    const t0 = performance.now(); let shown = -2;
    L.innerHTML = `<div class="kb" id="kb"></div><div class="timeline"><i id="tl"></i></div>`;
    const kb = $('#kb');
    const step = () => {
      const t = (performance.now() - t0) / 1000; $('#tl').style.width = Math.min(100, (t / total) * 100) + '%';
      const i = t < 6 ? -1 : t < 6 + items.length * per ? Math.floor((t - 6) / per) : items.length;
      if (i === shown) return; shown = i;
      if (i === -1) kb.innerHTML = `<div class="center"><h1 class="title-xl gold reveal-letters">${letters(r.opening, 0.4, 0.06)}</h1></div>`;
      else if (i < items.length) {
        const x = items[i], u = urls[i]; const dir = i % 4; const from = ['scale(1) translate(0,0)', 'scale(1.12) translate(-2%,1%)', 'scale(1.05) translate(2%,-1%)', 'scale(1.15) translate(1%,2%)'][dir]; const to = ['scale(1.14) translate(-2%,-1%)', 'scale(1) translate(1%,0)', 'scale(1.16) translate(-1%,1%)', 'scale(1.02) translate(-1%,-1%)'][dir];
        const isV = /\.(mp4|webm|mov|m4v)$/i.test(x.src);
        const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;opacity:0;transition:opacity 1.4s';
        el.innerHTML = (isV ? `<video src="${u}" muted autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>` : `<img src="${u}" style="transform:${from};transition:transform ${per + 1.5}s linear">`) + `<div style="position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.7),transparent 45%)"></div>${x.season ? `<div class="season fade-up">${esc(x.season)}</div>` : ''}${x.caption ? `<div class="cap fade-up" style="animation-delay:.5s">${esc(x.caption)}</div>` : ''}`;
        kb.appendChild(el); requestAnimationFrame(() => { el.style.opacity = 1; const im = el.querySelector('img'); if (im) requestAnimationFrame(() => (im.style.transform = to)); });
        [...kb.children].slice(0, -2).forEach((c) => c.remove());
      } else {
        kb.innerHTML = `<div class="center"><div class="kicker fade-up">2026</div><h1 class="title-l gold fade-up" style="animation-delay:.5s;margin-top:2vh;max-width:80vw">${esc(r.closing)}</h1><div class="ornament fade-in" style="animation-delay:1.5s"></div></div>`;
        setTimeout(() => { if (currentItem(S)?.id === it.id) { audio && fadeOut(audio); send('tv:ended', { itemId: it.id, kind: 'review' }); } }, 7000);
      }
    };
    step(); tick = setInterval(step, 200);
  }

  // ---------- Spielshow, Escape-Room, Missionen, Bescherung (eigene Module) ----------
  const uiStore = {}; const spoken = new Set(); let modQ = Promise.resolve(); // Ansagen nacheinander, nie übereinander
  // Moderator: clip = Anlass (z. B. «item_gameshow», «gift», «finale»), uniq verhindert Wiederholungen
  // ---------- 3D-Animationen aus Blender (media/fx/*.mp4) ----------
  const fxDone = new Set(), fxPre = new Set();
  function play3d(name, uniq, opt = {}) {
    if (uniq && fxDone.has(uniq)) return Promise.resolve(); if (uniq) fxDone.add(uniq);
    if (!unlocked || S?.settings?.fx3d === false) return Promise.resolve();
    return new Promise((done) => {
      document.querySelectorAll('.fx3d').forEach((x) => x.remove());
      const v = document.createElement('video'); v.className = 'fx3d' + (opt.screen ? ' screen' : ''); v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.src = 'media/fx/' + name + '.mp4'; document.body.appendChild(v);
      let ended = false; const end = () => { if (ended) return; ended = true; v.classList.remove('on'); setTimeout(() => { v.remove(); done(); }, 600); };
      v.onended = end; v.onerror = end; setTimeout(end, (opt.max || 12) * 1000);
      v.play().then(() => requestAnimationFrame(() => v.classList.add('on'))).catch(end);
      if (opt.cut) setTimeout(end, opt.cut * 1000);
    });
  }
  let modGen = 0, modStop = null;
  function voice(clipKey, uniq, text, vars = {}) {
    if (spoken.has(uniq)) return; const end = () => { const f = vars.onend; vars.onend = null; f?.(); };
    const readMs = Math.max(4000, Math.min(15000, String(text || '').length * 70)); // ohne Aufnahme: genug Zeit zum Mitlesen
    if (!unlocked || S.moderator?.enabled === false) { setTimeout(end, readMs); return; } spoken.add(uniq);
    if (clipKey.startsWith('item_') || clipKey === 'final_intro') { modGen++; modStop?.(); } const gen = modGen, asked = Date.now(); // neuer Programmpunkt: alte Ansagen sofort abbrechen
    if (!clipKey.startsWith('item_') && clipKey !== 'film_vote' && ['fondue', 'prayer', 'songs', 'film'].includes(currentItem(S)?.type)) return; // Moderator schweigt bei Essen, Gebet, Liedern, Film
    const fill = (t) => t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? (k === 'familie' ? S.settings.family : ''));
    const custom = (vars.name && S.moderator?.texts?.[clipKey + ':' + vars.name]) || S.moderator?.texts?.[clipKey]; if (custom) text = fill(custom);
    let clip = vars.name ? S.moderator?.clips?.[clipKey + ':' + vars.name] : S.moderator?.clips?.[clipKey];
    // Ohne eigene Aufnahme: fertige ElevenLabs-Ansage aus media/voice/mod/ (nur wenn der Text nicht angepasst wurde)
    if (!clip && !custom) { const mk = (clipKey + (vars.name ? '_' + vars.name : '')).replace(/[^A-Za-z0-9_äöüÄÖÜ-]/g, '_'); clip = '/media/voice/mod/' + mk + '.mp3'; if (D.MOD_TEXTS?.[mk]) text = D.MOD_TEXTS[mk]; }
    if (clip) {
      mediaUrl(clip).then(async (u) => { if (!u || !(await mediaExists(clip))) { setTimeout(end, readMs); return S.settings.tts ? say(text) : null; } modQ = modQ.then(() => new Promise((done) => { const stale = Date.now() - asked > 6000 && !/^(milq|final|item|esc|gift|welcome|round|mil|film)/.test(clipKey); if (gen !== modGen || stale) { end(); return done(); } const a = new Audio(u); a.volume = Math.min(1, S.volumes?.voice ?? 1); a.playbackRate = S.volumes?.rate ?? 1; music.setDuck(0.25); const tok = Math.random().toString(36).slice(2); SUB.innerHTML = `<div class="subtitle-bar fade-up" data-t="${tok}">${esc(text)}</div>`; let over = false; const fin = () => { if (over) return; over = true; if (modStop === stop) modStop = null; music.setDuck(1); setTimeout(() => { if (SUB.querySelector(`[data-t="${tok}"]`)) SUB.innerHTML = ''; }, 1200); setTimeout(done, 500); end(); }; const stop = () => { a.pause(); if (SUB.querySelector(`[data-t="${tok}"]`)) SUB.innerHTML = ''; fin(); }; modStop = stop; a.onended = fin; a.onerror = fin; setTimeout(fin, 40000); a.play().catch(fin); })); });
    } else if (S.settings.tts) say(text);
  }
  function ctx() {
    return { get S() { return S; }, L, nameOf, stage, now: () => conn.now(), ui: uiStore, canCtl: conn.mode === 'local' || conn.mode === 'relay-host',
      tick: (fn, ms) => { clearInterval(tick); tick = setInterval(fn, ms); fn(); },
      chime: (k) => unlocked && chime(k), send, rerender: () => render(true), fireworks: fireworksLoop, stopFireworks: () => clearInterval(fwTimer), burst: (n) => stage.burst(n), voice, say, play3d };
  }
  const rGame = () => renderGame(ctx());
  const rEscape = () => renderEscape(ctx());
  const rReveal = () => renderReveal(ctx());
  const rGifts = () => renderGifts(ctx());

  function updateDynamic() {
    const it = currentItem(S);
    if (it?.type === 'songs') applySong();
    if (key === 'home') L.querySelectorAll('.name-pill').forEach((el, i) => el.classList.toggle('on', !!conn.online?.players?.[S.participants[i]?.id]));
    if (it?.type === 'missions') L.querySelectorAll('.env').forEach((el, i) => el.classList.toggle('joined', !!conn.online?.players?.[S.participants[i]?.id]));
    if (it?.type === 'film' && S.evening.phase !== 'paused' && mediaEl?.paused && !S.movie.awaitChoice && mediaEl.currentTime > 0 && !mediaEl.ended && S.movie.cmd !== 'pause') mediaEl.play().catch(() => {});
    if (mediaEl && S.evening.phase === 'paused') mediaEl.pause();
  }
}
