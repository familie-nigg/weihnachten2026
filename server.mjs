// CHRISTMAS EXPERIENCE 2026 – Server ohne externe Abhängigkeiten (Node.js ≥ 18)
// Start: node server.mjs   (Port 8080; HTTPS zusätzlich auf 8443, wenn certs/key.pem + certs/cert.pem existieren)
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createState, apply, viewFor } from './public/js/engine.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const MEDIA = path.join(ROOT, 'media');
const DATA = path.join(ROOT, 'data');
const PORT = Number(process.env.PORT || 8080);
const HTTPS_PORT = Number(process.env.HTTPS_PORT || 8443);
fs.mkdirSync(DATA, { recursive: true });

// ---------- Persistenz ----------
const STATE_FILE = path.join(DATA, 'state.json');
const SECRET_FILE = path.join(DATA, 'secret.json');
const story = JSON.parse(fs.readFileSync(path.join(PUB, 'story.json'), 'utf8'));
let state;
try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); if (state.v !== 1) throw 0; }
catch { state = createState(story); }
let secret;
try { secret = JSON.parse(fs.readFileSync(SECRET_FILE, 'utf8')); }
catch { secret = { hostKey: crypto.randomBytes(9).toString('base64url'), tokens: {} }; fs.writeFileSync(SECRET_FILE, JSON.stringify(secret, null, 2)); }
let saveTimer = null;
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { fs.writeFileSync(STATE_FILE + '.tmp', JSON.stringify(state)); fs.renameSync(STATE_FILE + '.tmp', STATE_FILE); fs.writeFileSync(SECRET_FILE, JSON.stringify(secret, null, 2)); }, 300); };

// ---------- Hilfen ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.flac': 'audio/flac', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.vtt': 'text/vtt; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
const lanIPs = () => Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const readBody = (req, max = 1e6) => new Promise((ok, no) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > max) { no(new Error('zu gross')); req.destroy(); } }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { no(e); } }); });

function auth(req, url, body = {}) {
  const key = body.key || url.searchParams.get('key') || req.headers['x-host-key'];
  if (key && key === secret.hostKey) return { role: 'host' };
  if (isLocal(req) && (body.role === 'host' || url.searchParams.get('role') === 'host')) return { role: 'host' };
  const token = body.token || url.searchParams.get('token');
  if (token && secret.tokens[token]) {
    const pid = secret.tokens[token].pid;
    if (state.participants.find((p) => p.id === pid)) return { role: 'player', pid, token };
  }
  return { role: 'guest' };
}

// ---------- Echtzeit (Server-Sent Events) ----------
const clients = new Set(); // { res, role, pid, id }
function online() {
  const o = { players: {}, tv: 0, hosts: 0 };
  for (const c of clients) { if (c.role === 'player') o.players[c.pid] = true; if (c.role === 'tv') o.tv++; if (c.role === 'host') o.hosts++; }
  return o;
}
function send(c, extra) {
  const view = viewFor(state, c.role === 'host' ? 'host' : c.role, c.pid);
  if (c.role === 'tv' && c.tvTrusted) view.room.pin = state.room.pin; // QR-Code auf dem vertrauenswürdigen TV
  const msg = { now: Date.now(), state: view, online: online(), you: { role: c.role, pid: c.pid || null }, ...extra };
  c.res.write(`data: ${JSON.stringify(msg)}\n\n`);
}
let bcTimer = null;
function broadcast() { if (bcTimer) return; bcTimer = setTimeout(() => { bcTimer = null; for (const c of clients) send(c); }, 15); }
setInterval(() => { for (const c of clients) c.res.write(`: ping ${Date.now()}\n\n`); }, 15000);

// ---------- Medienprüfung ----------
function listMedia(dir = MEDIA, base = '') {
  let out = [];
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) {
    if (f.name.startsWith('.')) continue;
    const rel = base ? base + '/' + f.name : f.name;
    if (f.isDirectory()) out = out.concat(listMedia(path.join(dir, f.name), rel));
    else out.push({ path: rel, size: fs.statSync(path.join(dir, f.name)).size });
  }
  return out;
}

// ---------- Dateien mit Range-Unterstützung (wichtig für Videos) ----------
function serveFile(req, res, file) {
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Nicht gefunden'); }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': file.endsWith('sw.js') || file.endsWith('.html') ? 'no-cache' : 'public, max-age=300' };
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range); let start = m[1] ? +m[1] : 0; let end = m[2] ? +m[2] : st.size - 1;
      if (!m[1] && m[2]) { start = st.size - +m[2]; end = st.size - 1; }
      if (start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
const safeJoin = (base, p) => { const f = path.normalize(path.join(base, decodeURIComponent(p))); return f.startsWith(base) ? f : null; };

// ---------- Router ----------
async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/info') {
      const a = auth(req, url);
      return json(res, 200, { ok: true, server: true, ips: lanIPs(), port: PORT, httpsPort: fs.existsSync(path.join(ROOT, 'certs/cert.pem')) ? HTTPS_PORT : null, room: state.room.code, role: a.role, family: state.settings.family, participants: state.participants.map(({ id, name, color }) => ({ id, name, color })), online: online() });
    }
    if (p === '/api/hostkey') { // nur lokal am Server-Rechner abrufbar
      if (!isLocal(req)) return json(res, 403, { ok: false, error: 'Nur am Server-Rechner' });
      return json(res, 200, { ok: true, key: secret.hostKey, pin: state.room.pin, room: state.room.code });
    }
    if (p === '/api/stream') {
      const a = auth(req, url);
      let role = url.searchParams.get('role');
      if (role === 'host' && a.role !== 'host') return json(res, 403, { ok: false, error: 'Host-Schlüssel fehlt' });
      if (role === 'player' && a.role !== 'player') return json(res, 403, { ok: false, error: 'Bitte neu beitreten' });
      if (role === 'tv' && url.searchParams.get('room') !== state.room.code && a.role !== 'host') return json(res, 403, { ok: false, error: 'Raumcode falsch' });
      if (!['host', 'player', 'tv'].includes(role)) role = 'tv';
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 1500\n\n');
      const c = { res, role, pid: a.pid, tvTrusted: a.role === 'host' || isLocal(req) };
      clients.add(c); send(c); broadcast();
      req.on('close', () => { clients.delete(c); broadcast(); });
      return;
    }
    if (p === '/api/join' && req.method === 'POST') {
      const b = await readBody(req);
      if (b.room !== state.room.code || String(b.pin) !== state.room.pin) return json(res, 403, { ok: false, error: 'Raumcode oder PIN stimmt nicht. Bitte QR-Code erneut scannen.' });
      const part = state.participants.find((x) => x.id === b.pid);
      if (!part) return json(res, 400, { ok: false, error: 'Unbekannter Name' });
      // Bereits verbundenes anderes Gerät für denselben Namen?
      const busy = [...clients].some((c) => c.role === 'player' && c.pid === part.id && c.token !== b.token);
      if (busy && !b.force) return json(res, 409, { ok: false, error: `${part.name} ist bereits mit einem anderen Gerät verbunden.`, canForce: true });
      for (const [t, v] of Object.entries(secret.tokens)) if (v.pid === part.id) delete secret.tokens[t];
      const token = crypto.randomBytes(16).toString('base64url');
      secret.tokens[token] = { pid: part.id, at: Date.now() };
      for (const c of clients) if (c.role === 'player' && c.pid === part.id) c.res.end();
      save(); broadcast();
      return json(res, 200, { ok: true, token, pid: part.id });
    }
    if (p === '/api/action' && req.method === 'POST') {
      const b = await readBody(req);
      const a = auth(req, url, b);
      let role = a.role;
      if (b.as === 'tv') role = a.role === 'host' ? 'tv' : 'guest';
      if (role === 'guest') return json(res, 403, { ok: false, error: 'Keine Berechtigung' });
      if (b.as === 'tv' && b.type?.startsWith('tv:')) { /* TV-Status vom vertrauenswürdigen Bildschirm */ }
      const r = apply(state, { type: b.type, payload: b.payload }, { role: b.as === 'tv' ? 'tv' : role, pid: a.pid, now: Date.now() });
      if (r.reset) { state = createState(story); secret.tokens = {}; for (const c of clients) if (c.role === 'player') c.res.end(); }
      if (r.ok && !r.silent) { save(); broadcast(); }
      else if (r.ok && r.silent) { save(); for (const c of clients) if (c.role === 'host') send(c); }
      return json(res, r.ok ? 200 : 400, r);
    }
    if (p === '/api/upload' && req.method === 'POST') {
      const a = auth(req, url);
      if (a.role !== 'host') return json(res, 403, { ok: false, error: 'Nur Gastgeber' });
      const dir = (url.searchParams.get('dir') || 'misc').replace(/[^a-z0-9_-]/gi, '');
      const name = (url.searchParams.get('name') || 'datei').normalize('NFKD').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '_').slice(0, 90) || 'datei';
      fs.mkdirSync(path.join(MEDIA, dir), { recursive: true });
      const target = path.join(MEDIA, dir, name);
      const ws = fs.createWriteStream(target);
      req.pipe(ws);
      ws.on('finish', () => json(res, 200, { ok: true, src: `/media/${dir}/${name}` }));
      ws.on('error', (e) => json(res, 500, { ok: false, error: e.message }));
      return;
    }
    if (p === '/api/media') return json(res, 200, { ok: true, files: listMedia() });

    if (p.startsWith('/media/')) { const f = safeJoin(MEDIA, p.slice(7)); return f ? serveFile(req, res, f) : json(res, 400, {}); }
    let f = safeJoin(PUB, p === '/' ? 'index.html' : p.slice(1));
    if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUB, 'index.html');
    return serveFile(req, res, f);
  } catch (e) { console.error(e); json(res, 500, { ok: false, error: String(e.message || e) }); }
}

http.createServer(handler).listen(PORT, '0.0.0.0', () => {
  const ips = lanIPs();
  console.log('\n  ★  CHRISTMAS EXPERIENCE 2026 – Server läuft\n');
  console.log(`  Auf diesem Laptop:   http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  Im WLAN:             http://${ip}:${PORT}`));
  console.log(`\n  Host-Link (geheim):  http://localhost:${PORT}/#/host?key=${secret.hostKey}`);
  console.log(`  TV-Link:             http://localhost:${PORT}/#/tv?key=${secret.hostKey}`);
  console.log(`  Raum ${state.room.code}  ·  PIN ${state.room.pin}\n`);
});
const keyF = path.join(ROOT, 'certs/key.pem'), certF = path.join(ROOT, 'certs/cert.pem');
if (fs.existsSync(keyF) && fs.existsSync(certF)) {
  https.createServer({ key: fs.readFileSync(keyF), cert: fs.readFileSync(certF) }, handler).listen(HTTPS_PORT, '0.0.0.0', () => console.log(`  HTTPS aktiv:         https://localhost:${HTTPS_PORT}\n`));
}
