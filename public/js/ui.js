export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Buchstaben einzeln animieren, aber Wörter nie mitten im Wort umbrechen («Schokolad|e»)
export const letters = (text, delay = 0, step = 0.06) => { let i = 0; return String(text).split(' ').map((w) => { const out = `<span class="w">${[...w].map((ch) => `<span style="animation-delay:${(delay + i++ * step).toFixed(2)}s">${esc(ch)}</span>`).join('')}</span>`; i++; return out; }).join(' '); };
export const pad = (n) => String(n).padStart(2, '0');
export const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
export function toast(msg, ms = 2600) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
// Startzeit in Europe/Zurich → Date
export function zurichDate(date, time) {
  const [y, m, d] = date.split('-').map(Number), [hh, mm] = (time || '17:00').split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  const asZ = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess - (asZ - guess));
}
export const TYPE_LABEL = { intro: 'Intro', missions: 'Missionen', netflix: 'Netflix-Film', apero: 'Apéro', fondue: 'Essen', songs: 'Lieder', book: 'Buch', prayer: 'Gebet', film: 'Kinofilm', review: 'Rückblick', dessert: 'Dessert', gameshow: 'Spielshow', escape: 'Escape-Room', reveal: 'Auflösung', gifts: 'Bescherung' };
export const SCENE_FOR = { intro: 'intro', missions: 'night', netflix: 'cinema', apero: 'cozy', fondue: 'fireplace', songs: 'bells', book: 'book', prayer: 'prayer', film: 'black', review: 'review', dessert: 'cozy', gameshow: 'stage', escape: 'escape', reveal: 'gold', gifts: 'gifts' };
export const joinUrl = (base, room, pin) => `${base.replace(/\/$/, '')}/#/join?r=${room}&k=${pin}`;
export const TROPHY_SVG = `<svg class="trophy" viewBox="0 0 200 240"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#7A5A22"/><stop offset=".3" stop-color="#FFF0C8"/><stop offset=".55" stop-color="#D4AF70"/><stop offset="1" stop-color="#6E4A1C"/></linearGradient></defs><path d="M50 20h100v40c0 40-22 70-50 72-28-2-50-32-50-72z" fill="url(#tg)"/><path d="M50 32H22c0 30 14 46 34 48M150 32h28c0 30-14 46-34 48" fill="none" stroke="url(#tg)" stroke-width="9"/><rect x="88" y="130" width="24" height="40" fill="url(#tg)"/><path d="M60 170h80l10 30H50z" fill="url(#tg)"/><rect x="40" y="200" width="120" height="22" rx="3" fill="#3A0E16"/><path d="M100 48l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#FFF6D8"/></svg>`;
