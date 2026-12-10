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
