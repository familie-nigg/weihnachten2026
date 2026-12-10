// TV-Modus: die Hauptbühne. Rein zustandsgesteuert; keine sichtbaren Bedienelemente während laufender Inhalte.
import { Stage } from './fx.js';
import { MusicPlayer, unlockAudio, introScore, speak, chime } from './audio.js';
import { mediaUrl, mediaExists } from './net.js';
import { $, esc, letters, pad, fmt, zurichDate, SCENE_FOR, TYPE_LABEL, joinUrl, TROPHY_SVG } from './ui.js';
import { qrSVG } from './qr.js';
import { currentItem } from './engine.js';

export async function startTV(conn, { home = false } = {}) {
  document.body.innerHTML = `<canvas id="stage"></canvas><div class="layer tv" id="L"></div><div class="layer tv" id="O"></div><div class="layer tv" id="sub"></div>`;
  const L = $('#L'), O = $('#O'), SUB = $('#sub');
  const st0 = conn.state;
  const stage = new Stage($('#stage'), { mode: st0?.settings.graphics || 'high', reduced: st0?.settings.reducedMotion });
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
  setInterval(() => { if (conn.mode === 'server' || conn.mode === 'local') send('tv:status', { audioUnlocked: unlocked, ...statusExtra, mediaTime: mediaEl?.currentTime || songAudio?.currentTime || 0, mediaDur: mediaEl?.duration || songAudio?.duration || 0, mediaPlaying: !!((mediaEl && !mediaEl.paused) || (songAudio && !songAudio.paused)) }); }, 1500);

  // Mauszeiger nur bei Bewegung zeigen
  let mt; addEventListener('mousemove', () => { document.querySelectorAll('.tv').forEach((e) => e.classList.add('cursor')); clearTimeout(mt); mt = setTimeout(() => document.querySelectorAll('.tv').forEach((e) => e.classList.remove('cursor')), 2500); });
  // Tastatur (Einzelgeräte-Ersatz): → nächster Punkt, P Pause, F Vollbild, H Regie öffnen
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') send(S?.evening.current >= 0 ? 'item:next' : 'evening:start');
    if (e.key === 'p') send(S?.evening.phase === 'paused' ? 'evening:resume' : 'evening:pause');
    if (e.key === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    if (e.key === 'h') window.open('#/host', 'xmas-host', 'width=1400,height=900');
  });

  conn.on((c) => { S = c.state; onState(c); });

  function onState(c) {
    stage.setMode(S.settings.graphics, S.settings.reducedMotion);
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
    if (it.type === 'gameshow') { const g = S.game; sub = [g.round, g.q, g.state, g.tabooPlayer, g.state === 'revealed' ? JSON.stringify(g.answers) : ''].join(':'); }
    if (it.type === 'escape') sub = S.escape.stage + ':' + S.escape.showHint;
    if (it.type === 'reveal') sub = S.missions.revealIndex + ':' + JSON.stringify(S.missions.done);
    if (it.type === 'gifts') sub = S.gifts.index;
    if (it.type === 'book') sub = JSON.stringify(S.book.pages.map((p) => [p.title, p.image]));
    if (it.type === 'prayer') sub = S.prayerShowVerse;
    if (it.type === 'review') sub = S.reviewSeq;
    if (it.type === 'intro') sub = e.itemStartedAt;
    return [it.id, ann, sub].join('|');
  }

  function render(force) {
    if (!S) return;
    const k = screenKey();
    const e = S.evening; const paused = e.phase === 'paused' && !home;
    if (paused !== O._p) { O._p = paused; O.innerHTML = paused ? `<div class="center fade-in" style="background:rgba(0,0,0,.6)"><div class="kicker">Kurze Pause</div><h1 class="title-l gold" style="margin-top:2vh">Gleich geht es weiter</h1><div class="ornament"></div></div>` : ''; }
    // dynamische Teile ohne Neuaufbau
    updateDynamic();
    if (k === key && !force) return;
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
      if (mediaEl) { mediaEl.pause(); mediaEl.removeAttribute('src'); mediaEl.load?.(); mediaEl = null; }
      if (songAudio) { songAudio.pause(); songAudio = null; }
      clearInterval(fwTimer); speechSynthesis?.cancel();
    }
  }

  let fwTimer = null;
  function fireworksLoop() { clearInterval(fwTimer); fwTimer = setInterval(() => stage.burst('fireworks'), 3800); stage.burst('victory'); }

  function progressDots(idx) { return `<div class="prog-dots">${S.program.map((p, i) => `<i class="${i < idx ? 'done' : i === idx ? 'now' : ''}"></i>`).join('')}</div>`; }

  // ---------- Startseite / Countdown ----------
  function renderHome() {
    stage.set('home');
    const st = S.settings; const target = zurichDate(st.date, st.startTime);
    const ju = joinUrl(st.publicUrl || joinBase, S.room.code, S.room.pin || '');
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
    O.innerHTML = `<div class="center fade-in" style="background:rgba(2,4,3,.82);backdrop-filter:blur(8px)" id="pg"><div class="kicker">Abendprogramm</div><h2 class="title-l gold" style="margin:1.5vh 0 3vh">24. Dezember 2026</h2>
      <div style="columns:2;column-gap:8vh;text-align:left;font-size:2.2vh">${S.program.map((p, i) => `<div style="break-inside:avoid;padding:1vh 0;display:flex;gap:2vh"><span class="gold serif" style="width:4vh">${pad(i + 1)}</span><span style="opacity:.55;width:7vh">${esc(p.time)}</span><span class="serif">${esc(p.title)}</span></div>`).join('')}</div>
      <button class="btn" style="margin-top:4vh" id="cl">Schliessen</button></div>`;
    $('#cl').onclick = () => (O.innerHTML = '');
  }

  // ---------- Ankündigung (eigenes Intro je Programmpunkt) ----------
  function renderAnnounce(it, idx) {
    stage.set('announce');
    L.innerHTML = `<div class="center announce">${progressDots(idx)}
      <div class="num fade-up" style="animation-delay:.3s">${pad(idx + 1)} / ${pad(S.program.length)}</div>
      <div class="kicker fade-up" style="animation-delay:.7s;margin-top:2vh">${esc(TYPE_LABEL[it.type] || '')}</div>
      <h1 class="title-xl gold reveal-letters" style="margin-top:2vh;max-width:90vw">${letters(it.title, 1, 0.05)}</h1>
      <div class="ornament fade-in" style="animation-delay:2.2s"></div>
      <div class="sub fade-up" style="animation-delay:2.6s">${esc(it.subtitle)}</div></div>`;
    if (unlocked) { chime('reveal'); if (S.settings.tts && ['missions', 'netflix', 'apero', 'film', 'review', 'gameshow', 'escape', 'reveal', 'gifts', 'dessert'].includes(it.type)) setTimeout(() => say(`${it.title}. ${it.subtitle}.`), 2600); }
    const left = S.evening.announceUntil - conn.now(); setTimeout(() => render(), Math.max(200, left + 50));
  }

  // ---------- Programmpunkte ----------
  function renderItem(it, idx) {
    const T = it.type; stage.set(SCENE_FOR[T] || 'night');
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
      if (seg === 'f') L.innerHTML = `<div class="center"><h1 class="title-xl title3d zoom-title" style="font-size:11vh">CHRISTMAS<br>EXPERIENCE 2026</h1><div class="sub fade-up" style="animation-delay:3s">${esc(S.settings.subtitle)}</div></div>`;
      if (seg === 'g') { L.innerHTML = `<div class="center"><div class="kicker fade-up">Willkommen</div><h1 class="title-l gold fade-up" style="animation-delay:.6s;margin-top:2vh">${esc(S.settings.family)}</h1><div class="ornament fade-in" style="animation-delay:1.4s"></div></div>`; if (unlocked && S.settings.tts && t < 80) say(S.intro.welcome); stage.burst('confetti'); }
    };
    if (unlocked && conn.now() - started < 3000 && introPlayed !== started) { introPlayed = started; introStop = introScore(); }
    step(); tick = setInterval(step, 250);
  }

  async function playVideoItem(url, it, kind) {
    L.innerHTML = `<div class="vwrap"><video playsinline preload="auto"></video></div>`; mediaEl = L.querySelector('video'); mediaEl.src = url;
    mediaEl.onended = () => send('tv:ended', { itemId: it.id, kind });
    try { await mediaEl.play(); } catch {}
  }

  function rMissions() {
    const ju = joinUrl(S.settings.publicUrl || joinBase, S.room.code, S.room.pin || '');
    L.innerHTML = `<div class="center"><div class="kicker fade-up">Streng geheim</div><h1 class="title-l gold fade-up" style="animation-delay:.4s;margin:2vh 0 1vh">Eure geheimen Missionen</h1>
      <div class="sub fade-up" style="animation-delay:.8s;font-size:2.4vh;max-width:70vw">Jeder erhält einen Auftrag – sichtbar nur auf dem eigenen Handy. Erfüllt ihn bis zum Ende des Abends, ohne aufzufliegen.</div>
      <div class="envelopes" style="margin-top:5vh">${S.participants.map((p, i) => `<div class="env ${conn.online?.players?.[p.id] ? 'joined' : ''}" style="--r:${(i % 2 ? 1 : -1) * (2 + i)}deg;animation-delay:${1 + i * 0.2}s"><b>${esc(p.name)}</b><div style="height:9vh"></div></div>`).join('')}</div></div>
      ${conn.mode === 'server' && S.room.pin ? `<div class="glass qrbox fade-up" style="position:absolute;right:4vh;bottom:4vh;animation-delay:2s">${qrSVG(ju)}<div style="margin-top:1.2vh;font-size:1.4vh;letter-spacing:.2em" class="gold">SCANNEN & MISSION ÖFFNEN</div></div>` : ''}`;
  }

  function rNetflix() {
    const sel = S.selectedFilm, f = S.films[sel];
    if (S.tv.netflix) { stage.set('black'); L.innerHTML = `<div class="center fade-in" style="animation-delay:1s"><div class="kicker">Film läuft</div><div class="sub" style="margin-top:2vh;opacity:.6">Viel Vergnügen mit «${esc(f?.title || 'dem Film')}»</div></div>`; return; }
    L.innerHTML = `<div class="center"><div class="kicker fade-up"><span class="nf-badge">NETFLIX</span> · Weihnachtsfilm</div><h1 class="title-l gold fade-up" style="animation-delay:.3s;margin:2vh 0 5vh">${f ? 'Heute schauen wir' : 'Welchen Film schauen wir?'}</h1>
      <div class="film-grid ${sel >= 0 ? 'has-sel' : ''}">${S.films.map((x, i) => `<div class="cover fade-up ${i === sel ? 'sel' : ''}" style="animation-delay:${0.5 + i * 0.12}s;background-image:${x.cover ? `url('${esc(x.cover)}'),` : ''}linear-gradient(160deg,hsl(${x.hue},45%,28%),hsl(${x.hue},55%,8%))"><span class="d">${esc(x.duration)}</span><div class="t">${esc(x.title)}</div></div>`).join('')}</div>
      ${f ? `<div class="sub fade-up" style="animation-delay:.6s;margin-top:5vh;font-size:2.3vh;max-width:70vw;line-height:1.6">${esc(f.desc)}</div>` : ''}</div>`;
    S.films.forEach(async (x, i) => { if (x.cover && !x.cover.startsWith('http')) { const u = await mediaUrl(x.cover); const el = L.querySelectorAll('.cover')[i]; if (el && u) el.style.backgroundImage = `url('${u}'),linear-gradient(160deg,#333,#111)`; } });
  }

  // ---------- Weihnachtslieder mit Zeitmarken ----------
  async function rSongs() {
    const so = S.song, song = S.songs[so.index]; if (!song) return;
    stage.set(song.scene || 'bells');
    songLines = []; song.verses.forEach((v, vi) => v.forEach((l) => songLines.push({ text: l, verse: vi })));
    L.innerHTML = `<div class="song-title"><div class="kicker fade-up">Lied ${so.index + 1} von ${S.songs.length}</div><h1 class="title-l gold reveal-letters" style="margin-top:1.5vh">${letters(song.title, 0.3, 0.06)}</h1></div><div class="lyrics" id="ly"></div>`;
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
    };
    tick = setInterval(loop, 60);
    lastSongSeq = null; applySong();
  }
  function applySong() {
    if (!songAudio || S.song.seq === lastSongSeq) return; const c = S.song.cmd; lastSongSeq = S.song.seq;
    if (c === 'seek') songAudio.currentTime = Math.max(0, songAudio.currentTime + (S.song.arg || 0));
    if (c === 'restart') songAudio.currentTime = 0;
    if (c === 'seekTo') songAudio.currentTime = S.song.arg || 0;
    if (S.song.playing && S.evening.phase !== 'paused') { if (c === 'load') setTimeout(() => songAudio?.play().catch(() => {}), 4500); else songAudio.play().catch(() => {}); } else songAudio.pause();
  }

  // ---------- Buch ----------
  async function rBook() {
    const b = S.book, pages = b.pages; const n = pages.length;
    const leaf = (front, back, i, turned) => `<div class="page ${turned ? 'turned' : ''}" style="z-index:${turned ? i : 100 - i}"><div class="leaf">${front}</div><div class="leaf back">${back}</div></div>`;
    const img = (p) => p?.image ? (/\.(mp4|webm|mov)$/i.test(p.image) ? `<video data-src="${esc(p.image)}" muted loop autoplay playsinline></video>` : `<img data-src="${esc(p.image)}" alt="">`) : `<div style="height:100%;display:flex;align-items:center;justify-content:center"><div style="width:60%;opacity:.5" class="ornament"></div></div>`;
    const txt = (p) => `<h3>${esc(p.title)}</h3><p>${esc(p.text).replace(/\n/g, '<br>')}</p>`;
    const cover = `<div class="leaf cover-leaf" style="position:absolute;inset:0"><div style="font-family:var(--serif);font-size:2vh;letter-spacing:.5em">${esc(S.settings.family)}</div><div class="ornament"></div><h2 class="title-m gold" style="font-size:4vh;padding:0 3vh;line-height:1.25;overflow-wrap:anywhere">${esc(b.title)}</h2><div class="ornament"></div><div style="font-family:var(--serif);font-size:1.8vh;letter-spacing:.4em">WEIHNACHTEN 2026</div></div>`;
    let html = `<div class="book3d"><div class="base"></div><div class="page cover-front" data-i="0" style="z-index:200">${cover}<div class="leaf back">${img(pages[0])}</div></div>`;
    for (let i = 1; i <= n; i++) html += leaf(txt(pages[i - 1]), img(pages[i]), i, false);
    html += `</div>`;
    L.innerHTML = html;
    for (const el of L.querySelectorAll('[data-src]')) el.src = await mediaUrl(el.dataset.src);
    const turn = () => { const p = S.bookPage; L.querySelectorAll('.book3d .page').forEach((pg, i) => { const t = i <= p; pg.classList.toggle('turned', t); pg.style.zIndex = t ? 10 + i : 300 - i; }); };
    setTimeout(turn, 60); tick = setInterval(() => { if (L._bp !== S.bookPage) { L._bp = S.bookPage; turn(); } }, 200);
  }

  // ---------- Interaktiver Kinofilm ----------
  const preloaded = new Map();
  async function rFilm(it) {
    const story = S.story; const node = story?.nodes[S.movie.node];
    if (!node) { L.innerHTML = `<div class="center"><h1 class="title-l gold">${esc(it.title)}</h1></div>`; return; }
    if (S.movie.ended) { L.innerHTML = `<div class="center fade-in"><div class="kicker">Ende</div><h1 class="title-l gold" style="margin-top:2vh">${esc(story.title)}</h1><div class="sub" style="margin-top:2vh">${esc(story.subtitle)}</div></div>`; return; }
    const url = await mediaUrl(node.video); const has = await mediaExists(node.video);
    if (key.split('|')[2] !== S.movie.node + ':' + S.movie.awaitChoice + ':' + S.movie.ended) return; // veraltet
    if (S.movie.awaitChoice) return showChoice(node, has);
    if (!has) {
      L.innerHTML = `<div class="missing fade-in"><span class="badge-miss">Video fehlt</span><div class="kicker" style="margin-top:3vh">Kapitel ${node.chapter} · ${esc(story.chapters[node.chapter - 1] || '')}</div><h1 class="title-l gold" style="margin:2vh 0">${esc(node.title)}</h1><p>${esc(node.synopsis)}</p><p style="font-size:1.8vh;opacity:.55">Erwartete Datei: media/${esc(node.video)} · Der Gastgeber kann mit «Weiter» fortfahren.</p></div>`;
      return;
    }
    L.innerHTML = `<div class="vwrap"><video playsinline preload="auto" crossorigin="anonymous"></video></div><div class="decision" id="dec"></div>`;
    mediaEl = L.querySelector('video'); mediaEl.src = url;
    if (node.subtitles && await mediaExists(node.subtitles)) { const tr = document.createElement('track'); tr.kind = 'subtitles'; tr.srclang = 'de'; tr.label = 'Deutsch'; tr.src = await mediaUrl(node.subtitles); tr.default = true; mediaEl.appendChild(tr); }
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
    dec.innerHTML = `<div class="kicker">Entscheidung</div><h2 class="title-m gold" style="margin-top:2vh">${esc(node.choice.question)}</h2><div class="opts">${node.choice.options.map((o, i) => `<div class="opt"><b>${i ? 'B' : 'A'}</b>${esc(o.label)}</div>`).join('')}</div><div style="margin-top:4vh;font-size:1.8vh;opacity:.6;letter-spacing:.2em">Diskutiert gemeinsam – der Gastgeber bestätigt</div>`;
    requestAnimationFrame(() => dec.classList.add('on'));
  }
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
  const fadeOut = (a) => { const i = setInterval(() => { a.volume = Math.max(0, a.volume - 0.05); if (a.volume <= 0) { a.pause(); clearInterval(i); } }, 100); };

  // ---------- Spielshow ----------
  const nameOf = (pid) => S.participants.find((p) => p.id === pid)?.name || '?';
  function scoreboard() {
    const g = S.game; let rows;
    if (g.teams.on) rows = ['A', 'B'].map((t) => ({ n: g.teams.names[t], p: g.teams[t].reduce((s, pid) => s + (g.scores[pid] || 0), 0), sub: g.teams[t].map(nameOf).join(' · ') }));
    else rows = S.participants.map((p) => ({ n: p.name, p: g.scores[p.id] || 0 }));
    const max = Math.max(...rows.map((r) => r.p));
    return `<div class="scoreboard">${rows.map((r) => `<div class="glass score ${r.p === max && max > 0 ? 'lead' : ''}"><div class="n">${esc(r.n)}</div><div class="p">${r.p}</div>${r.sub ? `<div style="font-size:1.3vh;opacity:.6">${esc(r.sub)}</div>` : ''}</div>`).join('')}</div>`;
  }
  function rGame() {
    const g = S.game, round = g.rounds[g.round], q = round?.questions[g.q];
    if (g.state === 'final') {
      stage.set('gold'); const ranking = Object.entries(g.scores).sort((a, b) => b[1] - a[1]);
      const winner = g.teams.on ? (() => { const a = g.teams.A.reduce((s, p) => s + (g.scores[p] || 0), 0), b = g.teams.B.reduce((s, p) => s + (g.scores[p] || 0), 0); return a === b ? 'Unentschieden!' : g.teams.names[a > b ? 'A' : 'B']; })() : (ranking[0] ? nameOf(ranking[0][0]) : '');
      L.innerHTML = `<div class="center">${TROPHY_SVG}<div class="kicker fade-up">Sieger der Spielshow</div><h1 class="title-xl gold reveal-letters" style="margin:2vh 0 4vh">${letters(winner, 0.5, 0.08)}</h1>${scoreboard()}</div>`;
      stage.burst('trophy'); return;
    }
    if (!q || g.state === 'idle') {
      L.innerHTML = `<div class="center">${round ? `<div class="kicker fade-up">Runde ${g.round + 1}</div><h1 class="title-xl gold reveal-letters" style="margin:2vh 0 5vh">${letters(round.title, 0.3, 0.06)}</h1>` : ''}${scoreboard()}</div>`;
      return;
    }
    const ans = g.answers[g.round + ':' + g.q] || {};
    let body = '';
    if (round.type === 'quiz') body = `<div class="opts4">${q.options.map((o, i) => `<div class="${g.state === 'revealed' ? (i === q.correct ? 'right' : 'wrong') : ''}"><b>${'ABCD'[i]}</b>${esc(o)}${g.state === 'revealed' ? `<span style="margin-left:auto;font-size:2vh;opacity:.8">${Object.entries(ans).filter(([, a]) => a.value === i).map(([p]) => esc(nameOf(p))).join(', ')}</span>` : ''}</div>`).join('')}</div>`;
    if (round.type === 'estimate') body = g.state === 'revealed' ? `<div style="margin-top:3vh"><div class="title-l gold">${esc(q.answer)} ${esc(q.unit || '')}</div><div class="scoreboard" style="margin-top:3vh">${Object.entries(ans).sort((a, b) => Math.abs(a[1].value - q.answer) - Math.abs(b[1].value - q.answer)).map(([p, a], i) => `<div class="glass score ${i === 0 ? 'lead' : ''}"><div class="n">${esc(nameOf(p))}</div><div class="p" style="font-size:3vh">${esc(a.value)}</div></div>`).join('')}</div></div>` : '';
    if (round.type === 'buzzer') body = `<div class="buzz-list" style="justify-content:center">${g.buzz.map((b) => `<div>${esc(nameOf(b.pid))}</div>`).join('')}</div>`;
    if (round.type === 'taboo') body = g.state === 'revealed' ? `<div class="title-l gold" style="margin-top:3vh">${esc(q.q)}</div>` : `<div class="sub" style="margin-top:3vh">${g.tabooPlayer ? `<b class="gold">${esc(nameOf(g.tabooPlayer))}</b> erklärt – der Begriff steht nur auf dem Handy` : 'Wer erklärt als Nächstes?'}</div>`;
    const qText = round.type === 'taboo' ? 'Geheime Tabu-Karte' : esc(q.q);
    L.innerHTML = `<div class="center"><div class="kicker fade-up">${esc(round.title)} · Frage ${g.q + 1}/${round.questions.length}</div>
      <div class="glass q-card fade-up" style="margin-top:3vh"><div class="q">${qText}</div>${body}
      <div class="row" style="justify-content:center;gap:4vh;margin-top:3vh"><div class="timer" id="tm"></div><div id="ac" style="font-size:2vh;opacity:.7"></div></div></div></div>`;
    tick = setInterval(updGame, 200); updGame();
  }
  let lastSec = -1;
  function updGame() {
    const g = S.game, tm = $('#tm'), ac = $('#ac'); if (!tm) return;
    if (g.state === 'open' && g.endsAt) { const s = Math.max(0, Math.ceil((g.endsAt - conn.now()) / 1000)); tm.textContent = s; if (s !== lastSec && s <= 5 && s > 0 && unlocked) chime('tick'); lastSec = s; } else tm.textContent = '';
    const round = g.rounds[g.round];
    if (ac && round && (round.type === 'quiz' || round.type === 'estimate')) ac.textContent = g.state === 'open' || g.state === 'closed' ? `${g.answerCount ?? Object.keys(g.answers[g.round + ':' + g.q] || {}).length} von ${S.participants.length} haben geantwortet` : '';
  }

  // ---------- Escape-Room ----------
  function rEscape() {
    const e = S.escape, n = e.riddles.length;
    const locks = `<div class="locks">${e.riddles.map((_, i) => `<div class="lock ${i < e.stage ? 'open' : ''}">${i < e.stage ? '✓' : i + 1}</div>`).join('')}</div>`;
    if (e.stage < 0) { L.innerHTML = `<div class="center"><div class="kicker fade-up">Weihnachts-Escape-Room</div><h1 class="title-xl gold reveal-letters" style="margin:2vh 0 3vh">${letters('Die stehende Zeit', 0.3, 0.06)}</h1><div class="glass riddle fade-up" style="animation-delay:1.6s"><p>${esc(e.intro)}</p></div></div>`; return; }
    if (e.stage >= n) { const mins = Math.round((e.solvedAt - e.startedAt) / 60000); L.innerHTML = `<div class="center">${locks}<div class="kicker fade-up">Geschafft in ${mins} Minuten</div><h1 class="title-xl gold reveal-letters" style="margin:2vh 0 3vh">${letters('Die Zeit läuft wieder', 0.3, 0.06)}</h1><div class="sub fade-up" style="animation-delay:2s;max-width:70vw">${esc(e.outro)}</div></div>`; fireworksLoop(); return; }
    const r = e.riddles[e.stage];
    L.innerHTML = `<div class="center">${locks}<div class="kicker fade-up">Rätsel ${e.stage + 1} von ${n}</div><h1 class="title-l gold fade-up" style="margin:2vh 0 3vh">${esc(r.title)}</h1><div class="glass riddle fade-up" style="animation-delay:.6s"><p>${esc(r.text)}</p>${r.hint ? `<div class="hint fade-in">Hinweis: ${esc(r.hint)}</div>` : ''}<div style="margin-top:3vh;font-size:1.8vh;opacity:.6;letter-spacing:.2em">LÖSUNG AM HANDY EINGEBEN</div></div></div><div class="lower"><span class="chip" id="et"></span><span></span></div>`;
    tick = setInterval(() => { const el = $('#et'); if (el) el.textContent = '⏱ ' + fmt((conn.now() - e.startedAt) / 1000); }, 1000);
  }

  // ---------- Missionen-Auflösung ----------
  function rReveal() {
    const i = S.missions.revealIndex, p = S.participants[i];
    if (!p) { L.innerHTML = `<div class="center"><div class="kicker fade-up">Der Moment der Wahrheit</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh">${letters('Die geheimen Missionen', 0.3, 0.05)}</h1><div class="envelopes" style="margin-top:5vh">${S.participants.map((x, k) => `<div class="env" style="--r:${(k % 2 ? 1 : -1) * 3}deg;animation-delay:${1 + k * 0.15}s"><b>${esc(x.name)}</b><div style="height:9vh"></div></div>`).join('')}</div></div>`; return; }
    const done = S.missions.done[p.id];
    L.innerHTML = `<div class="center"><div class="kicker fade-up">Mission ${i + 1} von ${S.participants.length}</div><div class="glass mission-reveal fade-up" style="margin-top:3vh"><div class="who gold">${esc(p.name)}</div><div class="what">«${esc(S.missions.assigned[p.id] || '')}»</div>${done === true ? '<div class="stamp ok">Erfüllt</div>' : done === false ? '<div class="stamp no">Nicht erfüllt</div>' : ''}</div></div>`;
  }

  // ---------- Bescherung ----------
  function rGifts() {
    const g = S.gifts, i = g.index;
    if (i < 0) { L.innerHTML = `<div class="center" style="justify-content:flex-start;padding-top:12vh"><div class="kicker fade-up">Der Höhepunkt des Abends</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh;font-size:11vh">${letters('Bescherung', 0.4, 0.09)}</h1></div>`; fireworksLoop(); return; }
    if (i >= g.order.length) { L.innerHTML = `<div class="center" style="justify-content:flex-start;padding-top:10vh"><div class="kicker fade-up">${esc(S.settings.family)}</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh">${letters('Frohe Weihnachten', 0.3, 0.08)}</h1><div class="sub fade-up" style="animation-delay:2s">Gesegnete Weihnachten – und danke für diesen wundervollen Abend</div></div>`; fireworksLoop(); return; }
    L.innerHTML = `<div class="center" style="justify-content:flex-start;padding-top:12vh"><div class="kicker fade-up">Jetzt packt aus</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh;font-size:12vh">${letters(nameOf(g.order[i]), 0.2, 0.1)}</h1><div class="sub fade-up" style="animation-delay:1.4s">${i + 1} von ${g.order.length}</div></div>`;
  }

  function updateDynamic() {
    const it = currentItem(S);
    if (it?.type === 'songs') applySong();
    if (key === 'home') L.querySelectorAll('.name-pill').forEach((el, i) => el.classList.toggle('on', !!conn.online?.players?.[S.participants[i]?.id]));
    if (it?.type === 'missions') L.querySelectorAll('.env').forEach((el, i) => el.classList.toggle('joined', !!conn.online?.players?.[S.participants[i]?.id]));
    if (it?.type === 'film' && S.evening.phase !== 'paused' && mediaEl?.paused && !S.movie.awaitChoice && mediaEl.currentTime > 0 && !mediaEl.ended && S.movie.cmd !== 'pause') mediaEl.play().catch(() => {});
    if (mediaEl && S.evening.phase === 'paused') mediaEl.pause();
  }
}
