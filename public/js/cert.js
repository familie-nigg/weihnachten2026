// Druckbare Siegerurkunde (über den Druckdialog auch als PDF speicherbar)
import { esc } from './ui.js';

export function printCertificate(S, onlyWinner = false) {
  const g = S.game; const rank = S.participants.map((p) => ({ ...p, pts: g.scores[p.id] || 0 })).sort((a, b) => b.pts - a.pts);
  rank.forEach((r) => { r.place = 1 + rank.filter((x) => x.pts > r.pts).length; });
  const list = onlyWinner ? rank.filter((r) => r.place === 1) : rank;
  const date = new Date(S.settings.date + 'T12:00:00').toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });
  const title = (pl) => (pl === 1 ? 'Siegerurkunde' : 'Urkunde');
  let box = document.getElementById('printArea'); if (!box) { box = document.createElement('div'); box.id = 'printArea'; document.body.appendChild(box); }
  box.innerHTML = list.map((r) => `<section class="cert"><div class="cframe"><div class="cstar">✦ ✦ ✦</div><div class="ck">${esc(S.settings.title)}</div><h1>${title(r.place)}</h1><p class="cfor">verliehen an</p><div class="cname">${esc(r.name)}</div>
    <p class="ctext">für den <b>${r.place}. Platz</b> in der grossen Familien-Spielshow<br>mit <b>${r.pts} Punkten</b>${r.place === 1 ? '<br>und den Titel «Weihnachts-Champion»' : ''}.</p>
    <div class="ctrophy">${r.place === 1 ? '🏆' : r.place === 2 ? '🥈' : r.place === 3 ? '🥉' : '⭐'}</div><div class="cfoot"><span>${esc(S.settings.family)}</span><span>Heiligabend, ${esc(date)}</span></div></div></section>`).join('');
  document.body.classList.add('printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); }, 100);
}

// Spickzettel für den Admin: Ablauf, Zeiten und alle Lösungen auf einer Seite
export function printCheatSheet(S, riddles) {
  let box = document.getElementById('printArea'); if (!box) { box = document.createElement('div'); box.id = 'printArea'; document.body.appendChild(box); }
  const prog = S.program.filter((p) => p.status !== 'skipped').map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.time)}</td><td><b>${esc(p.title)}</b><br><small>${esc(p.subtitle || '')}</small></td></tr>`).join('');
  const esc8 = riddles.map((r, i) => `<li><b>${i + 1}. ${esc(r.title)}:</b> ${esc(r.hints.at(-1))}</li>`).join('');
  box.innerHTML = `<section class="cheat"><h1>Spickzettel – ${esc(S.settings.title)}</h1><p class="sub">Nur für den Admin · ${esc(S.settings.family)}</p>
    <h2>Ablauf</h2><table>${prog}</table>
    <h2>Escape-Room – Lösungen</h2><ol class="plain">${esc8}</ol>
    <h2>Notfall</h2><ul><li>Laptop abgestürzt: Server neu starten (start.command) – der Abend läuft dort weiter, wo er war.</li><li>Handy getrennt: Seite neu laden, es verbindet sich wieder.</li><li>Bescherung: kann nicht übersprungen werden, kommt immer zuletzt.</li></ul></section>`;
  document.body.classList.add('printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); }, 100);
}

// Siegerurkunde als PNG (A4 quer, 2480 × 1754 px ≈ 300 dpi) – für den Versand per E-Mail
export async function certificatePNG(S, pid) {
  try { await document.fonts?.ready; } catch {}
  const g = S.game, p = S.participants.find((x) => x.id === pid); const pts = g.scores[pid] || 0;
  const W = 2480, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const date = new Date(S.settings.date + 'T12:00:00').toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });
  const bg = x.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, W * 0.7); bg.addColorStop(0, '#FFFBF0'); bg.addColorStop(1, '#EFE2C4'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const gold = x.createLinearGradient(0, 0, W, H); gold.addColorStop(0, '#7A5A22'); gold.addColorStop(.3, '#E8CB91'); gold.addColorStop(.5, '#B08A44'); gold.addColorStop(.7, '#F3DDA8'); gold.addColorStop(1, '#6E4A1C');
  x.strokeStyle = '#711F2B'; x.lineWidth = 10; x.strokeRect(70, 70, W - 140, H - 140);
  x.strokeStyle = gold; x.lineWidth = 26; x.strokeRect(110, 110, W - 220, H - 220); x.lineWidth = 6; x.strokeRect(160, 160, W - 320, H - 320);
  // Eckornamente
  x.fillStyle = gold; for (const [cx, cy] of [[160, 160], [W - 160, 160], [160, H - 160], [W - 160, H - 160]]) { x.beginPath(); x.arc(cx, cy, 34, 0, Math.PI * 2); x.fill(); }
  const T = (txt, y, font, color, ls = 0) => { x.font = font; x.fillStyle = color; x.textAlign = 'center'; x.letterSpacing = ls + 'px'; x.fillText(txt, W / 2, y); x.letterSpacing = '0px'; };
  T('✦   ✦   ✦', 330, '64px Georgia, serif', '#B08A44', 20);
  T(String(S.settings.title || 'CHRISTMAS EXPERIENCE 2026').toUpperCase(), 430, '600 46px Montserrat, Arial, sans-serif', '#711F2B', 18);
  T('Siegerurkunde', 620, '700 170px Cinzel, Georgia, serif', gold);
  T('verliehen an', 760, 'italic 58px Georgia, serif', '#2A1E12');
  T(p?.name || '', 960, '700 190px Cinzel, Georgia, serif', '#10291F');
  x.strokeStyle = gold; x.lineWidth = 4; x.beginPath(); x.moveTo(W / 2 - 520, 1010); x.lineTo(W / 2 + 520, 1010); x.stroke();
  T('für den 1. Platz in der grossen Familien-Spielshow', 1120, '58px Georgia, serif', '#2A1E12');
  T(`mit ${pts} Punkten und den Titel «Weihnachts-Champion»`, 1200, '58px Georgia, serif', '#2A1E12');
  // Pokal
  const cx = W / 2, cy = 1370; x.fillStyle = gold; x.beginPath(); x.moveTo(cx - 90, cy - 70); x.lineTo(cx + 90, cy - 70); x.quadraticCurveTo(cx + 90, cy + 40, cx, cy + 50); x.quadraticCurveTo(cx - 90, cy + 40, cx - 90, cy - 70); x.fill();
  x.fillRect(cx - 14, cy + 48, 28, 50); x.fillRect(cx - 70, cy + 96, 140, 26); x.lineWidth = 14; x.strokeStyle = gold; x.beginPath(); x.arc(cx - 95, cy - 25, 38, Math.PI * .5, Math.PI * 1.5); x.stroke(); x.beginPath(); x.arc(cx + 95, cy - 25, 38, -Math.PI * .5, Math.PI * .5); x.stroke();
  x.font = '48px Georgia, serif'; x.fillStyle = '#555'; x.textAlign = 'left'; x.fillText(S.settings.family, 300, H - 260); x.textAlign = 'right'; x.fillText('Heiligabend, ' + date, W - 300, H - 260);
  return c.toDataURL('image/jpeg', 0.93);
}
