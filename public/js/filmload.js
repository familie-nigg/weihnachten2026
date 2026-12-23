// Holt den verschlüsselten Familienfilm von der Webseite, entschlüsselt ihn hier im Browser und legt ihn im Browser-Speicher ab.
// Ohne Film-Code (geheimer Link …#/host?film=CODE) sind die Dateien im Internet wertlos.
import { putMedia, getMark, setMark } from './net.js';
const DIR = 'media/film-enc/', LS = 'xmas26-film';
const un = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) => c.charCodeAt(0));
export const parseCode = (t) => (String(t || '').trim().match(/(?:film=|^)([A-Za-z0-9_-]{43})(?:$|&)/) || [])[1] || '';
export const filmCode = () => { try { return localStorage.getItem(LS) || ''; } catch { return ''; } };
export function setFilmCode(c) { const k = parseCode(c); if (k) try { localStorage.setItem(LS, k); } catch {} return k; }
// Code aus dem Link übernehmen und sofort aus der Adresszeile entfernen
export function takeCode() {
  const [p, q] = location.hash.split('?'); if (!q || !/(^|&)film=/.test(q)) return; const u = new URLSearchParams(q); const ok = setFilmCode(u.get('film')); u.delete('film');
  history.replaceState(null, '', location.pathname + location.search + p + (String(u) ? '?' + u : '')); if (ok) startFilm();
}
export const film = { state: 'idle', done: 0, total: 0, pct: 0, error: '' };
const say = (o) => { Object.assign(film, o); dispatchEvent(new Event('film-progress')); badge(); };
let running = false, silentRun = true;
async function get(url, tries = 4) {
  for (let i = 0; ; i++) { try { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; } catch (e) { if (i + 1 >= tries) throw e; await new Promise((k) => setTimeout(k, 1500 * 2 ** i)); } }
}
async function load() {
  const code = filmCode(); if (!code) return;
  const key = await crypto.subtle.importKey('raw', un(code), 'AES-GCM', false, ['decrypt']);
  const { files } = await (await get(DIR + 'index.json')).json(); const sum = files.reduce((a, f) => a + f.s, 0); let bytes = 0, n = 0;
  try { await navigator.storage?.persist?.(); } catch {}
  for (const f of files) {
    if (await getMark('film/' + f.n) !== f.h) {
      silentRun = false; say({ state: 'load', done: n, total: files.length, pct: Math.round(100 * bytes / sum) });
      const b = new Uint8Array(await (await get(DIR + f.n + '.bin?h=' + f.h)).arrayBuffer()); let pt;
      try { pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: new TextEncoder().encode(f.n) }, key, b.subarray(12)); } catch { throw new Error('Film-Code stimmt nicht'); }
      await putMedia('film/' + f.n, new Blob([pt], { type: f.n.endsWith('.mp4') ? 'video/mp4' : 'text/vtt' })); await setMark('film/' + f.n, f.h);
    }
    n++; bytes += f.s;
  }
  say({ state: 'ready', done: n, total: files.length, pct: 100 }); dispatchEvent(new Event('film-ready'));
}
export async function startFilm() {
  if (running || !filmCode()) return; running = true;
  const go = async () => { try { await load(); } catch (e) { console.warn('Film', e); say({ state: 'error', error: e?.name === 'QuotaExceededError' ? 'Zu wenig Speicherplatz' : e?.message || 'Fehler' }); if (!/Code/.test(film.error)) setTimeout(startFilm, 15000); } };
  // Nur ein Fenster lädt, das andere wartet und nimmt danach das fertige Ergebnis
  try { if (navigator.locks) await navigator.locks.request('xmas26-film', go); else await go(); } finally { running = false; }
}
function badge() {
  let el = document.getElementById('filmBadge'); if (film.state === 'ready' && silentRun) return;
  if (!el) { el = document.createElement('div'); el.id = 'filmBadge'; document.documentElement.appendChild(el); }
  el.textContent = film.state === 'load' ? `🎬 Film wird geladen … ${film.pct} %` : film.state === 'ready' ? '🎬 Film ist bereit ✓' : `🎬 Film: ${film.error}`;
  clearTimeout(badge.t); if (film.state !== 'load') badge.t = setTimeout(() => el.remove(), 8000);
}
takeCode(); addEventListener('hashchange', takeCode); startFilm();
