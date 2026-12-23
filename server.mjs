// CHRISTMAS EXPERIENCE 2026 – Server ohne externe Abhängigkeiten (Node.js ≥ 18)
// Start: node server.mjs   (Port 8080; HTTPS zusätzlich auf 8443, wenn certs/key.pem + certs/cert.pem existieren)
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
if (!globalThis.crypto) globalThis.crypto = crypto.webcrypto; // für die PIN in engine.js (Node 18)
import { createState, apply, viewFor } from './public/js/engine.js';
import { sendMail } from './smtp.mjs';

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
catch { secret = { hostKey: crypto.randomBytes(24).toString('base64url'), tokens: {} }; }
if (!secret.hostKey || secret.hostKey.length < 24) secret.hostKey = crypto.randomBytes(24).toString('base64url'); // alte, kurze Schlüssel ersetzen
if (!/^\d{6}$/.test(state.room.pin || '')) state.room.pin = String(100000 + crypto.randomInt(900000));
secret.tokens ||= {};
secret.tvKey ||= crypto.randomBytes(24).toString('base64url'); // TV-Schlüssel: darf nur den Fernseher anzeigen, nichts steuern
if (process.argv.includes('--reset-admin')) { delete secret.admin; secret.hostKey = crypto.randomBytes(24).toString('base64url'); console.log('\n  Admin-Passwort gelöscht. Beim nächsten Öffnen der Regie am Laptop neu festlegen.'); }
// Admin-Passwort: nur als scrypt-Hash mit Salz gespeichert
const hashPw = (pw, salt) => crypto.scryptSync(String(pw).normalize('NFC'), salt, 64, { N: 16384, r: 8, p: 1 }).toString('base64');
const checkPw = (pw) => { if (!secret.admin || typeof pw !== 'string' || pw.length > 200) return false; const h = Buffer.from(hashPw(pw, secret.admin.salt)), x = Buffer.from(secret.admin.hash); return h.length === x.length && crypto.timingSafeEqual(h, x); };
let loginFails = { n: 0, until: 0 }; // gilt für alle Geräte, auch den Laptop selbst
const writeSecret = () => fs.writeFileSync(SECRET_FILE, JSON.stringify(secret, null, 2), { mode: 0o600 });
writeSecret(); try { fs.chmodSync(SECRET_FILE, 0o600); } catch {}
let saveTimer = null;
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { fs.writeFileSync(STATE_FILE + '.tmp', JSON.stringify(state)); fs.renameSync(STATE_FILE + '.tmp', STATE_FILE); writeSecret(); }, 300); };

// ---------- Hilfen ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.flac': 'audio/flac', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.vtt': 'text/vtt; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
const lanIPs = () => Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
// Lokal = direkt am Server-Rechner. Hinter einem Proxy (Online-Betrieb) gilt NIE etwas als lokal.
const BEHIND_PROXY = process.env.BEHIND_PROXY === '1';
const isLocal = (req) => !BEHIND_PROXY && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
  && !req.headers['x-forwarded-for'] && !req.headers.forwarded && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || '');
const clientIP = (req) => (BEHIND_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
const same = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string') return false; const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// ---------- Schutz gegen Erraten (PIN / Schlüssel) ----------
const fails = new Map(); // ip -> { n, until }
let globalFails = { n: 0, since: Date.now() };
function blocked(req) {
  if (isLocal(req)) return 0;
  const f = fails.get(clientIP(req));
  if (f && f.until > Date.now()) return Math.ceil((f.until - Date.now()) / 1000);
  if (globalFails.n >= 60 && Date.now() - globalFails.since < 10 * 60e3) return 60; // viele Fehlversuche von überall: kurz alles bremsen
  return 0;
}
function failed(req) {
  if (isLocal(req)) return;
  const ip = clientIP(req); const f = fails.get(ip) || { n: 0, until: 0 }; f.n++;
  if (f.n >= 5) f.until = Date.now() + Math.min(60 * 60e3, 60e3 * 2 ** (f.n - 5)); // 1, 2, 4 … bis 60 Minuten
  fails.set(ip, f);
  if (Date.now() - globalFails.since > 10 * 60e3) globalFails = { n: 0, since: Date.now() };
  globalFails.n++;
}
const succeeded = (req) => fails.delete(clientIP(req));
setInterval(() => { const now = Date.now(); for (const [k, v] of fails) if (v.until < now && v.n < 5) fails.delete(k); }, 30 * 60e3).unref();

// ---------- Sicherheits-Header ----------
const CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com data:", "img-src 'self' data: blob:", "media-src 'self' blob:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"].join('; ');
function secHeaders(req, res) {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https') { res.setHeader('Strict-Transport-Security', 'max-age=15552000'); res.setHeader('Cross-Origin-Opener-Policy', 'same-origin'); }
}
const UPLOAD_EXT = new Set(['.mp3', '.m4a', '.aac', '.wav', '.ogg', '.oga', '.flac', '.mp4', '.m4v', '.webm', '.mov', '.vtt', '.jpg', '.jpeg', '.png', '.webp', '.gif']);
const UPLOAD_DIRS = new Set(['music', 'songs', 'film', 'book', 'intro', 'covers', 'voice', 'misc']);
const MAX_UPLOAD = 4 * 1024 ** 3; // 4 GB pro Datei
const MAX_CLIENTS = 60, MAX_PER_IP = 12;
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const readBody = (req, max = 2e6) => new Promise((ok, no) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > max) { no(new Error('zu gross')); req.destroy(); } }); req.on('end', () => { try { const o = b ? JSON.parse(b) : {}; ok(o && typeof o === 'object' && !Array.isArray(o) ? o : {}); } catch { no(new Error('Ungültige Anfrage')); } }); });

function auth(req, url, body = {}) {
  const key = body.key || url.searchParams.get('key') || req.headers['x-host-key'];
  if (key && same(String(key), secret.hostKey)) return { role: 'host' };
  if (key && same(String(key), secret.tvKey)) return { role: 'tvdev' };
  const token = body.token || url.searchParams.get('token');
  if (typeof token === 'string' && token.length < 64 && Object.hasOwn(secret.tokens, token)) {
    const t = secret.tokens[token], pid = t.pid;
    if (state.participants.find((p) => p.id === pid)) return { role: t.approved ? 'player' : 'pending', pid, token };
  }
  return { role: isLocal(req) ? 'local' : 'guest' };
}
const canTV = (a) => a.role === 'host' || a.role === 'tvdev' || a.role === 'local';

// ---------- Echtzeit (Server-Sent Events) ----------
const clients = new Set(); // { res, role, pid, id }
function online() {
  const o = { players: {}, tv: 0, hosts: 0 };
  for (const c of clients) { if (c.role === 'player' && secret.tokens[c.token]?.approved) o.players[c.pid] = true; if (c.role === 'tv') o.tv++; if (c.role === 'host') o.hosts++; }
  return o;
}
// Beitrittsanfragen, die der Gastgeber noch freigeben muss
const pendingList = () => Object.entries(secret.tokens).filter(([, v]) => !v.approved).map(([t, v]) => ({ id: t.slice(0, 10), pid: v.pid, name: state.participants.find((p) => p.id === v.pid)?.name || '?', device: v.device || 'Unbekanntes Gerät', at: v.at }));
const deviceList = () => Object.entries(secret.tokens).filter(([, v]) => v.approved).map(([t, v]) => ({ id: t.slice(0, 10), pid: v.pid, name: state.participants.find((p) => p.id === v.pid)?.name || '?', device: v.device || 'Gerät', at: v.at }));
const deviceName = (ua = '') => /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android-Handy' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows-PC' : 'Gerät';
function send(c, extra) {
  if (c.role === 'player' && !secret.tokens[c.token]?.approved) { // noch nicht freigegeben: nichts vom Abend zeigen
    const name = state.participants.find((p) => p.id === c.pid)?.name || '';
    c.res.write(`data: ${JSON.stringify({ now: Date.now(), state: { pending: true, name, family: state.settings.family }, online: null, you: { role: 'pending', pid: c.pid } })}\n\n`); return;
  }
  const view = viewFor(state, c.role === 'host' ? 'host' : c.role, c.pid);
  if (c.role === 'tv' && c.tvTrusted) view.room.pin = state.room.pin; // QR-Code auf dem vertrauenswürdigen TV
  if (c.role === 'host') { view.joinRequests = pendingList(); view.devices = deviceList(); }
  const msg = { now: Date.now(), state: view, online: online(), you: { role: c.role, pid: c.pid || null }, ...extra };
  c.res.write(`data: ${JSON.stringify(msg)}\n\n`);
}
let bcTimer = null;
function broadcast() { if (bcTimer) return; bcTimer = setTimeout(() => { bcTimer = null; for (const c of clients) send(c); }, 15); }
setInterval(() => { for (const c of clients) c.res.write(`: ping ${Date.now()}\n\n`); }, 15000);
// Automatische Spielabläufe (Millionär)
setInterval(() => { const g = state.game; for (const [on, type] of [[g?.mil?.auto && g.mil.state !== 'done', 'mil:tick'], [g?.auto || (g?.bz?.auto && g.bz.state !== 'done') || (g?.taboo?.auto && g.taboo.state !== 'done'), 'game:tick'], [state.movie?.awaitChoice, 'movie:tick']]) { if (!on) continue; const r = apply(state, { type }, { role: 'host', now: Date.now() }); if (r.ok && !r.silent) { save(); broadcast(); } } }, 500);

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
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!m || (!m[1] && !m[2])) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      let start = m[1] ? +m[1] : 0; let end = m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1;
      if (!m[1] && m[2]) { start = Math.max(0, st.size - +m[2]); end = st.size - 1; }
      if (start >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
const safeJoin = (base, p) => { let d; try { d = decodeURIComponent(p); } catch { return null; } if (d.includes('\0')) return null; const f = path.normalize(path.join(base, d)); return f === base || f.startsWith(base + path.sep) ? f : null; };

// ---------- Router ----------
async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  secHeaders(req, res);
  if (!['GET', 'HEAD', 'POST'].includes(req.method)) { res.writeHead(405); return res.end(); }
  // Schreibende Anfragen nur von der eigenen Seite (Schutz gegen fremde Webseiten / CSRF)
  if (req.method === 'POST') {
    const o = req.headers.origin, sf = req.headers['sec-fetch-site'];
    if ((sf && !['same-origin', 'none'].includes(sf)) || (o && o !== 'null' && new URL(o).host !== req.headers.host)) return json(res, 403, { ok: false, error: 'Fremde Herkunft' });
  }
  try {
    if (p === '/api/info') {
      const a = auth(req, url);
      if (a.role === 'guest' && blocked(req)) return json(res, 429, { ok: false, error: 'Zu viele Fehlversuche. Bitte später erneut versuchen.' });
      return json(res, 200, { ok: true, server: true, adminSet: !!secret.admin, local: isLocal(req), ips: a.role === 'host' || a.role === 'local' ? lanIPs() : [], port: PORT, httpsPort: fs.existsSync(path.join(ROOT, 'certs/cert.pem')) ? HTTPS_PORT : null, room: state.room.code, role: a.role, family: state.settings.family, participants: state.participants.map(({ id, name, color }) => ({ id, name, color })), online: online() });
    }
    if (p === '/api/setup' && req.method === 'POST') { // Admin-Passwort zum ersten Mal festlegen – nur direkt am Laptop
      if (secret.admin) return json(res, 409, { ok: false, error: 'Admin-Passwort ist bereits festgelegt' });
      if (!isLocal(req)) return json(res, 403, { ok: false, error: 'Das Admin-Passwort kann nur direkt am Laptop festgelegt werden' });
      const b = await readBody(req); const pw = String(b.password || '');
      if (pw.length < 8) return json(res, 400, { ok: false, error: 'Mindestens 8 Zeichen' });
      const salt = crypto.randomBytes(16).toString('base64'); secret.admin = { salt, hash: hashPw(pw, salt), at: Date.now() };
      secret.hostKey = crypto.randomBytes(24).toString('base64url'); writeSecret();
      return json(res, 200, { ok: true, key: secret.hostKey });
    }
    if (p === '/api/login' && req.method === 'POST') {
      if (loginFails.until > Date.now()) return json(res, 429, { ok: false, error: `Zu viele falsche Passwörter. Bitte ${Math.ceil((loginFails.until - Date.now()) / 1000)} Sekunden warten.` });
      const wait = blocked(req); if (wait) return json(res, 429, { ok: false, error: 'Gesperrt. Bitte später erneut versuchen.' });
      const b = await readBody(req);
      if (!secret.admin) return json(res, 409, { ok: false, error: 'Noch kein Admin-Passwort festgelegt', needsSetup: true });
      if (!checkPw(b.password)) {
        failed(req); loginFails.n++; if (loginFails.n >= 5) loginFails.until = Date.now() + Math.min(30 * 60e3, 30e3 * 2 ** (loginFails.n - 5));
        return json(res, 403, { ok: false, error: 'Passwort falsch' });
      }
      loginFails = { n: 0, until: 0 }; succeeded(req);
      return json(res, 200, { ok: true, key: secret.hostKey });
    }
    if (p === '/api/password' && req.method === 'POST') { // Passwort ändern: meldet alle anderen Admin-Geräte ab
      const b = await readBody(req);
      if (auth(req, url, b).role !== 'host' || !checkPw(b.old)) { failed(req); return json(res, 403, { ok: false, error: 'Aktuelles Passwort falsch' }); }
      if (String(b.password || '').length < 8) return json(res, 400, { ok: false, error: 'Mindestens 8 Zeichen' });
      const salt = crypto.randomBytes(16).toString('base64'); secret.admin = { salt, hash: hashPw(b.password, salt), at: Date.now() };
      secret.hostKey = crypto.randomBytes(24).toString('base64url'); writeSecret();
      for (const c of clients) if (c.role === 'host') c.res.end();
      return json(res, 200, { ok: true, key: secret.hostKey });
    }
    if (p === '/api/stream') {
      const wait = blocked(req); if (wait) return json(res, 429, { ok: false, error: 'Zu viele Fehlversuche', wait });
      const a = auth(req, url);
      let role = url.searchParams.get('role');
      if (!['host', 'player', 'tv'].includes(role)) role = 'tv';
      if (url.searchParams.get('key') && a.role !== 'host' && a.role !== 'tvdev') { failed(req); return json(res, 403, { ok: false, error: 'Schlüssel falsch' }); }
      if (role === 'host' && a.role !== 'host') return json(res, 403, { ok: false, error: 'Host-Schlüssel fehlt' });
      if (role === 'player' && a.role !== 'player' && a.role !== 'pending') return json(res, 403, { ok: false, error: 'Bitte neu beitreten' });
      if (role === 'tv' && !canTV(a)) return json(res, 403, { ok: false, error: 'TV nur mit dem TV-Link' });
      const ip = clientIP(req);
      if (clients.size >= MAX_CLIENTS || [...clients].filter((x) => x.ip === ip).length >= MAX_PER_IP) return json(res, 503, { ok: false, error: 'Zu viele Verbindungen' });
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 1500\n\n');
      const c = { res, role, pid: a.pid, token: a.token, ip, tvTrusted: canTV(a) };
      clients.add(c); send(c); broadcast();
      req.on('close', () => { clients.delete(c); broadcast(); });
      return;
    }
    if (p === '/api/join' && req.method === 'POST') {
      const wait = blocked(req); if (wait) return json(res, 429, { ok: false, error: `Zu viele falsche Versuche. Bitte in ${wait} Sekunden erneut versuchen.` });
      const b = await readBody(req);
      if (!same(String(b.room), state.room.code) || !same(String(b.pin), state.room.pin)) { failed(req); return json(res, 403, { ok: false, error: 'Raumcode oder PIN stimmt nicht. Bitte QR-Code erneut scannen.' }); }
      succeeded(req);
      const part = state.participants.find((x) => x.id === b.pid);
      if (!part) return json(res, 400, { ok: false, error: 'Unbekannter Name' });
      // Bereits verbundenes anderes Gerät für denselben Namen?
      const busy = [...clients].some((c) => c.role === 'player' && c.pid === part.id && c.token !== b.token && secret.tokens[c.token]?.approved);
      if (busy && !b.force) return json(res, 409, { ok: false, error: `${part.name} ist bereits mit einem anderen Gerät verbunden.`, canForce: true });
      // Offene Anfragen begrenzen (gegen Fluten der Regie)
      for (const [t, v] of Object.entries(secret.tokens)) if (!v.approved && (v.pid === part.id || Date.now() - v.at > 30 * 60e3)) delete secret.tokens[t];
      if (pendingList().length >= 10) return json(res, 429, { ok: false, error: 'Zu viele offene Anfragen. Bitte warten, bis der Gastgeber freigibt.' });
      const token = crypto.randomBytes(24).toString('base64url');
      // Jedes neue Gerät muss vom Gastgeber in der Regie freigegeben werden
      secret.tokens[token] = { pid: part.id, at: Date.now(), approved: false, device: deviceName(req.headers['user-agent']) };
      save(); broadcast();
      return json(res, 200, { ok: true, token, pid: part.id, pending: true });
    }
    // ---------- Urkunde per E-Mail ----------
    if (p === '/api/mail-config') { // nur Admin: Mailserver einstellen (Passwort wird nie zurückgegeben)
      const b = req.method === 'POST' ? await readBody(req) : {};
      if (auth(req, url, b).role !== 'host') return json(res, 403, { ok: false, error: 'Nur Gastgeber' });
      if (req.method === 'POST') {
        if (b.clear) delete secret.mail;
        else {
          const host = String(b.host || '').trim(), port = Number(b.port) || 465, user = String(b.user || '').trim(), from = String(b.from || user).trim();
          if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) || ![465, 587].includes(port) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(user)) return json(res, 400, { ok: false, error: 'Bitte Server, Port (465 oder 587) und E-Mail-Adresse prüfen' });
          secret.mail = { host, port, user, from, pass: b.pass ? String(b.pass) : secret.mail?.pass || '' };
          if (!secret.mail.pass) return json(res, 400, { ok: false, error: 'Bitte das App-Passwort eingeben' });
        }
        writeSecret();
        if (b.testTo) { try { await sendMail(secret.mail, { toAddr: String(b.testTo).trim(), to: String(b.testTo).trim(), subject: 'Test – Christmas Experience 2026', text: 'Der E-Mail-Versand funktioniert. Frohe Weihnachten!' }); } catch (e) { return json(res, 200, { ok: false, error: 'Gespeichert, aber Test fehlgeschlagen: ' + e.message }); } }
      }
      const m = secret.mail; return json(res, 200, { ok: true, configured: !!m, host: m?.host || '', port: m?.port || 465, user: m?.user || '', from: m?.from || '' });
    }
    if (p === '/api/cert-email' && req.method === 'POST') {
      const wait = blocked(req); if (wait) return json(res, 429, { ok: false, error: 'Bitte später erneut versuchen' });
      const b = await readBody(req, 6e6); const a = auth(req, url, b);
      if (a.role !== 'player') return json(res, 403, { ok: false, error: 'Nur für Mitspieler' });
      const g = state.game; const n = state.participants.length;
      if (g.state !== 'final' || (g.finalStep ?? 0) < n) return json(res, 400, { ok: false, error: 'Die Siegerehrung ist noch nicht fertig' });
      const best = Math.max(...state.participants.map((x) => g.scores[x.id] || 0));
      if ((g.scores[a.pid] || 0) !== best || best <= 0) return json(res, 403, { ok: false, error: 'Die Urkunde gibt es nur für den ersten Platz' });
      if (!secret.mail) return json(res, 503, { ok: false, error: 'Der E-Mail-Versand ist noch nicht eingerichtet (Regie → Einstellungen)' });
      const email = String(b.email || '').trim();
      if (email.length > 120 || !/^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(email)) return json(res, 400, { ok: false, error: 'Bitte eine gültige E-Mail-Adresse eingeben' });
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.png || ''));
      if (!m) return json(res, 400, { ok: false, error: 'Urkunde fehlt' });
      const png = Buffer.from(m[1], 'base64'); if (png.length > 4.5e6 || png.length < 1000 || png.readUInt16BE(0) !== 0xffd8) return json(res, 400, { ok: false, error: 'Urkunde ungültig' });
      secret.certSent ||= {}; const sent = secret.certSent[a.pid] || { n: 0 };
      if (sent.n >= 3) return json(res, 429, { ok: false, error: 'Die Urkunde wurde schon 3-mal verschickt' });
      const name = state.participants.find((x) => x.id === a.pid)?.name || '';
      const fam = state.settings.family, esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
      try {
        await sendMail(secret.mail, { toAddr: email, to: email, subject: `🏆 Deine Siegerurkunde – ${state.settings.title || 'Christmas Experience 2026'}`,
          text: `Herzliche Gratulation, ${name}!\n\nDu hast die grosse Familien-Spielshow gewonnen – mit ${best} Punkten. Deine Siegerurkunde ist im Anhang.\n\nFrohe Weihnachten!\n${fam}`,
          html: `<div style="font-family:Georgia,serif;color:#2A1E12;background:#FBF6EA;padding:28px;border:3px double #B08A44;max-width:560px"><h1 style="color:#8E6527;margin:0 0 8px">Herzliche Gratulation, ${esc(name)}!</h1><p>Du hast die grosse Familien-Spielshow gewonnen – mit <b>${best} Punkten</b>.</p><p>Deine Siegerurkunde ist im Anhang.</p><p>Frohe Weihnachten!<br>${esc(fam)}</p></div>`,
          attachments: [{ name: `Siegerurkunde-${name.replace(/[^A-Za-z0-9äöüÄÖÜ]/g, '')}.jpg`, type: 'image/jpeg', data: png }] });
      } catch (e) { console.log('  Mailversand fehlgeschlagen:', e.message); return json(res, 502, { ok: false, error: 'Versand fehlgeschlagen. Bitte später nochmals versuchen.' }); }
      sent.n++; sent.at = Date.now(); sent.to = email.replace(/^(.).*(@.*)$/, '$1•••$2'); secret.certSent[a.pid] = sent; writeSecret();
      return json(res, 200, { ok: true, to: sent.to });
    }
    if (p === '/api/action' && req.method === 'POST') {
      const wait = blocked(req); if (wait) return json(res, 429, { ok: false, error: 'Zu viele Fehlversuche', wait });
      const b = await readBody(req);
      const a = auth(req, url, b);
      if (b.key && a.role !== 'host' && a.role !== 'tvdev') { failed(req); return json(res, 403, { ok: false, error: 'Schlüssel falsch' }); }
      if (typeof b.type !== 'string' || b.type.length > 40) return json(res, 400, { ok: false, error: 'Ungültig' });
      if (a.role === 'host' && (b.type === 'join:approve' || b.type === 'join:deny' || b.type === 'device:remove')) {
        const id = String(b.payload?.id || '');
        const tok = Object.keys(secret.tokens).find((t) => t.slice(0, 10) === id);
        if (!tok) return json(res, 404, { ok: false, error: 'Anfrage nicht mehr vorhanden' });
        const v = secret.tokens[tok];
        if (b.type === 'join:approve') {
          for (const [t, x] of Object.entries(secret.tokens)) if (t !== tok && x.pid === v.pid) delete secret.tokens[t]; // pro Person nur ein Gerät
          for (const c of clients) if ((c.role === 'player') && c.pid === v.pid && c.token !== tok) c.res.end();
          v.approved = true; v.at = Date.now();
        } else {
          delete secret.tokens[tok];
          for (const c of clients) if (c.token === tok) { c.res.write(`data: ${JSON.stringify({ now: Date.now(), state: { removed: true }, you: null })}\n\n`); c.res.end(); }
        }
        save(); broadcast(); return json(res, 200, { ok: true });
      }
      if (a.role === 'pending') return json(res, 403, { ok: false, error: 'Warte auf Freigabe durch den Gastgeber' });
      let role = a.role;
      if (b.as === 'tv') role = canTV(a) ? 'tv' : 'guest';
      else if (role === 'local' || role === 'tvdev') role = 'guest'; // ohne Admin-Passwort keine Steuerung, auch nicht am Laptop
      if (role === 'guest') return json(res, 403, { ok: false, error: 'Keine Berechtigung' });
      if (b.as === 'tv' && b.type?.startsWith('tv:')) { /* TV-Status vom vertrauenswürdigen Bildschirm */ }
      const r = apply(state, { type: b.type, payload: b.payload }, { role: b.as === 'tv' ? 'tv' : role, pid: a.pid, now: Date.now() });
      if (r.reset) { const seen = state.game?.seen; state = createState(story); if (seen) state.game.seen = seen; secret.tokens = {}; for (const c of clients) if (c.role === 'player') c.res.end(); }
      if (r.ok && !r.silent) { save(); broadcast(); }
      else if (r.ok && r.silent) { save(); for (const c of clients) if (c.role === 'host') send(c); }
      return json(res, r.ok ? 200 : 400, r);
    }
    if (p === '/api/upload' && req.method === 'POST') {
      const a = auth(req, url);
      if (a.role !== 'host') { if (url.searchParams.get('key') || req.headers['x-host-key']) failed(req); return json(res, 403, { ok: false, error: 'Nur Gastgeber' }); }
      const dir = String(url.searchParams.get('dir') || 'misc');
      if (!UPLOAD_DIRS.has(dir)) return json(res, 400, { ok: false, error: 'Unbekannter Ordner' });
      let name = (url.searchParams.get('name') || 'datei').normalize('NFKD').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '_').replace(/^\.+/, '').slice(0, 90) || 'datei';
      const ext = path.extname(name).toLowerCase();
      if (!UPLOAD_EXT.has(ext)) return json(res, 415, { ok: false, error: 'Nur Musik, Videos, Bilder und Untertitel (.vtt) erlaubt' });
      if (Number(req.headers['content-length'] || 0) > MAX_UPLOAD) return json(res, 413, { ok: false, error: 'Datei zu gross (max. 4 GB)' });
      fs.mkdirSync(path.join(MEDIA, dir), { recursive: true });
      const target = path.join(MEDIA, dir, name), tmp = target + '.upload-' + crypto.randomBytes(4).toString('hex');
      const ws = fs.createWriteStream(tmp, { mode: 0o644 }); let size = 0, aborted = false;
      const fail = (code, msg) => { if (aborted) return; aborted = true; req.unpipe(ws); ws.destroy(); fs.rm(tmp, { force: true }, () => {}); if (!res.headersSent) json(res, code, { ok: false, error: msg }); };
      req.on('data', (c) => { size += c.length; if (size > MAX_UPLOAD) { fail(413, 'Datei zu gross'); req.destroy(); } });
      req.on('aborted', () => fail(400, 'Abgebrochen'));
      req.pipe(ws);
      ws.on('finish', () => { if (aborted) return; fs.rename(tmp, target, (e) => e ? fail(500, 'Speichern fehlgeschlagen') : json(res, 200, { ok: true, src: `/media/${dir}/${name}` })); });
      ws.on('error', () => fail(500, 'Speichern fehlgeschlagen'));
      return;
    }
    if (p === '/api/media') { if (auth(req, url).role !== 'host') return json(res, 403, { ok: false, error: 'Nur Gastgeber' }); return json(res, 200, { ok: true, files: listMedia().filter((f) => !f.path.includes('.upload-')) }); }
    if (p.startsWith('/api/')) return json(res, 404, { ok: false, error: 'Unbekannt' });
    if (p.startsWith('/data') || p.startsWith('/certs')) return json(res, 404, {});

    if (p.startsWith('/media/')) { const f = safeJoin(MEDIA, p.slice(7)); if (!f || !UPLOAD_EXT.has(path.extname(f).toLowerCase())) return json(res, 404, {}); return serveFile(req, res, f); }
    let f = safeJoin(PUB, p === '/' ? 'index.html' : p.slice(1));
    if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUB, 'index.html');
    return serveFile(req, res, f);
  } catch (e) { if (!res.headersSent) json(res, e.message === 'Ungültige Anfrage' || e.message === 'zu gross' ? 400 : 500, { ok: false, error: e.message === 'zu gross' ? 'Anfrage zu gross' : 'Fehler' }); if (e.message !== 'Ungültige Anfrage' && e.message !== 'zu gross') console.error(e); }
}

const srvOpts = { requestTimeout: 0, headersTimeout: 20000, maxHeaderSize: 16384 };
const httpServer = http.createServer(srvOpts, handler); httpServer.keepAliveTimeout = 5000;
httpServer.listen(PORT, process.env.HOST || '0.0.0.0', () => {
  const ips = lanIPs();
  console.log('\n  ★  CHRISTMAS EXPERIENCE 2026 – Server läuft\n');
  console.log(`  Auf diesem Laptop:   http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  Im WLAN:             http://${ip}:${PORT}`));
  console.log(`\n  Regie (Admin):       http://localhost:${PORT}/#/host   → mit deinem Admin-Passwort${secret.admin ? '' : ' (beim ersten Öffnen festlegen)'}`);
  console.log(`  TV-Link:             http://${ips[0] || 'localhost'}:${PORT}/#/tv?key=${secret.tvKey}   (zeigt nur an, steuert nichts)`);
  console.log(`  Raum ${state.room.code}  ·  PIN ${state.room.pin}\n`);
  console.log('  Passwort vergessen?  node server.mjs --reset-admin\n');
  if (BEHIND_PROXY) console.log('  Proxy-Modus: Zugriff nur mit Schlüssel bzw. PIN, «localhost» hat keine Sonderrechte.\n');
});
const keyF = path.join(ROOT, 'certs/key.pem'), certF = path.join(ROOT, 'certs/cert.pem');
if (fs.existsSync(keyF) && fs.existsSync(certF)) {
  https.createServer({ ...srvOpts, key: fs.readFileSync(keyF), cert: fs.readFileSync(certF), minVersion: 'TLSv1.2' }, handler).listen(HTTPS_PORT, '0.0.0.0', () => console.log(`  HTTPS aktiv:         https://localhost:${HTTPS_PORT}\n`));
}
