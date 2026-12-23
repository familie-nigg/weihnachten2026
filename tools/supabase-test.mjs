// Prüft die echte Supabase-Verbindung: 1 Regie, 1 TV, 6 Handys (Zufallskanal, nur Testdaten)
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../public/js/relay.js', import.meta.url), 'utf8');
const URL_ = src.match(/SB_URL = '([^']+)'/)[1], KEY = src.match(/SB_KEY = '([^']+)'/)[1];
const SEC = +(process.argv[2] || 30), topic = 'realtime:xmas26-test-' + crypto.randomUUID(), pad = 'x'.repeat(28000);
const open = (name, onMsg) => new Promise((ok, no) => {
  const ws = new WebSocket(`${URL_.replace('https', 'wss')}/realtime/v1/websocket?apikey=${encodeURIComponent(KEY)}&vsn=1.0.0`); let ref = 1; const o = { name, drops: 0 };
  const t = setTimeout(() => no(new Error(name + ': keine Antwort')), 15000);
  ws.onopen = () => ws.send(JSON.stringify({ topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: '1', join_ref: '1' }));
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.event === 'phx_reply' && m.ref === '1') { clearTimeout(t); m.payload.status === 'ok' ? ok(o) : no(new Error(JSON.stringify(m.payload))); } else if (m.event === 'broadcast') onMsg(m.payload.payload); else if (m.event === 'system' && m.payload?.status !== 'ok') console.log(name, JSON.stringify(m.payload)); };
  ws.onclose = (e) => { o.drops++; if (!o.done) console.log(name, 'getrennt', e.code, e.reason); }; ws.onerror = () => no(new Error(name + ': Verbindungsfehler'));
  o.send = (p) => ws.send(JSON.stringify({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: p }, ref: String(++ref), join_ref: '1' })); o.close = () => { o.done = true; ws.close(); };
});
const lat = [], back = []; let got = 0, sent = 0, up = 0, acts = 0;
const devs = []; const host = await open('Regie', (m) => { if (m.k === 'a') { up++; back.push(Date.now() - m.t); } });
for (const n of ['TV', 'Mama', 'Papa', 'Joel', 'Levin', 'Timon', 'Micha']) devs.push(await open(n, (m) => { if (m.to === n) { got++; lat.push(Date.now() - m.t); } }));
console.log('8 Verbindungen stehen');
for (let i = 0; i < SEC; i++) { for (const d of devs) { host.send({ k: 'v', to: d.name, t: Date.now(), pad: d.name === 'TV' ? pad : pad.slice(0, 6000) }); sent++; } if (i % 5 === 0) for (const d of devs.slice(1)) { d.send({ k: 'a', t: Date.now() }); acts++; } await new Promise((r) => setTimeout(r, 1000)); }
await new Promise((r) => setTimeout(r, 2500)); const st = (a) => { a.sort((x, y) => x - y); return `Mitte ${a[a.length >> 1]} ms, langsamste ${a.at(-1)} ms`; };
console.log(`Regie → Geräte: ${got}/${sent} angekommen, ${st(lat)}`); console.log(`Handys → Regie: ${up}/${acts} angekommen, ${st(back)}`); console.log('Trennungen:', [host, ...devs].reduce((a, d) => a + d.drops, 0)); [host, ...devs].forEach((d) => d.close()); setTimeout(() => process.exit(0), 500);
