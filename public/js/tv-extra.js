// TV: Missionen-Auflösung mit Umschlägen und Bescherung mit 3D-Glücksrad
import { esc, letters } from './ui.js';
import { chime } from './audio.js';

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
  const people = sp ? sp.left : S.participants.map((p) => p.id).filter((id) => !g.order.includes(id));
  const chips = `<div class="drawn">${g.order.map((id, k) => `<span class="chip ${k === g.order.length - 1 && sp ? 'now' : ''}">${k + 1}. ${esc(nameOf(id))}</span>`).join('')}</div>`;
  if (!people.length) { L.innerHTML = `<div class="center"><div class="kicker">Alle haben ausgepackt</div><h1 class="title-xl gold">Bescherung</h1>${chips}</div>`; return; }
  const n = people.length, seg = 360 / n;
  const cols = S.participants.reduce((m, p) => ((m[p.id] = p.color), m), {});
  const arcs = people.map((id, k) => {
    const a0 = (k * seg - 90) * Math.PI / 180, a1 = ((k + 1) * seg - 90) * Math.PI / 180, r = 300;
    const x0 = 320 + r * Math.cos(a0), y0 = 320 + r * Math.sin(a0), x1 = 320 + r * Math.cos(a1), y1 = 320 + r * Math.sin(a1);
    const mid = (k + 0.5) * seg; const large = seg > 180 ? 1 : 0;
    const path = n === 1 ? `<circle cx="320" cy="320" r="300" fill="${k % 2 ? '#711F2B' : '#10291F'}"/>` : `<path d="M320,320 L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z" fill="${k % 2 ? '#711F2B' : '#10291F'}" stroke="#D4AF70" stroke-width="3"/>`;
    return `${path}<g transform="rotate(${mid} 320 320)"><text x="320" y="110" text-anchor="middle" fill="${cols[id] || '#F5E9D4'}" font-family="Cinzel,serif" font-size="${n > 6 ? 30 : 38}" font-weight="700">${esc(nameOf(id))}</text></g>`;
  }).join('');
  const intro = !sp && !g.order.length;
  L.innerHTML = `<div class="gifts-wheel"><div class="gw-left">${intro ? `<div class="kicker fade-up">Der Höhepunkt des Abends</div><h1 class="title-xl gold reveal-letters">${letters('Bescherung', 0.4, 0.09)}</h1><div class="sub fade-up" style="animation-delay:1.5s">Das Glücksrad entscheidet, wer als Nächstes auspackt</div>` : `<div class="kicker" id="gwk">${sp ? 'Das Rad dreht sich …' : 'Wer ist als Nächstes dran?'}</div><h1 class="title-xl gold" id="gwn" style="min-height:14vh"></h1>${chips}`}</div>
    <div class="wheel-wrap"><div class="pointer">▼</div><svg viewBox="0 0 640 640" class="wheel"><g id="wh">${arcs}<circle cx="320" cy="320" r="300" fill="none" stroke="#D4AF70" stroke-width="10"/>${people.map((_, k) => `<circle cx="${320 + 300 * Math.cos((k * seg - 90) * Math.PI / 180)}" cy="${320 + 300 * Math.sin((k * seg - 90) * Math.PI / 180)}" r="9" fill="#E8CB91"/>`).join('')}</g><circle cx="320" cy="320" r="52" fill="url(#hubg)" stroke="#7a5a20" stroke-width="4"/><defs><radialGradient id="hubg"><stop offset="0" stop-color="#fff2c4"/><stop offset="1" stop-color="#b8893c"/></radialGradient></defs><text x="320" y="334" text-anchor="middle" font-size="40">🎁</text></svg></div></div>`;
  if (!sp) return;
  const k = people.indexOf(sp.pid); const final = sp.turns * 360 + (360 - (k + 0.5) * seg) + (Math.sin(sp.at) * 0.3) * seg;
  const wh = L.querySelector('#wh'); let lastSeg = -1, announced = false;
  const ease = (x) => 1 - Math.pow(1 - x, 4);
  const frame = () => {
    const el = c.L.querySelector('#wh'); if (el !== wh) return;
    const x = Math.min(1, (now() - sp.at) / sp.dur); const ang = final * ease(Math.max(0, x));
    wh.setAttribute('transform', `rotate(${ang} 320 320)`);
    const s2 = Math.floor((ang + seg / 2) / seg); if (s2 !== lastSeg && x < 1) { lastSeg = s2; chime('wheeltick'); }
    if (x >= 1 && !announced) {
      announced = true; const name = nameOf(sp.pid);
      c.L.querySelector('#gwk').textContent = `Geschenk ${g.order.length} von ${S.participants.length}`;
      c.L.querySelector('#gwn').innerHTML = letters(name, 0, 0.08); c.burst('confetti'); chime('victory');
      if (now() - sp.at - sp.dur < 4000) c.voice('gift', 'gift:' + sp.at, `${name}! Du bist an der Reihe. Frohe Weihnachten, ${name}!`, { name });
      return;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame); void tick; void say; void drawn;
}
