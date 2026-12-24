// Verbindungsschicht: Server-Modus (SSE + HTTP, echte Mehrgeräte-Verbindung) oder Einzelgerätemodus (BroadcastChannel/localStorage).
import { createState, apply, viewFor } from './engine.js';

const LS_STATE = 'xmas26-local-state';
export const store = {
  get: (k, d = null) => { try { return JSON.parse(localStorage.getItem('xmas26-' + k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('xmas26-' + k, JSON.stringify(v)); } catch {} },
};

export async function probeServer() {
  try { const r = await fetch('/api/info', { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j.server ? j : null; } catch { return null; }
}

// Admin-Schlüssel (nach Passwort-Login) und TV-Schlüssel (aus dem TV-Link) getrennt speichern
const isTvRoute = () => /^#\/?tv/i.test(location.hash);
export function hostKey() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const k = q.get('key');
  if (k && isTvRoute()) { store.set('tvKey', k); return k; }
  if (k) store.set('hostKey', k);
  return k || (isTvRoute() ? store.get('hostKey') || store.get('tvKey') : store.get('hostKey'));
}
export async function pbkdf2(pw, salt) {
  const enc = new TextEncoder(); const base = await crypto.subtle.importKey('raw', enc.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 310000 }, base, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
export const logout = () => { store.set('hostKey', null); try { sessionStorage.removeItem('xmas26-admin-ok'); } catch {} };

// Gemeinsames Interface: { mode, state, online, you, now(), send(type,payload), on(cb), upload(file,dir), close() }
export async function connect(role, opts = {}) {
  const info = opts.info !== undefined ? opts.info : await probeServer();
  if (info) return serverConn(role, info, opts);
  const q = relayParams();
  if ((role === 'player' || role === 'tv') && q.c && (q.f || q.t)) { const { relayClient } = await import('./relay.js'); return relayClient(role, q, new Set()); }
  return localConn(role);
}
// Parameter aus QR-Code (Handy: c+f) oder TV-Link (c+t)
export function relayParams() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const c = q.get('c'), f = q.get('f'), t = q.get('t');
  if (c && /^xmas26-[A-Za-z0-9_-]{10,40}$/.test(c)) { const v = { c, f, t }; try { sessionStorage.setItem('xmas26-rp', JSON.stringify(v)); } catch {} return v; }
  try { return JSON.parse(sessionStorage.getItem('xmas26-rp')) || {}; } catch { return {}; }
}

function serverConn(role, info, opts) {
  SERVER_MODE = true;
  const subs = new Set(); let es = null; let offset = 0; let alive = true;
  const c = { mode: 'server', info, state: null, online: null, you: null, status: 'connecting', lastMsg: 0 };
  const key = role === 'host' || role === 'tv' ? hostKey() : null;
  const token = () => store.get('token');
  const qs = () => { const p = new URLSearchParams({ role }); if (key) p.set('key', key); if (role === 'player' && token()) p.set('token', token()); if (role === 'tv') p.set('room', opts.room || info.room); return p.toString(); };
  const open = () => {
    if (!alive) return; es?.close(); es = new EventSource('/api/stream?' + qs());
    es.onmessage = (e) => { const m = JSON.parse(e.data); offset = m.now - Date.now(); c.state = m.state; c.online = m.online; c.you = m.you; c.status = 'online'; c.lastMsg = Date.now(); subs.forEach((f) => f(c)); };
    es.onerror = () => { c.status = 'reconnecting'; subs.forEach((f) => f(c)); if (es.readyState === 2) setTimeout(open, 2000); };
  };
  open();
  // Wiederverbindung bei Schlafmodus / Netzwechsel
  addEventListener('online', open); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - c.lastMsg > 20000) open(); });
  setInterval(() => { if (Date.now() - c.lastMsg > 40000) open(); }, 10000);
  c.now = () => Date.now() + offset;
  c.send = async (type, payload) => {
    const body = { type, payload, token: token(), key, as: role === 'tv' ? 'tv' : undefined };
    try { const r = await fetch('/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return await r.json(); }
    catch { return { ok: false, error: 'Keine Verbindung zum Server' }; }
  };
  c.on = (f) => { subs.add(f); if (c.state) f(c); return () => subs.delete(f); };
  c.reopen = open;
  c.upload = async (file, dir) => {
    const r = await fetch(`/api/upload?dir=${encodeURIComponent(dir)}&name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: key ? { 'x-host-key': key } : {}, body: file });
    const j = await r.json(); if (!j.ok) throw new Error(j.error); return j.src;
  };
  c.close = () => { alive = false; es?.close(); };
  return c;
}

// ---------- Einzelgerätemodus ----------
const CONTENT_V = 45; // bei neuen Inhalten erhöhen
let storyCache = null;
async function loadStory() { if (storyCache) return storyCache; try { storyCache = await (await fetch('story.json')).json(); } catch { storyCache = null; } return storyCache; }

async function localConn(role) {
  const story = await loadStory();
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('xmas26') : null;
  const read = () => { try { const s = JSON.parse(localStorage.getItem(LS_STATE)); if (s?.v === 1) return s; } catch {} const s = createState(story); s.contentV = CONTENT_V; localStorage.setItem(LS_STATE, JSON.stringify(s)); return s; };
  // Gespeicherter Stand aus einer älteren Version: neue Geschichte, Fragen und Texte übernehmen (eigene Einstellungen bleiben, alter Stand wird gesichert)
  try {
    const old = JSON.parse(localStorage.getItem(LS_STATE));
    if (old?.v === 1 && old.contentV !== CONTENT_V && story) {
      try { localStorage.setItem('xmas26-backup', JSON.stringify(old)); } catch {}
      const n = createState(story); n.settings = { ...n.settings, ...old.settings }; if (old.participants?.length) n.participants = old.participants; if (old.room) n.room = old.room;
      n.game.seen = old.game?.seen || {}; if (old.missions?.history) n.missions.history = old.missions.history; if (old.volumes) n.volumes = { ...n.volumes, ...old.volumes }; if (old.spotify) n.spotify = old.spotify; if (old.intro?.video) n.intro = old.intro;
      if (old.book?.pages?.some((p) => p.image && !p.image.startsWith('bg/buch_'))) n.book = old.book; if (Object.keys(old.moderator?.clips || {}).length || Object.keys(old.moderator?.texts || {}).length) n.moderator = old.moderator;
      n.contentV = CONTENT_V; localStorage.setItem(LS_STATE, JSON.stringify(n)); bc?.postMessage(1);
    }
  } catch (e) { console.warn('Inhalte nicht aktualisiert', e); }
  // Neue Geschichte fürs Buch übernehmen, ohne den laufenden Abend anzufassen
  try { const o = JSON.parse(localStorage.getItem(LS_STATE)); if (o?.v === 1 && (o.book?.title === createState(story).book.title || o.book?.pages?.[0]?.title === 'Unsere Geschichte') && JSON.stringify(o.book) !== JSON.stringify(createState(story).book)) { o.book = createState(story).book; localStorage.setItem(LS_STATE, JSON.stringify(o)); bc?.postMessage(1); } } catch {}
  const subs = new Set();
  const c = { mode: 'local', info: null, status: 'online', online: { players: {}, tv: 1, hosts: 1 } };
  let relay = null, rel = null;
  const links = () => import('./relay.js').then((m) => { const l = m.relayLinks(); if (l) { c.joinLink = l.join; c.tvLink = l.tv; } });
  const emit = () => {
    const s = read(); c.state = viewFor(s, role === 'host' ? 'host' : 'tv'); c.you = { role };
    if (role === 'host' && rel) { Object.assign(c.state, rel.relayLists(s.participants)); c.online = relay ? relay.online() : rel.relayOnline() || c.online; if (!relay && rel.relayOnline()) c.mode = 'relay-host'; }
    subs.forEach((f) => f(c)); if (!emit.quiet) relay?.push();
  };
  bc && (bc.onmessage = emit); addEventListener('storage', (e) => { if (e.key === LS_STATE) emit(); });
  c.now = () => Date.now();
  const write = (ns, silent) => {
    localStorage.setItem(LS_STATE, JSON.stringify(ns)); bc?.postMessage(1);
    if (silent === 'tv') { emit.quiet = true; emit(); emit.quiet = false; } // TV-Status: nur Regie aktualisieren
    else if (!silent) emit(); else relay?.push();
  };
  // Genau EIN Fenster schreibt den Spielstand (Web-Lock). Alle anderen schicken ihm ihre Aktionen – sonst überschreiben sich Regie, TV und Handys gegenseitig.
  let writer = !navigator.locks; const wc = 'BroadcastChannel' in window ? new BroadcastChannel('xmas26-write') : null; const open = new Map(); const me = Math.random().toString(36).slice(2); let wn = 0;
  navigator.locks?.request('xmas26-writer', () => { writer = true; return new Promise(() => {}); });
  const applyHere = (type, payload, ctx) => {
    const s = read(); const r = apply(s, { type, payload }, { ...ctx, now: Date.now() });
    const ns = r.reset ? createState(story) : s; if (r.reset && s.game?.seen) ns.game.seen = s.game.seen; if (r.reset) ns.contentV = CONTENT_V; // schon gespielte Fragen bleiben gemerkt
    if (r.ok) write(ns, r.silent && ctx.role === 'tv' ? 'tv' : r.silent);
    return r;
  };
  if (wc) wc.onmessage = ({ data: m }) => {
    if (m.a) { const w = open.get(m.a); if (w) { open.delete(m.a); w(m.r); } return; }
    if (m.q && writer) { const r = applyHere(m.type, m.payload, m.ctx); wc.postMessage({ a: m.q, r: { ok: r.ok, error: r.error, silent: r.silent } }); }
  };
  const dispatch = (type, payload, ctx) => {
    if (writer || !wc) return applyHere(type, payload, ctx);
    return new Promise((ok) => { const id = me + ++wn; open.set(id, ok); wc.postMessage({ q: id, type, payload, ctx }); setTimeout(() => { if (open.delete(id)) ok(applyHere(type, payload, ctx)); }, 2500); });
  };
  c.send = async (type, payload) => {
    if (rel && ['join:approve', 'join:deny', 'device:remove'].includes(type)) { const r = relay ? relay.hostAction(type, payload) : rel.relayHostAction(type, payload); emit(); return r; }
    return dispatch(type, payload, { role: type.startsWith('tv:') ? 'tv' : 'host' });
  };
  c.on = (f) => { subs.add(f); f(c); return () => subs.delete(f); };
  // Automatische Spielabläufe (Millionär): läuft ohne Klicken weiter
  setInterval(() => { const g = read().game; if (g?.mil?.auto && g.mil.state !== 'done') c.send('mil:tick'); if (g?.auto || (g?.bz?.auto && g.bz.state !== 'done') || (g?.taboo?.auto && g.taboo.state !== 'done')) c.send('game:tick'); if (read().movie?.awaitChoice) c.send('movie:tick'); }, 500);
  c.upload = async (file) => { const id = 'idb:' + Date.now() + '-' + file.name; await idbPut(id, file); return id; };
  c.close = () => bc?.close();
  // Auf der Webseite ohne Laptop-Server: Regie verteilt alles über Supabase an Handys und Fernseher
  if (role === 'host' && navigator.onLine !== false) {
    import('./relay.js').then(async (m) => {
      rel = m; m.onRelayChange(() => emit());
      await m.relayConfig(); await links(); emit();
      relay = await m.startRelayHost({ getState: read, dispatch, viewFor, onChange: emit, onStatus: (st) => { c.relayStatus = st; c.mode = st === 'online' ? 'relay-host' : 'local'; if (st === 'error') c.relayError = 'Supabase hat die Verbindung abgelehnt'; emit(); } });
      c.mode = (relay && c.relayStatus === 'online') || (!relay && m.relayOnline()) ? 'relay-host' : 'local'; emit();
      if (!relay) setInterval(() => { const on = !!m.relayOnline(); if (on !== (c.mode === 'relay-host')) { c.mode = on ? 'relay-host' : 'local'; emit(); } }, 4000);
    }).catch((e) => { console.warn('Relay nicht verfügbar', e); c.relayError = String(e?.message || e); emit(); });
  } else links();
  emit();
  return c;
}

// ---------- IndexedDB für Medien im Einzelgerätemodus ----------
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('xmas26-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function idbPut(k, v) { const db = await idb(); return new Promise((ok, no) => { const tx = db.transaction('f', 'readwrite'); tx.objectStore('f').put(v, k); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); }
async function idbGet(k) { const db = await idb(); return new Promise((ok) => { const r = db.transaction('f').objectStore('f').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); }
const urlCache = new Map();
// Ohne Laptop-Server (GitHub-Webseite) liegen die Medien privat im Browser des Laptops (IndexedDB), importiert über «Medienordner importieren»
let SERVER_MODE = false;
export const setServerMode = (v) => { SERVER_MODE = v; };
const localKey = (src) => { if (src.startsWith('idb:') || src.startsWith('http') || src.startsWith('blob:') || src.startsWith('data:')) return null; return 'idb:media/' + src.replace(/^\/?(media\/)?/, ''); };
export async function mediaUrl(src) {
  if (!src) return '';
  if (!SERVER_MODE) { const k = localKey(src); if (k) src = k; }
  if (!src.startsWith('idb:')) return src.startsWith('/') || src.startsWith('http') || src.startsWith('blob:') ? src : '/media/' + src;
  if (urlCache.has(src)) return urlCache.get(src);
  const b = await idbGet(src);
  if (!b) { if (src.startsWith('idb:media/') && PUBLIC_MEDIA.test(src.slice(10))) return 'media/' + src.slice(10); return ''; } // mitgelieferte Musik/Lieder der Webseite
  const u = URL.createObjectURL(b); urlCache.set(src, u); return u;
}
// Frei lizenzierte Musik und Lieder liegen direkt auf der Webseite (public/media), alles Private kommt per Medienordner
const PUBLIC_MEDIA = /^(music|songs|voice\/mod|bg|fx)\//;
export async function importMediaFiles(files, onProgress = () => {}) {
  let n = 0, bytes = 0; const list = [...files].filter((f) => /\.(mp4|m4v|webm|mov|mp3|m4a|wav|ogg|vtt|jpg|jpeg|png|webp)$/i.test(f.name) && !/film-raw|\/raw\/|_sample_|_cand_|_alt_|3d-frames|film-neu/.test(f.webkitRelativePath || f.name));
  for (const f of list) {
    const rel = (f.webkitRelativePath || f.name).split('/').slice(1).join('/') || f.name; // Ordnername «media» abschneiden
    await idbPut('idb:media/' + rel, f); await idbPut('mark:' + rel, ''); urlCache.delete('idb:media/' + rel); n++; bytes += f.size; onProgress(n, list.length, rel);
  }
  return { n, bytes };
}
// Film von der Webseite (filmload.js)
export async function putMedia(rel, blob) { const k = 'idb:media/' + rel; await idbPut(k, blob); urlCache.delete(k); }
export async function getMark(rel) { return (await idbGet('idb:media/' + rel)) ? idbGet('mark:' + rel) : null; }
export const setMark = (rel, h) => idbPut('mark:' + rel, h);
const existCache = new Map();
export async function mediaExists(src) {
  if (!src) return false;
  if (!SERVER_MODE && !src.startsWith('blob:')) { const k = localKey(src); if (k) src = k; }
  if (src.startsWith('blob:')) return true;
  if (src.startsWith('idb:media/') && PUBLIC_MEDIA.test(src.slice(10)) && !(await idbGet(src))) src = 'media/' + src.slice(10);
  if (src.startsWith('idb:')) return !!(await idbGet(src));
  const hit = existCache.get(src); if (hit && (hit.ok || Date.now() - hit.at < 20000)) return hit.ok; // Ergebnis kurz merken (weniger Anfragen)
  let ok = false; try { const r = await fetch(await mediaUrl(src), { method: 'HEAD', cache: 'no-store' }); ok = r.ok; } catch {}
  existCache.set(src, { ok, at: Date.now() }); return ok;
}
