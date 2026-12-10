// Router: #/ Startseite · #/tv Fernseher · #/host Regiezentrale · #/join Smartphone
import { connect, probeServer, hostKey, store } from './net.js';

async function route() {
  // Am Server-Rechner selbst: Host-Schlüssel einmalig lokal abholen (nur von localhost erlaubt)
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    try { const r = await fetch('/api/hostkey', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j.key) store.set('hostKey', j.key); } } catch {}
  }
  const r = (location.hash.replace(/^#\/?/, '').split('?')[0] || '').toLowerCase();
  document.body.className = '';
  if (r === 'join' || r === 'p') { const { startPhone } = await import('./phone.js'); return startPhone(); }
  const info = await probeServer();
  if (r === 'host') { const { startHost } = await import('./host.js'); return startHost(await connect('host', { info })); }
  const { startTV } = await import('./tv.js');
  // Startseite: auf dem Server-Rechner mit Gastgeber-Rechten, sonst als reine TV-Ansicht
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  // Fremde Geräte ohne Schlüssel landen auf der Beitritts-Seite statt auf dem TV
  if (info && !local && !hostKey()) { location.replace('#/join'); return; }
  const role = r === 'tv' ? 'tv' : 'host';
  return startTV(await connect(role, { info }), { home: r !== 'tv' });
}
let current = location.hash.split('?')[0];
addEventListener('hashchange', () => { const n = location.hash.split('?')[0]; if (n !== current) { current = n; location.reload(); } });
route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
