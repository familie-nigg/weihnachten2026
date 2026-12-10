// Echtzeit über Supabase Realtime (für die GitHub-Webseite ohne eigenen Server).
// Die Regie auf dem Laptop ist der «Server»: sie hält den Stand und schickt jedem Gerät seine Ansicht.
// Sicherheit: geheimer Kanalname (nur im QR-Code / TV-Link), jede Nachricht ist mit AES-GCM verschlüsselt.
// Handys handeln per ECDH einen eigenen Schlüssel mit der Regie aus; der Fingerabdruck des Regie-Schlüssels steht im QR-Code.
export const SB_URL = 'https://gahwuwqpoddatgzcrprh.supabase.co';
export const SB_KEY = 'sb_publishable_4IyU2Ls_7UnacLr4ZLaprA_efkgwbeb';

const enc = new TextEncoder(), dec = new TextDecoder();
export const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)), (c) => c.charCodeAt(0));
export const randId = (n = 18) => b64u(crypto.getRandomValues(new Uint8Array(n)));

// ---------- Kryptografie ----------
export async function aesKeyFromRaw(raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
export async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { iv: b64u(iv), ct: b64u(ct) };
}
export async function open(key, box) {
  try { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(box.iv) }, key, unb64u(box.ct)); return JSON.parse(dec.decode(pt)); } catch { return null; }
}
export async function ecdhPair() { return crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']); }
export async function exportPub(k) { return b64u(await crypto.subtle.exportKey('raw', k)); }
export async function importPub(s) { return crypto.subtle.importKey('raw', unb64u(s), { name: 'ECDH', namedCurve: 'P-256' }, true, []); }
export async function fingerprint(pubB64) { return b64u(await crypto.subtle.digest('SHA-256', unb64u(pubB64))).slice(0, 16); }
export async function sharedKey(priv, pub, salt) {
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256);
  const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(salt), info: enc.encode('xmas26') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function saveKeyPair(kp) { return { pub: await exportPub(kp.publicKey), priv: await crypto.subtle.exportKey('jwk', kp.privateKey) }; }
export async function loadKeyPair(o) { return { publicKey: await importPub(o.pub), privateKey: await crypto.subtle.importKey('jwk', o.priv, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub: o.pub }; }

// ---------- Minimaler Supabase-Realtime-Client (Phoenix-Protokoll, nur Broadcast) ----------
export function channel(name, onMsg, onStatus = () => {}) {
  let ws = null, ref = 0, joinRef = null, hb = null, alive = true, backoff = 1000; const queue = [];
  const topic = 'realtime:' + name;
  const raw = (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const connect = () => {
    if (!alive) return;
    onStatus('connecting');
    ws = new WebSocket(`${SB_URL.replace('https', 'wss')}/realtime/v1/websocket?apikey=${encodeURIComponent(SB_KEY)}&vsn=1.0.0`);
    ws.onopen = () => {
      joinRef = String(++ref);
      raw({ topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: joinRef, join_ref: joinRef });
      clearInterval(hb); hb = setInterval(() => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 25000);
    };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.event === 'phx_reply' && m.ref === joinRef) {
        if (m.payload?.status === 'ok') { backoff = 1000; onStatus('online'); while (queue.length) send(queue.shift()); }
        else onStatus('error');
      } else if (m.event === 'broadcast' && m.topic === topic) onMsg(m.payload?.payload);
      else if (m.event === 'phx_error' || m.event === 'phx_close') ws.close();
    };
    ws.onclose = () => { clearInterval(hb); onStatus('reconnecting'); if (alive) setTimeout(connect, backoff = Math.min(15000, backoff * 1.6)); };
    ws.onerror = () => { try { ws.close(); } catch {} };
  };
  const send = (payload) => {
    if (ws?.readyState !== 1) { if (queue.length < 50) queue.push(payload); return; }
    raw({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload }, ref: String(++ref), join_ref: joinRef });
  };
  connect();
  addEventListener('online', () => { if (ws?.readyState !== 1) { try { ws?.close(); } catch {} } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ws?.readyState !== 1) { try { ws?.close(); } catch {} } });
  return { send, close() { alive = false; clearInterval(hb); try { ws?.close(); } catch {} }, get ready() { return ws?.readyState === 1; } };
}

// ---------- Regie als Server (läuft in genau einem Tab des Laptops) ----------
const RK = 'xmas26-relay';
const rget = () => { try { return JSON.parse(localStorage.getItem(RK)) || null; } catch { return null; } };
const rset = (v) => { try { localStorage.setItem(RK, JSON.stringify(v)); } catch {} };
export async function relayConfig(create = true) {
  let r = rget();
  if (!r && create) { const kp = await saveKeyPair(await ecdhPair()); r = { ch: 'xmas26-' + randId(18), kp, tvKey: randId(32), devices: {} }; rset(r); }
  if (r && !r.fp) { r.fp = await fingerprint(r.kp.pub); rset(r); }
  return r;
}
export function relayLinks(base = location.origin + location.pathname) {
  const r = rget(); if (!r?.fp) return null;
  const b = base.replace(/[#?].*$/, '').replace(/index\.html$/, '');
  return { join: `${b}#/join?c=${r.ch}&f=${r.fp}`, tv: `${b}#/tv?c=${r.ch}&t=${r.tvKey}` };
}
export function resetRelay() { rset(null); }
const RBC = 'BroadcastChannel' in self ? new BroadcastChannel('xmas26-relay') : null;
// Beitrittsanfragen und Geräte – in jedem Regie-Fenster sichtbar (liegen im Browser-Speicher)
export function relayLists(participants) {
  const r = rget(); const devs = r?.devices || {}; const nameOf = (pid) => participants.find((p) => p.id === pid)?.name || '?';
  return {
    joinRequests: Object.entries(devs).filter(([, v]) => !v.approved).map(([id, v]) => ({ id: id.slice(0, 10), pid: v.pid, name: nameOf(v.pid), device: v.device || 'Gerät' })),
    devices: Object.entries(devs).filter(([, v]) => v.approved).map(([id, v]) => ({ id: id.slice(0, 10), pid: v.pid, name: nameOf(v.pid), device: v.device || 'Gerät', at: v.at })),
  };
}
export function relayOnline() { try { const o = JSON.parse(localStorage.getItem('xmas26-relay-online')); if (o && Date.now() - o.t < 15000) return o.o; } catch {} return null; }
// Zulassen / Ablehnen / Entfernen aus einem beliebigen Regie-Fenster
export function relayHostAction(type, payload) {
  const r = rget(); if (!r) return { ok: false, error: 'Keine Verbindung' };
  const id = Object.keys(r.devices).find((t) => t.slice(0, 10) === String(payload?.id || ''));
  if (!id) return { ok: false, error: 'Anfrage nicht mehr vorhanden' };
  const v = r.devices[id];
  if (type === 'join:approve') { for (const [t, x] of Object.entries(r.devices)) if (t !== id && x.pid === v.pid) delete r.devices[t]; v.approved = true; v.at = Date.now(); }
  else delete r.devices[id];
  rset(r); RBC?.postMessage({ k: 'cfg', removed: type === 'join:approve' ? [] : [id] }); return { ok: true };
}
export const onRelayChange = (fn) => { RBC?.addEventListener('message', fn); addEventListener('storage', (e) => { if (e.key === RK || e.key === 'xmas26-relay-online') fn(); }); };

export async function startRelayHost({ getState, setState, apply, viewFor, onChange, onStatus = () => {} }) {
  if (navigator.locks) { // nur ein Tab ist der Server
    const got = await new Promise((ok) => { navigator.locks.request('xmas26-relay-host', { ifAvailable: true }, (l) => { ok(!!l); if (l) return new Promise(() => {}); }); });
    if (!got) {
      // Ein anderes Fenster hat die Verbindung – meldet es sich nicht (hängt/alt), übernimmt dieses Fenster nach 6 s
      await new Promise((ok) => setTimeout(ok, 6000));
      if (relayOnline()) { navigator.locks.request('xmas26-relay-host', () => { location.reload(); return new Promise(() => {}); }); return null; }
      await new Promise((ok) => { navigator.locks.request('xmas26-relay-host', { steal: true }, () => { ok(); return new Promise(() => {}); }); });
    }
  }
  let cfg = await relayConfig(); const kp = await loadKeyPair(cfg.kp); const tvKey = await aesKeyFromRaw(unb64u(cfg.tvKey));
  const keys = new Map(), seen = new Map(); let tvSeen = 0, lastTvPush = 0;
  const devKey = async (id) => { if (keys.has(id)) return keys.get(id); const d = cfg.devices[id]; if (!d) return null; const k = await sharedKey(kp.privateKey, await importPub(d.pub), cfg.ch + id); keys.set(id, k); return k; };
  const save = () => { const cur = rget() || cfg; cfg = { ...cur, devices: { ...cur.devices, ...cfg.devices } }; rset(cfg); };
  const online = () => { const o = { players: {}, tv: Date.now() - tvSeen < 25000 ? 1 : 0, hosts: 1 }; for (const [id, t] of seen) if (Date.now() - t < 25000 && cfg.devices[id]?.approved) o.players[cfg.devices[id].pid] = true; return o; };
  const parts = () => getState().participants;
  const nameOf = (pid) => parts().find((p) => p.id === pid)?.name || '?';
  const lists = () => ({
    joinRequests: Object.entries(cfg.devices).filter(([, v]) => !v.approved).map(([id, v]) => ({ id: id.slice(0, 10), pid: v.pid, name: nameOf(v.pid), device: v.device || 'Gerät' })),
    devices: Object.entries(cfg.devices).filter(([, v]) => v.approved).map(([id, v]) => ({ id: id.slice(0, 10), pid: v.pid, name: nameOf(v.pid), device: v.device || 'Gerät', at: v.at })),
  });
  const sendDev = async (id, body) => { const k = await devKey(id); if (k) ch.send({ k: 'v', d: id, b: await seal(k, body) }); };
  const viewDev = (id) => { const d = cfg.devices[id]; if (!d) return { removed: true }; if (!d.approved) return { pending: true, name: nameOf(d.pid), family: getState().settings.family }; return viewFor(getState(), 'player', d.pid); };
  const pushDev = (id) => sendDev(id, { now: Date.now(), state: viewDev(id), online: online(), you: { role: cfg.devices[id]?.approved ? 'player' : 'pending', pid: cfg.devices[id]?.pid } });
  let tvTimer = null;
  const pushAll = () => {
    clearTimeout(tvTimer);
    tvTimer = setTimeout(async () => {
      for (const id of Object.keys(cfg.devices)) if (Date.now() - (seen.get(id) || 0) < 60000) pushDev(id);
      if (Date.now() - tvSeen < 60000) { const v = viewFor(getState(), 'tv'); v.room.pin = getState().room.pin; ch.send({ k: 'tv', b: await seal(tvKey, { now: Date.now(), state: v, online: online(), you: { role: 'tv' }, joinLink: relayLinks()?.join }) }); }
    }, 40);
  };
  const ch = channel(cfg.ch, async (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.k === 'join' && typeof m.d === 'string' && m.d.length < 40 && typeof m.pub === 'string' && m.pub.length < 120) { // neues Handy
      if (!parts().some((p) => p.id === m.pid)) return;
      const ex = cfg.devices[m.d];
      if (!ex) { if (Object.values(cfg.devices).filter((v) => !v.approved).length >= 10) return; cfg.devices[m.d] = { pid: m.pid, pub: m.pub, device: String(m.dev || 'Gerät').slice(0, 30), approved: false, at: Date.now() }; save(); onChange(); }
      else if (ex.pub !== m.pub) return; // fremdes Gerät mit gleicher Kennung
      ch.send({ k: 'hello', d: m.d, pub: kp.pub }); seen.set(m.d, Date.now()); pushDev(m.d); return;
    }
    if (m.k === 'x' && cfg.devices[m.d]) { // verschlüsselte Nachricht eines Handys
      const k = await devKey(m.d); const body = k && await open(k, m.b); if (!body) return;
      seen.set(m.d, Date.now()); const d = cfg.devices[m.d];
      if (body.t === 'ping') return pushDev(m.d);
      if (body.t === 'act' && d.approved && typeof body.type === 'string' && body.type.length < 40) {
        const s = getState(); const r = apply(s, { type: body.type, payload: body.payload }, { role: 'player', pid: d.pid, now: Date.now() });
        if (r.ok) setState(s, r.silent);
        sendDev(m.d, { reply: body.id, res: r.ok ? { ok: true } : { ok: false, error: r.error } });
      } else if (body.t === 'act') sendDev(m.d, { reply: body.id, res: { ok: false, error: 'Warte auf Freigabe durch den Gastgeber' } });
      return;
    }
    if (m.k === 'tvx') { // Fernseher (eigenes Gerät)
      const body = await open(tvKey, m.b); if (!body) return; tvSeen = Date.now();
      if (body.t === 'act' && typeof body.type === 'string' && body.type.startsWith('tv:')) { const s = getState(); const r = apply(s, { type: body.type, payload: body.payload }, { role: 'tv', now: Date.now() }); if (r.ok) setState(s, r.silent ? 'tv' : false); }
      if (body.t === 'ping' || !lastTvPush || Date.now() - lastTvPush > 10000) { lastTvPush = Date.now(); pushAll(); }
    }
  }, (st) => { onStatus(st); if (st === 'online') pushAll(); });
  setInterval(pushAll, 12000);
  setInterval(() => { try { localStorage.setItem('xmas26-relay-online', JSON.stringify({ t: Date.now(), o: online() })); } catch {} }, 3000);
  RBC?.addEventListener('message', (e) => {
    if (e.data?.k !== 'cfg') return; const before = cfg.devices; const fresh = rget()?.devices || {};
    for (const id of Object.keys(before)) if (!fresh[id]) { sendDev(id, { state: { removed: true } }); keys.delete(id); }
    cfg.devices = fresh; for (const id of Object.keys(fresh)) pushDev(id); pushAll(); onChange();
  });
  return {
    push: pushAll, online, lists,
    // Regie-Aktionen für Geräte (wie beim Laptop-Server)
    hostAction(type, payload) {
      const id = Object.keys(cfg.devices).find((t) => t.slice(0, 10) === String(payload?.id || ''));
      const r = relayHostAction(type, payload); if (!r.ok) return r;
      const fresh = rget()?.devices || {}; for (const t of Object.keys(cfg.devices)) if (!fresh[t]) { sendDev(t, { state: { removed: true } }); keys.delete(t); }
      cfg.devices = fresh; if (id) pushDev(id); pushAll(); onChange(); return { ok: true };
    },
  };
}

// ---------- Handy / Fernseher über Supabase ----------
export async function relayClient(role, { c: chName, f: fp, t: tvKeyStr }, subs) {
  const conn = { mode: 'relay', info: null, state: null, online: null, you: null, status: 'connecting', lastMsg: 0 }; let offset = 0;
  const waiting = new Map(); let seq = 0;
  let key = null, devId = null, myPair = null;
  if (role === 'tv') key = await aesKeyFromRaw(unb64u(tvKeyStr));
  else {
    const store = JSON.parse(localStorage.getItem('xmas26-relaydev') || 'null');
    if (store?.ch === chName) { devId = store.id; myPair = await loadKeyPair(store.kp); }
    else { devId = randId(12); myPair = await loadKeyPair(await saveKeyPair(await ecdhPair())); }
  }
  const persist = async () => localStorage.setItem('xmas26-relaydev', JSON.stringify({ ch: chName, id: devId, kp: await saveKeyPair(myPair), pid: conn.pid }));
  const emit = () => subs.forEach((f) => f(conn));
  const handle = async (body) => {
    if (body.reply) { const w = waiting.get(body.reply); if (w) { waiting.delete(body.reply); w(body.res); } return; }
    if (body.now) offset = body.now - Date.now();
    if (body.state) { conn.state = body.state; conn.online = body.online || null; conn.you = body.you || null; if (body.joinLink) conn.joinLink = body.joinLink; conn.status = 'online'; conn.lastMsg = Date.now(); emit(); }
  };
  const ch = channel(chName, async (m) => {
    if (!m) return;
    if (role === 'tv') { if (m.k === 'tv') { const b = await open(key, m.b); if (b) handle(b); } return; }
    if (m.d !== devId) return;
    if (m.k === 'hello' && !key) { if ((await fingerprint(m.pub)) !== fp) return; key = await sharedKey(myPair.privateKey, await importPub(m.pub), chName + devId); ping(); return; }
    if (m.k === 'v' && key) { const b = await open(key, m.b); if (b) handle(b); }
  }, (st) => { if (st === 'online') { conn.status = conn.state ? 'online' : 'connecting'; hello(); ping(); } else if (st === 'reconnecting') { conn.status = 'reconnecting'; emit(); } });
  const hello = () => { if (role !== 'tv' && conn.pid) ch.send({ k: 'join', d: devId, pid: conn.pid, pub: myPair.pub, dev: /iPhone/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android-Handy' : /iPad/.test(navigator.userAgent) ? 'iPad' : 'Gerät' }); };
  const ping = async () => { if (role === 'tv') ch.send({ k: 'tvx', b: await seal(key, { t: 'ping' }) }); else if (key) ch.send({ k: 'x', d: devId, b: await seal(key, { t: 'ping' }) }); };
  setInterval(ping, 10000);
  conn.join = async (pid) => { conn.pid = pid; await persist(); hello(); };
  conn.pid = JSON.parse(localStorage.getItem('xmas26-relaydev') || 'null')?.ch === chName ? JSON.parse(localStorage.getItem('xmas26-relaydev')).pid : null;
  conn.now = () => Date.now() + offset;
  conn.send = async (type, payload) => {
    if (!key) return { ok: false, error: 'Noch nicht verbunden' };
    const id = ++seq; const body = { t: 'act', type, payload, id };
    const box = await seal(key, body);
    ch.send(role === 'tv' ? { k: 'tvx', b: box } : { k: 'x', d: devId, b: box });
    if (role === 'tv') return { ok: true };
    return new Promise((ok) => { waiting.set(id, ok); setTimeout(() => { if (waiting.delete(id)) ok({ ok: false, error: 'Keine Antwort von der Regie' }); }, 8000); });
  };
  conn.on = (f) => { subs.add(f); if (conn.state) f(conn); return () => subs.delete(f); };
  conn.reset = () => { localStorage.removeItem('xmas26-relaydev'); };
  conn.close = () => ch.close();
  if (conn.pid) hello();
  return conn;
}
