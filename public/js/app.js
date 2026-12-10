// Router: #/ Startseite · #/tv Fernseher · #/host Regiezentrale · #/join Smartphone
import { connect, probeServer, hostKey } from './net.js';

async function route() {
  const r = (location.hash.replace(/^#\/?/, '').split('?')[0] || '').toLowerCase();
  document.body.className = '';
  if (r === 'join' || r === 'p') { const { startPhone } = await import('./phone.js'); return startPhone(); }
  const info = await probeServer();
  if (r === 'host') { const { startHost } = await import('./host.js'); return startHost(await connect('host', { info })); }
  const { startTV } = await import('./tv.js');
  // Startseite: auf dem Server-Rechner mit Gastgeber-Rechten, sonst als reine TV-Ansicht
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const role = r === 'tv' ? 'tv' : (!info || local || hostKey()) ? 'host' : 'tv';
  return startTV(await connect(role, { info }), { home: r !== 'tv' });
}
let current = location.hash.split('?')[0];
addEventListener('hashchange', () => { const n = location.hash.split('?')[0]; if (n !== current) { current = n; location.reload(); } });
route();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
