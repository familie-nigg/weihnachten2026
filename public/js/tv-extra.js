// TV: Missionen-Auflösung mit Umschlägen und Bescherung mit 3D-Glücksrad
import { esc, letters } from './ui.js';
import { chime } from './audio.js';
import { GIFT_GROUPS, giftPool } from './engine.js';

const mtext = (m) => String(m || '').split('|').pop().trim();
const mcat = (m) => (String(m).includes('|') ? String(m).split('|')[0].trim() : 'Mission');

export const revealKey = (S) => JSON.stringify([S.missions.revealIndex, S.missions.envelope, S.missions.done]);
export function renderReveal(c) {
  const { S, L, nameOf } = c; const mi = S.missions, i = mi.revealIndex, p = S.participants[i];
  if (!p) {
    L.innerHTML = `<div class="center"><div class="kicker fade-up">Der Moment der Wahrheit</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh">${letters('Die geheimen Missionen', 0.3, 0.05)}</h1><div class="envelopes" style="margin-top:5vh">${S.participants.map((x, k) => `<div class="env" style="--r:${(k % 2 ? 1 : -1) * 3}deg;animation-delay:${1 + k * 0.15}s"><b>${esc(x.name)}</b><div style="height:9vh"></div></div>`).join('')}</div><div class="sub fade-up" style="animation-delay:2.4s;margin-top:4vh">Jede Person hatte drei geheime Aufträge</div></div>`;
    return;
  }
  const list = mi.assigned[p.id] || []; const done = mi.done[p.id] || [];
  const pts = done.filter((d) => d === true).length * 100;
  L.innerHTML = `<div class="center"><div class="kicker fade-up">Person ${i + 1} von ${S.participants.length}</div><h1 class="title-xl gold fade-up" style="margin:1vh 0 4vh">${esc(nameOf(p.id))}</h1>
    <div class="env3">${[0, 1, 2].map((k) => { const open = k < list.length; return `<div class="env-card ${open ? 'open' : ''}"><div class="flap"></div><div class="letter">${open ? `<small>${esc(mcat(list[k]))}</small><p>«${esc(mtext(list[k]))}»</p>${done[k] === true ? '<div class="stamp ok">Erfüllt</div>' : done[k] === false ? '<div class="stamp no">Nicht erfüllt</div>' : ''}` : ''}</div><div class="seal">${k + 1}</div></div>`; }).join('')}</div>
    ${pts ? `<div class="sub fade-up" style="margin-top:4vh">+${pts} Punkte für ${esc(p.name)}</div>` : ''}</div>`;
}

// ---------- Glücksrad ----------
export const giftsKey = (S) => JSON.stringify([S.gifts.order, S.gifts.spin?.at, S.gifts.finale]);
export function renderGifts(c) {
  const { S, L, nameOf, stage, now, tick, say } = c; const g = S.gifts;
  if (g.finale) {
    stage.set('gifts');
    L.innerHTML = `<div class="center"><div class="finale-veil"><div class="kicker fade-up">Ein Abend voller Wunder</div><h1 class="title-xl gold reveal-letters" style="margin-top:2vh">${letters('Frohe Weihnachten,', 0.4, 0.07)}<br>${letters(S.settings.family + '.', 1.8, 0.07)}</h1><div class="ornament fade-in" style="animation-delay:3.5s"></div></div></div>`;
    c.fireworks(); c.voice('finale', 'finale:' + S.evening.itemStartedAt, `Frohe Weihnachten, ${S.settings.family}. Was für ein wundervoller Abend.`);
    setTimeout(() => { if (c.S.gifts.finale) { stage.set('fireplace'); c.stopFireworks(); L.innerHTML = `<div class="lower fade-in" style="justify-content:center"><span class="chip">🔥 Gemütlicher Kaminabend · ${esc(S.settings.family)}</span></div>`; } }, 25000);
    return;
  }
  stage.set('gifts');
  const sp = g.spin; const drawn = g.order.slice(0, sp ? g.order.length - 1 : g.order.length);
  const people = sp ? sp.left : giftPool(S).filter((id) => !g.order.includes(id));
  const landed = !sp || now() >= sp.at + sp.dur; const shown = landed ? g.order : g.order.slice(0, -1); // Name erst zeigen, wenn das Rad steht
  const chipHTML = (list) => list.map((id, k) => `<span class="chip ${k === g.order.length - 1 && sp ? 'now' : ''}">${k + 1}. ${esc(nameOf(id))}</span>`).join('');
  const chips = `<div class="drawn">${chipHTML(shown)}</div>`;
  if (!people.length) { L.innerHTML = `<div class="center"><div class="kicker">Alle haben ausgepackt</div><h1 class="title-xl gold">Bescherung</h1>${chips}</div>`; return; }
  const n = people.length, seg = 360 / n;
  const cols = [...S.participants, ...GIFT_GROUPS].reduce((m, p) => ((m[p.id] = p.color), m), {});
  const arcs = people.map((id, k) => {
    const a0 = (k * seg - 90) * Math.PI / 180, a1 = ((k + 1) * seg - 90) * Math.PI / 180, r = 278;
    const x0 = 320 + r * Math.cos(a0), y0 = 320 + r * Math.sin(a0), x1 = 320 + r * Math.cos(a1), y1 = 320 + r * Math.sin(a1);
    const mid = (k + 0.5) * seg; const large = seg > 180 ? 1 : 0; const fill = k % 2 ? 'url(#segR)' : 'url(#segG)';
    const path = n === 1 ? `<circle cx="320" cy="320" r="${r}" fill="${fill}"/>` : `<path d="M320,320 L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z" fill="${fill}"/><line x1="320" y1="320" x2="${x0}" y2="${y0}" stroke="url(#goldL)" stroke-width="5"/>`;
    return `${path}<g transform="rotate(${mid} 320 320)">${n > 6 ? `<text x="320" y="175" transform="rotate(-90 320 175)" text-anchor="middle" dominant-baseline="central" fill="#FFF3D6" font-family="Cinzel,serif" font-size="${nameOf(id).length > 10 ? 24 : 28}" font-weight="700" stroke="#1a0a05" stroke-opacity=".55" stroke-width="4" paint-order="stroke">${esc(nameOf(id))}</text>` : `<text x="320" y="118" text-anchor="middle" fill="#FFF3D6" font-family="Cinzel,serif" font-size="40" font-weight="700" stroke="#1a0a05" stroke-opacity=".55" stroke-width="4" paint-order="stroke">${esc(nameOf(id))}</text>`}<circle cx="320" cy="${n > 6 ? 268 : 150}" r="5" fill="${cols[id] || '#E8CB91'}"/></g>`;
  }).join('');
  const BULBS = 36;
  const bulbs = Array.from({ length: BULBS }, (_, i) => { const a = (i / BULBS) * Math.PI * 2; return `<circle class="bulb b${i % 2}" cx="${320 + 296 * Math.cos(a)}" cy="${320 + 296 * Math.sin(a)}" r="8" fill="url(#bulbG)"/>`; }).join('');
  const DEFS = `<defs>
    <radialGradient id="segG" cx="50%" cy="50%" r="50%"><stop offset=".25" stop-color="#1d4a37"/><stop offset=".8" stop-color="#0d2a1e"/><stop offset="1" stop-color="#06150f"/></radialGradient>
    <radialGradient id="segR" cx="50%" cy="50%" r="50%"><stop offset=".25" stop-color="#9a2a3a"/><stop offset=".8" stop-color="#5e1520"/><stop offset="1" stop-color="#2e0910"/></radialGradient>
    <linearGradient id="goldL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7A5A22"/><stop offset=".35" stop-color="#FFF0C8"/><stop offset=".55" stop-color="#D4AF70"/><stop offset="1" stop-color="#5E3E14"/></linearGradient>
    <linearGradient id="rimG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4D2"/><stop offset=".25" stop-color="#D9B266"/><stop offset=".5" stop-color="#8C6424"/><stop offset=".75" stop-color="#E7C680"/><stop offset="1" stop-color="#5A3B12"/></linearGradient>
    <radialGradient id="hubg" cx="40%" cy="35%"><stop offset="0" stop-color="#fffbe8"/><stop offset=".45" stop-color="#e2bd70"/><stop offset="1" stop-color="#6e4a1c"/></radialGradient>
    <radialGradient id="gloss" cx="35%" cy="25%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
    <radialGradient id="bulbG"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff3c0"/><stop offset=".7" stop-color="#ffd36b" stop-opacity=".7"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
    <filter id="emb"><feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity=".8"/></filter>
    <filter id="blur"><feGaussianBlur id="mb" stdDeviation="0"/></filter>
  </defs>`;
  const intro = !sp && !g.order.length;
  L.innerHTML = `<div class="gifts-wheel"><div class="gw-left">${intro ? `<div class="kicker fade-up">Der Höhepunkt des Abends</div><h1 class="title-xl gold reveal-letters">${letters('Bescherung', 0.4, 0.09)}</h1><div class="sub fade-up" style="animation-delay:1.5s">Das Glücksrad entscheidet, wer als Nächstes auspackt</div>` : `<div class="kicker" id="gwk">${sp ? 'Das Rad dreht sich …' : 'Wer ist als Nächstes dran?'}</div><h1 class="title-xl gold" id="gwn" style="min-height:14vh"></h1>${chips}`}</div>
    <div class="wheel-wrap ${sp ? 'spinning' : ''} ${c.canCtl ? 'clickable' : ''}" id="ww" title="${c.canCtl ? 'Klicken zum Drehen' : ''}"><div class="wheel-stand"></div><div class="wheel3d">
      <svg viewBox="0 0 640 640" class="wheel">${DEFS}
        <circle cx="320" cy="326" r="312" fill="#000" opacity=".55"/>
        <circle cx="320" cy="320" r="312" fill="url(#rimG)"/><circle cx="320" cy="320" r="300" fill="#2a1a08"/>
        <g id="wh">${arcs}<circle cx="320" cy="320" r="278" fill="none" stroke="url(#goldL)" stroke-width="6"/></g>
        <g class="bulbs">${bulbs}</g>
        <circle cx="320" cy="320" r="280" fill="url(#gloss)" pointer-events="none"/>
        <circle cx="320" cy="320" r="60" fill="url(#hubg)" stroke="#5a3b12" stroke-width="3"/><circle cx="320" cy="320" r="44" fill="none" stroke="#fff6d8" stroke-opacity=".5" stroke-width="2"/>
        <path d="M320 292l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#7a1a26"/>
      </svg>
      <svg class="wpointer" viewBox="0 0 80 110"><defs><linearGradient id="pg" x1="0" x2="1"><stop offset="0" stop-color="#6e4a1c"/><stop offset=".4" stop-color="#fff0c8"/><stop offset=".6" stop-color="#d4af70"/><stop offset="1" stop-color="#5a3b12"/></linearGradient></defs><path d="M40 106 L8 30 A34 34 0 1 1 72 30 Z" fill="url(#pg)" stroke="#3a250a" stroke-width="2"/><circle cx="40" cy="34" r="13" fill="#9a2a3a" stroke="#fff0c8" stroke-width="2"/></svg>
    </div></div></div>`;
  const wwEl = c.L.querySelector('#ww');
  if (c.canCtl && wwEl) { wwEl.onclick = () => { const s2 = c.S.gifts.spin; if (s2 && c.now() - s2.at < s2.dur + 600) return; if (!giftPool(c.S).some((id) => !c.S.gifts.order.includes(id))) return; c.send('gifts:spin'); };
    if (!sp && people.length) c.L.querySelector('.gw-left')?.insertAdjacentHTML('beforeend', '<div class="kicker fade-up" style="margin-top:3vh;opacity:.8">🖱 Klicke auf das Rad zum Drehen</div>'); }
  if (!sp) return;
  const k = people.indexOf(sp.pid); const final = sp.turns * 360 + (360 - (k + 0.5) * seg) + (Math.sin(sp.at) * 0.3) * seg;
  const wh = L.querySelector('#wh'); let lastSeg = -1, announced = false;
  const ease = (x) => 1 - Math.pow(1 - x, 4);
  const frame = () => {
    const el = c.L.querySelector('#wh'); if (el !== wh) return;
    const x = Math.min(1, (now() - sp.at) / sp.dur); const ang = final * ease(Math.max(0, x));
    wh.setAttribute('transform', `rotate(${ang} 320 320)`);
    const speed = Math.abs(ang - (frame.last ?? ang)); frame.last = ang;
    const mb = c.L.querySelector('#mb'); if (mb) { const sd = Math.min(6, speed * 0.35); mb.setAttribute('stdDeviation', sd.toFixed(2)); if (sd > 0.4) wh.setAttribute('filter', 'url(#blur)'); else wh.removeAttribute('filter'); }
    const ww = c.L.querySelector('#ww'); if (ww) ww.style.setProperty('--zoom', (1 + Math.max(0, x - 0.7) * 0.25 * 0.35).toFixed(3));
    const s2 = Math.floor((ang + seg / 2) / seg); if (s2 !== lastSeg && x < 1) { lastSeg = s2; chime('wheeltick'); const pt = c.L.querySelector('.wpointer'); if (pt) { pt.classList.remove('flick'); void pt.offsetWidth; pt.classList.add('flick'); } }
    if (x >= 1 && !announced) {
      announced = true; const name = nameOf(sp.pid); wh.removeAttribute('filter');
      const wwx = c.L.querySelector('#ww'); if (wwx) { wwx.classList.remove('spinning'); wwx.classList.add('won'); } c.burst('fireworks');
      c.L.querySelector('#gwk').textContent = `Geschenk ${g.order.length} von ${giftPool(S).length}`;
      c.L.querySelector('#gwn').innerHTML = letters(name, 0, 0.08); { const dr = c.L.querySelector('.drawn'); if (dr) dr.innerHTML = chipHTML(g.order); } c.burst('confetti'); chime('victory'); if (now() - sp.at - sp.dur < 3000) c.play3d?.('gift', 'fxgift:' + sp.at, { cut: 4.4 });
      if (now() - sp.at - sp.dur < 12000) showGiftCard(c, sp.pid);
      if (now() - sp.at - sp.dur < 4000) { const grp = GIFT_GROUPS.find((x) => x.id === sp.pid); c.voice(grp ? 'giftgroup' : 'gift', 'gift:' + sp.at, grp ? `Ein Geschenk für ${grp.full}! Packt es gemeinsam aus. Frohe Weihnachten!` : `${name}! Du bist an der Reihe. Frohe Weihnachten, ${name}!`, { name }); }
      return;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame); void tick; void say; void drawn;
}

// Grosse Namenskarte beim Gewinner des Glücksrads (Bilder in img/gifts/<name>.jpg)
const CARD = { mama: 'mama', papa: 'papa', joel: 'joel', levin: 'levin', timon: 'timon', micha: 'micha' };
const GROUP_MEMBERS = { 'g:kids': ['joel', 'levin', 'timon', 'micha'], 'g:parents': ['mama', 'papa'], 'g:family': ['mama', 'papa', 'joel', 'levin', 'timon', 'micha'] };
function showGiftCard(c, pid) {
  document.getElementById('giftCard')?.remove();
  const p = c.S.participants.find((x) => x.id === pid); const key = p && CARD[p.name.toLowerCase()];
  const imgs = key ? [key] : GROUP_MEMBERS[pid] || []; if (!imgs.length) return;
  const el = document.createElement('div'); el.id = 'giftCard'; el.className = 'gift-card' + (imgs.length > 1 ? ' multi n' + imgs.length : '');
  el.innerHTML = imgs.map((k, i) => `<img src="img/gifts/${k}.jpg" alt="" style="animation-delay:${0.15 + i * 0.18}s">`).join('');
  el.onclick = () => el.remove(); document.body.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 900); }, 9000);
}
