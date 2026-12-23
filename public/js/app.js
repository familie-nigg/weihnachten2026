// Router: #/ Startseite · #/tv Fernseher · #/host Regiezentrale · #/join Smartphone
import { connect, probeServer, hostKey, store, pbkdf2 } from './net.js';


// ---------- Admin-Anmeldung ----------
const LOCALHOST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const escH = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function loginScreen({ title, text, setup, onSubmit, note = '' }) {
  return new Promise((done) => {
    document.body.className = 'login';
    document.body.innerHTML = `<div class="login-wrap"><form class="login-card" autocomplete="on">
      <div class="kicker">Christmas Experience 2026</div><h1>${escH(title)}</h1><p>${escH(text)}</p>
      <input type="text" name="username" value="admin" autocomplete="username" hidden>
      <input class="f" type="password" id="pw1" placeholder="Admin-Passwort" autocomplete="${setup ? 'new-password' : 'current-password'}" required minlength="${setup ? 8 : 1}" autofocus>
      ${setup ? '<input class="f" type="password" id="pw2" placeholder="Passwort wiederholen" autocomplete="new-password" required minlength="8">' : ''}
      <button class="hb gold" type="submit">${setup ? 'Passwort festlegen' : 'Anmelden'}</button>
      <p class="err" id="err"></p><p class="muted small">${note}</p></form></div>`;
    const f = document.querySelector('form'), err = document.querySelector('#err');
    f.onsubmit = async (e) => {
      e.preventDefault(); err.textContent = '';
      const a = f.querySelector('#pw1').value, b = f.querySelector('#pw2')?.value;
      if (setup && a.length < 8) { err.textContent = 'Mindestens 8 Zeichen.'; return; }
      if (setup && a !== b) { err.textContent = 'Die Passwörter stimmen nicht überein.'; return; }
      f.querySelector('button').disabled = true;
      const r = await onSubmit(a); f.querySelector('button').disabled = false;
      if (r === true) { document.body.innerHTML = ''; document.body.className = ''; done(); } else err.textContent = r || 'Fehler';
    };
  });
}
async function postJSON(url, body) { try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return await r.json(); } catch { return { ok: false, error: 'Keine Verbindung' }; } }

// Server-Modus: Passwort wird am Server geprüft, danach gilt ein geheimer Schlüssel nur auf diesem Gerät
async function ensureAdminServer(info) {
  const k = hostKey();
  if (k) { try { const r = await fetch('/api/info', { cache: 'no-store', headers: { 'x-host-key': k } }); if ((await r.json()).role === 'host') return; } catch {} store.set('hostKey', null); }
  if (!info.adminSet) {
    if (!info.local) { await loginScreen({ title: 'Noch kein Admin', text: 'Das Admin-Passwort wird einmalig direkt am Laptop festgelegt, auf dem der Server läuft (http://localhost:8080).', setup: false, onSubmit: async () => 'Bitte zuerst am Laptop festlegen.' }); return; }
    await loginScreen({ title: 'Admin-Passwort festlegen', text: 'Nur wer dieses Passwort kennt, kommt in die Regie – auch hier am Laptop. Merke es dir gut.', setup: true,
      note: 'Passwort vergessen? Im Terminal: node server.mjs --reset-admin',
      onSubmit: async (pw) => { const j = await postJSON('/api/setup', { password: pw }); if (j.ok) { store.set('hostKey', j.key); return true; } return j.error; } });
    return;
  }
  await loginScreen({ title: 'Regie – Admin', text: 'Bitte dein Admin-Passwort eingeben.', setup: false,
    note: 'Nach 5 falschen Versuchen wird die Anmeldung gesperrt.',
    onSubmit: async (pw) => { const j = await postJSON('/api/login', { password: pw }); if (j.ok) { store.set('hostKey', j.key); return true; } return j.error; } });
}

// Ein-Geräte-Modus (GitHub-Webseite): Passwort-Hash (PBKDF2) nur in diesem Browser
async function ensureAdminLocal() {
  if (!crypto?.subtle) return; // unsicherer Kontext (http im WLAN) – dort gilt der Server-Modus
  try { if (sessionStorage.getItem('xmas26-admin-ok') === '1') return; } catch {}
  const saved = store.get('adminLocal');
  const ok = () => { try { sessionStorage.setItem('xmas26-admin-ok', '1'); } catch {} return true; };
  if (!saved) {
    await loginScreen({ title: 'Admin-Passwort festlegen', text: 'Schützt die Regie in diesem Browser. Nur wer das Passwort kennt, kann den Abend steuern.', setup: true,
      onSubmit: async (pw) => { const salt = crypto.getRandomValues(new Uint32Array(4)).join('-'); store.set('adminLocal', { salt, hash: await pbkdf2(pw, salt) }); return ok(); } });
    return;
  }
  let fails = store.get('adminLocalFails', { n: 0, until: 0 });
  await loginScreen({ title: 'Regie – Admin', text: 'Bitte dein Admin-Passwort eingeben.', setup: false,
    onSubmit: async (pw) => {
      if (fails.until > Date.now()) return `Gesperrt. Bitte ${Math.ceil((fails.until - Date.now()) / 1000)} Sekunden warten.`;
      if ((await pbkdf2(pw, saved.salt)) === saved.hash) { store.set('adminLocalFails', { n: 0, until: 0 }); return ok(); }
      fails.n++; if (fails.n >= 5) fails.until = Date.now() + 30e3 * 2 ** (fails.n - 5); store.set('adminLocalFails', fails); return 'Passwort falsch';
    } });
}

async function route() {
  const r = (location.hash.replace(/^#\/?/, '').split('?')[0] || '').toLowerCase();
  document.body.className = '';
  if (r === 'join' || r === 'p') { const { startPhone } = await import('./phone.js'); return startPhone(); }
  const info = await probeServer();
  if (!info && crypto?.subtle) import('./filmload.js').catch(() => {}); // Familienfilm im Hintergrund laden (nur mit Film-Code)
  if (r === 'tv') {
    // Fernseher: braucht im Server-Modus den TV-Link (oder läuft direkt am Laptop); er zeigt nur an
    if (info && !info.local && !hostKey()) { location.replace('#/join'); return; }
    const { startTV } = await import('./tv.js');
    return startTV(await connect('tv', { info }), { home: false });
  }
  // Regie und Startseite: nur für den Admin
  if (info && !info.local && !hostKey() && r !== 'host') { location.replace('#/join'); return; }
  if (info) await ensureAdminServer(info); else await ensureAdminLocal();
  if (r === 'host') { const { startHost } = await import('./host.js'); return startHost(await connect('host', { info })); }
  const { startTV } = await import('./tv.js');
  return startTV(await connect('host', { info }), { home: true });
}
let current = location.hash.split('?')[0];
addEventListener('hashchange', () => { const n = location.hash.split('?')[0]; if (n !== current) { current = n; location.reload(); } });
route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});

// Bildschirm wach halten (Fernseher und Handys), nach dem Zurückkehren neu anfordern
let wake = null;
async function keepAwake() { try { if ('wakeLock' in navigator && document.visibilityState === 'visible' && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch {} }
document.addEventListener('visibilitychange', keepAwake);
['click', 'touchend'].forEach((e) => addEventListener(e, keepAwake, { passive: true }));
keepAwake();
