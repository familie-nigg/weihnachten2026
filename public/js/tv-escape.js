// TV: Escape-Room «Der verschlossene Weihnachtskoffer» – klickbare Berghütte mit Inventar und Nahansichten
import { esc, fmt } from './ui.js';
import { ITEMS, CANDLES, SYMBOLS, SCENE, RIDDLES, HOOK, current } from './escape.js';
import { chime } from './audio.js';

const SYM_ICON = { Stern: '★', Engel: '👼', Tanne: '🎄', Kerze: '🕯️', Glocke: '🔔', Schlitten: '🛷' };
const ITEM_ICON = { key: '🗝️', matches: '🔥', lens: '🔍', crank: '⚙️', ball: '🔴', map1: '📜', map2: '📜', map: '🗺️', star: '⭐', letter: '✉️' };

export const escapeKey = (S) => { const { log, ...e } = S.escape; return JSON.stringify(e); };

// Hütte als SVG (1600×900); Hotspots haben data-t
function hutSVG(e) {
  const f = e.flags; const planks = Array.from({ length: 14 }, (_, i) => `<rect x="0" y="${i * 52}" width="1600" height="50" fill="url(#wood)" opacity="${0.85 + (i % 3) * 0.05}"/>`).join('');
  const balls = [[120, 330], [240, 300], [150, 450], [260, 470], [110, 590], [230, 610]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="url(#gold)" stroke="#7a5a20"/>`).join('');
  const bells = [0, 1, 2, 3, 4].map((i) => { const y = 640 - i * 110, x = 185 + (i % 2 ? 55 : -55); return `<path d="M${x - 14},${y + 14} q0,-30 14,-30 q14,0 14,30 z" fill="#c9a35a" stroke="#6b4e1a"/>`; }).join('');
  const doors = Array.from({ length: 24 }, (_, i) => { const c = i % 4, r = Math.floor(i / 4); const x = 672 + c * 37, y = 150 + r * 34; const star = SCENE.starDoors.includes(i + 1); return `<rect x="${x}" y="${y}" width="32" height="29" rx="3" fill="#7d2030" stroke="#d4af70" stroke-width="1"/><text x="${x + 16}" y="${y + 20}" font-size="13" fill="#f5e9d4" text-anchor="middle">${star ? '★' : i + 1}</text>`; }).join('');
  const candles = CANDLES.map((cd, i) => { const x = 760 + i * 52, h = cd.h * 0.9; const lit = e.lit.includes(i); return `<rect x="${x}" y="${528 - h}" width="22" height="${h}" rx="3" fill="#f2e6cc" stroke="#b89a64"/>${lit ? `<ellipse class="flame" cx="${x + 11}" cy="${518 - h}" rx="7" ry="15" fill="url(#flame)"/>` : `<line x1="${x + 11}" y1="${528 - h}" x2="${x + 11}" y2="${520 - h}" stroke="#333" stroke-width="2"/>`}`; }).join('');
  const bricks = Array.from({ length: 24 }, (_, i) => { const c = i % 6, r = Math.floor(i / 6); return `<rect x="${1262 + c * 46 + (r % 2 ? 10 : 0)}" y="${280 + r * 46}" width="42" height="40" rx="3" fill="#8b3a2a" stroke="#4a1c12"/>`; }).join('');
  return `<svg class="hut" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>
    <linearGradient id="wood" x1="0" x2="1"><stop offset="0" stop-color="#3b2416"/><stop offset=".5" stop-color="#4a2e1b"/><stop offset="1" stop-color="#33200f"/></linearGradient>
    <radialGradient id="gold"><stop offset="0" stop-color="#fff2c4"/><stop offset=".5" stop-color="#d4af70"/><stop offset="1" stop-color="#7a5a20"/></radialGradient>
    <radialGradient id="flame"><stop offset="0" stop-color="#fff8d0"/><stop offset=".5" stop-color="#ffb640"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow" cx=".5" cy=".7"><stop offset="0" stop-color="#ffb35c" stop-opacity=".55"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
    <linearGradient id="snowsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1c33"/><stop offset="1" stop-color="#284a6b"/></linearGradient></defs>
    ${planks}<rect y="730" width="1600" height="170" fill="#24150b"/><rect y="730" width="1600" height="6" fill="#120a05"/>
    <ellipse cx="800" cy="800" rx="420" ry="60" fill="#6b1f2b" opacity=".75"/>
    <g data-t="window" class="hs"><rect x="390" y="110" width="230" height="250" fill="url(#snowsky)" stroke="#2a180c" stroke-width="14"/><line x1="505" y1="110" x2="505" y2="360" stroke="#2a180c" stroke-width="10"/><line x1="390" y1="235" x2="620" y2="235" stroke="#2a180c" stroke-width="10"/><g class="snowfall">${Array.from({ length: 22 }, (_, i) => `<circle cx="${400 + (i * 47) % 210}" cy="${120 + (i * 83) % 230}" r="${2 + (i % 3)}" fill="#fff" opacity=".8"/>`).join('')}</g><path d="M395,355 q60,-25 110,0 q60,-25 110,0 v5 h-220z" fill="#e8f1f8"/></g>
    <g data-t="calendar" class="hs"><rect x="660" y="120" width="170" height="250" rx="6" fill="#0f3a2a" stroke="#d4af70" stroke-width="3"/><text x="745" y="142" fill="#e8cb91" font-size="15" text-anchor="middle" font-family="Cinzel,serif">ADVENT</text>${doors}</g>
    <g data-t="clock" class="hs"><path d="M870,150 L935,90 L1000,150 V320 H870 Z" fill="#5a3a1f" stroke="#2a180c" stroke-width="4"/><circle cx="935" cy="205" r="48" fill="#f5e9d4" stroke="#d4af70" stroke-width="4"/>
      <line x1="935" y1="205" x2="${935 + 26 * Math.sin((e.clock.h % 12 + e.clock.m / 60) * Math.PI / 6)}" y2="${205 - 26 * Math.cos((e.clock.h % 12 + e.clock.m / 60) * Math.PI / 6)}" stroke="#222" stroke-width="5" stroke-linecap="round"/>
      <line x1="935" y1="205" x2="${935 + 38 * Math.sin(e.clock.m * Math.PI / 30)}" y2="${205 - 38 * Math.cos(e.clock.m * Math.PI / 30)}" stroke="#222" stroke-width="3" stroke-linecap="round"/>
      <line x1="935" y1="320" x2="935" y2="420" stroke="#c9a35a" stroke-width="3"/><circle cx="935" cy="425" r="12" fill="#c9a35a"/>${f.clock ? '<rect x="905" y="300" width="60" height="20" fill="#120a05"/>' : ''}</g>
    <rect x="1030" y="330" width="180" height="14" fill="#2a180c"/>
    <g data-t="musicbox" class="hs"><rect x="1060" y="268" width="110" height="62" rx="6" fill="#7a2b1c" stroke="#d4af70" stroke-width="3"/><rect x="1072" y="280" width="86" height="12" fill="#d4af70" opacity=".6"/>${f.crank ? '<path d="M1170,300 h18 v-16" stroke="#d4af70" stroke-width="5" fill="none"/>' : ''}<rect x="1080" y="333" width="40" height="22" fill="#f5e9d4" transform="rotate(-4 1100 344)"/></g>
    <g data-t="fire" class="hs"><rect x="1240" y="260" width="320" height="470" fill="#5b2619"/>${bricks}<rect x="1240" y="470" width="320" height="30" fill="#3a1a10"/><rect x="1290" y="500" width="220" height="230" rx="10" fill="#120804"/>
      <circle cx="${1262 + HOOK.col * 46 + 21}" cy="${280 + 3 * 46 + 20}" r="6" fill="#222"/><path d="M${1262 + HOOK.col * 46 + 21},${280 + 3 * 46 + 20} v14 q0,10 10,4" stroke="#333" stroke-width="4" fill="none"/>
      <ellipse cx="1400" cy="700" rx="150" ry="110" fill="url(#glow)"/><g class="fire"><path d="M1340,720 q20,-90 40,-60 q10,-70 30,-100 q15,60 35,40 q15,40 15,120z" fill="#ff8a1e"/><path d="M1365,720 q15,-60 30,-40 q10,-40 20,-60 q12,50 20,30 q5,40 5,70z" fill="#ffd24a"/></g>
      ${f.map ? `<rect x="${1262 + 4 * 46}" y="${280 + 1 * 46}" width="42" height="40" fill="#120804"/>` : ''}</g>
    <g data-t="tree" class="hs"><path d="M185,110 L330,700 H40 Z" fill="#0f3d24"/><path d="M185,110 L290,450 H80 Z" fill="#14502f"/><path d="M185,110 L250,280 H120 Z" fill="#1a6038"/>${balls}${bells}<rect x="165" y="700" width="40" height="40" fill="#4a2e1b"/>
      ${f.music ? '' : '<circle cx="185" cy="100" r="10" fill="none" stroke="#d4af70" stroke-dasharray="4 4"/>'}${f.music && !e.inv.includes('star') ? '' : ''}</g>
    <g data-t="table" class="hs"><rect x="700" y="528" width="480" height="24" rx="4" fill="#6b4226"/><rect x="720" y="552" width="20" height="190" fill="#4a2e1b"/><rect x="1140" y="552" width="20" height="190" fill="#4a2e1b"/>
      <rect x="860" y="556" width="160" height="40" rx="4" fill="#5a3820" stroke="#2a180c" stroke-width="2"/><circle cx="940" cy="576" r="5" fill="#d4af70"/>${candles}
      <g data-t="book" class="hs"><rect x="1000" y="506" width="110" height="22" rx="3" fill="#711f2b"/><rect x="1004" y="502" width="102" height="8" fill="#f5e9d4"/></g></g>
    <g data-t="chest" class="hs"><rect x="380" y="640" width="200" height="110" rx="8" fill="#5a3820" stroke="#2a180c" stroke-width="4"/><rect x="380" y="640" width="200" height="34" rx="8" fill="#6b4226"/><rect x="465" y="672" width="30" height="30" rx="3" fill="#c9a35a"/>${f.chest ? '<text x="480" y="630" fill="#e8cb91" font-size="22" text-anchor="middle">offen</text>' : ''}</g>
    <g data-t="suitcase" class="hs"><rect x="1010" y="670" width="200" height="110" rx="12" fill="url(#gold)" stroke="#7a5a20" stroke-width="4"/><path d="M1080,670 v-20 h60 v20" stroke="#7a5a20" stroke-width="8" fill="none"/>
      <circle cx="1050" cy="725" r="11" fill="${f.starLock ? '#3a2a10' : '#7a5a20'}"/><rect x="1085" y="712" width="50" height="26" rx="3" fill="${f.symbolLock ? '#3a2a10' : '#7a5a20'}"/><rect x="1150" y="712" width="40" height="26" rx="3" fill="${f.numLock ? '#3a2a10' : '#7a5a20'}"/></g>
  </svg>`;
}

// 3D-Hütte (Blender-Video im Hintergrund): unsichtbare Klickflächen + alles, was sich im Spiel verändert
function hut3D(e) {
  const f = e.flags; const hs = (t, x, y, w, h, extra = '') => `<g data-t="${t}" class="hs h3"><rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/>${extra}</g>`;
  const ang = (a, l) => `x2="${935 + l * Math.sin(a)}" y2="${205 - l * Math.cos(a)}"`; const hA = (e.clock.h % 12 + e.clock.m / 60) * Math.PI / 6, mA = e.clock.m * Math.PI / 30;
  const flames = CANDLES.map((cd, i) => { if (!e.lit.includes(i)) return ''; const x = 771 + i * 52, y = 520 - cd.h * 0.9; return `<circle cx="${x}" cy="${y - 10}" r="70" fill="url(#cg)"/><path class="flame" d="M${x},${y - 32} q11,18 8,27 q-3,8 -8,8 q-5,0 -8,-8 q-3,-9 8,-27z" fill="url(#cf)"/>`; }).join('');
  const ok = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#4dff9a" opacity=".5" style="filter:blur(3px)"/>`;
  return `<svg class="hut hut3" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="cg"><stop offset="0" stop-color="#ffb450" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a20" stop-opacity="0"/></radialGradient><linearGradient id="cf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a1e"/><stop offset=".55" stop-color="#ffd66b"/><stop offset="1" stop-color="#fff6d8"/></linearGradient></defs>
    ${hs('window', 383, 103, 244, 275)}${hs('calendar', 655, 115, 180, 260)}
    ${hs('clock', 860, 92, 150, 350, `<g stroke="#14100c" stroke-linecap="round" style="filter:drop-shadow(1px 2px 1px rgba(0,0,0,.45))"><line x1="935" y1="205" ${ang(hA, 25)} stroke-width="6"/><line x1="935" y1="205" ${ang(mA, 38)} stroke-width="3.5"/></g><circle cx="935" cy="205" r="4.5" fill="#d4af70"/>${f.clock ? '<rect x="905" y="292" width="60" height="22" rx="2" fill="#0a0502" stroke="#d4af70" stroke-width="1.5"/>' : ''}`)}
    ${hs('musicbox', 1035, 258, 175, 105, f.crank ? '<path d="M1170,300 h18 v-18" stroke="#e8c375" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="1188" cy="280" r="6" fill="#e8c375"/>' : '')}
    ${hs('fire', 1225, 240, 350, 500, f.map ? `<rect x="${1262 + 4 * 46}" y="${280 + 46}" width="52" height="41" fill="#070302" stroke="#2a120a" stroke-width="3"/>` : '')}
    ${hs('tree', 25, 105, 315, 650, f.music ? '' : '<circle cx="183" cy="104" r="11" fill="none" stroke="#ffe0a0" stroke-width="2" stroke-dasharray="4 4"/>')}
    ${hs('table', 695, 430, 490, 315, flames + (f.drawer ? '<rect x="868" y="560" width="144" height="12" fill="#070302"/>' : ''))}${hs('book', 988, 490, 125, 40)}
    ${hs('chest', 378, 622, 220, 135, f.chest ? '<text x="488" y="612" fill="#ffe0a0" font-size="22" text-anchor="middle" font-family="Cinzel,serif">offen</text>' : '')}
    ${hs('suitcase', 1000, 648, 212, 137, (f.starLock ? ok(1037, 717, 36, 36) : '') + (f.symbolLock ? ok(1082, 721, 56, 30) : '') + (f.numLock ? ok(1146, 721, 36, 30) : ''))}
  </svg>`;
}

// Nahansichten
function panelHTML(id, e, ui) {
  const f = e.flags;
  if (id === 'book') return `<h2>Hüttenbuch</h2><div class="paper">23. Dezember.<br><br>Um <u>Viertel vor elf</u> abends habe ich die Hütte verlassen. Die Uhr soll dort stehen bleiben, wo ich ging.<br><br>Den Kerzen-Code legt ihr wie im Advent: <u>die älteste Kerze zuerst</u>.<br><br>– Grossvater</div>`;
  if (id === 'clock') { const c = ui.clock; return `<h2>Die Kuckucksuhr</h2><svg viewBox="0 0 200 200" class="bigclock"><circle cx="100" cy="100" r="92" fill="#f5e9d4" stroke="#d4af70" stroke-width="6"/>${Array.from({ length: 12 }, (_, i) => `<text x="${100 + 72 * Math.sin((i + 1) * Math.PI / 6)}" y="${107 - 72 * Math.cos((i + 1) * Math.PI / 6)}" text-anchor="middle" font-size="18" font-family="Cinzel,serif">${i + 1}</text>`).join('')}<line x1="100" y1="100" x2="${100 + 45 * Math.sin((c.h % 12 + c.m / 60) * Math.PI / 6)}" y2="${100 - 45 * Math.cos((c.h % 12 + c.m / 60) * Math.PI / 6)}" stroke="#222" stroke-width="7" stroke-linecap="round"/><line x1="100" y1="100" x2="${100 + 70 * Math.sin(c.m * Math.PI / 30)}" y2="${100 - 70 * Math.cos(c.m * Math.PI / 30)}" stroke="#222" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="100" r="6"/></svg>
      <div class="ctrls"><button data-c="h-">Stunde −</button><button data-c="h+">Stunde +</button><button data-c="m-">Minute −5</button><button data-c="m+">Minute +5</button><button class="primary" data-c="setclock">Zeiger einrasten</button></div>`; }
  if (id === 'table') return `<h2>Der Tisch</h2><div class="candles">${CANDLES.map((cd, i) => `<div class="cdl hs" data-t="candle" data-v="${i}"><div class="fl ${e.lit.includes(i) ? 'on' : ''}"></div><div class="wax" style="height:${cd.h * 2.4}px"></div>${e.digits ? `<b class="dg">${cd.d}</b>` : ''}</div>`).join('')}</div>
      <p class="tip">Gegenstand unten auswählen, dann eine Kerze anklicken.</p><div class="ctrls"><button data-t="drawer">Schublade ${f.drawer ? '(offen)' : ''}</button><button data-t="book">Hüttenbuch lesen</button></div>`;
  if (id === 'chest') return `<h2>Die Holztruhe</h2>${f.chest ? '<p>Die Truhe ist offen.</p>' : `<div class="wheels">${ui.chest.map((d, i) => `<div class="wh"><button data-w="chest:${i}:1">▲</button><b>${d}</b><button data-w="chest:${i}:-1">▼</button></div>`).join('')}</div><div class="ctrls"><button class="primary" data-c="chest">Öffnen</button></div>`}`;
  if (id === 'musicbox') return `<h2>Die Spieldose</h2><div class="staff">${[0, 1, 2, 3, 4].map((l) => `<i style="bottom:${l * 22 + 10}px"></i>`).join('')}${[3, 1, 2, 4, 0].map((l, i) => `<b style="left:${40 + i * 70}px;bottom:${l * 22 + 1}px"></b>`).join('')}</div><p class="tip">Ein Notenfetzen klebt unter der Dose.</p>
      <div class="ctrls">${f.crank ? '<button class="primary" data-t="musicbox">Kurbeln ♪</button>' : '<button data-t="musicbox">Kurbel ansetzen</button>'}<button data-t="note">Notenfetzen lesen</button></div>`;
  if (id === 'tree') return `<h2>Der Christbaum</h2><div class="bells">${[4, 3, 2, 1, 0].map((b) => `<button class="bell hs" data-t="bell" data-v="${b}">🔔<small>${b + 1}</small></button>`).join('')}</div><p class="tip">Fünf Glocken, von unten (tief) nach oben (hoch). ${f.music ? 'Der Stern ist heruntergefallen.' : 'Die Spitze ist leer.'}</p>`;
  if (id === 'ball') return `<h2>Die rote Kugel</h2><div class="ballwrap"><div class="ball3d" style="transform:rotate(${ui.ball * 90}deg)"><span class="n">N</span><span class="s">S</span><span class="w">W</span><span class="o">O</span></div></div><div class="ctrls"><button data-c="ball-">⟲ drehen</button><button data-c="ball+">drehen ⟳</button></div>`;
  if (id === 'fire') return `<h2>Der Kamin</h2><div class="bricks">${[3, 2, 1, 0].map((r) => [0, 1, 2, 3, 4, 5].map((c) => `<button class="brick hs ${c === HOOK.col && r === HOOK.row ? 'hook' : ''} ${f.map && c === 4 && r === 2 ? 'gone' : ''}" data-t="brick" data-v="${c},${r}"></button>`).join('')).join('')}</div><div class="fireopen">🔥 Feueröffnung 🔥</div>`;
  if (id === 'suitcase') return `<h2>Der goldene Koffer</h2><div class="locks3">
      <div class="lk ${f.starLock ? 'ok' : ''}"><div class="starslot hs" data-t="suitcase">${f.starLock ? '⭐' : '☆'}</div><small>Sternschloss</small></div>
      <div class="lk ${f.symbolLock ? 'ok' : ''}"><div class="wheels">${ui.sym.map((d, i) => `<div class="wh"><button data-w="sym:${i}:1">▲</button><b>${SYM_ICON[SYMBOLS[d]]}</b><button data-w="sym:${i}:-1">▼</button></div>`).join('')}</div><button data-c="sym">Symbole prüfen</button></div>
      <div class="lk ${f.numLock ? 'ok' : ''}"><div class="wheels">${ui.num.map((d, i) => `<div class="wh"><button data-w="num:${i}:1">▲</button><b>${d}</b><button data-w="num:${i}:-1">▼</button></div>`).join('')}</div><button data-c="num">Zahl prüfen</button></div></div>`;
  if (id === 'calendar') return `<h2>Adventskalender</h2><div class="cal">${Array.from({ length: 24 }, (_, i) => `<div class="${SCENE.starDoors.includes(i + 1) ? 'st' : ''}">${SCENE.starDoors.includes(i + 1) ? '★' : i + 1}</div>`).join('')}</div>`;
  if (id === 'map') return `<h2>Hüttenplan</h2><div class="paper">Vom Kaminhaken <b>drei Ziegel nach rechts</b>, dann <b>zwei nach oben</b>.<br><br>⬛⬛⬛⬛⬛⬛<br>⬛⬛⬛⬛✖️⬛<br>⬛⬛⬛⬛⬛⬛<br>⬛🪝⬛⬛⬛⬛</div>`;
  if (id === 'letter') return `<h2>Brief der Grosseltern</h2><div class="paper">${esc(ITEMS.letter.text).replace(/\n/g, '<br><br>')}</div>`;
  return '';
}
const PANELS = ['book', 'clock', 'table', 'chest', 'musicbox', 'tree', 'fire', 'suitcase', 'calendar'];

export function renderEscape(c) {
  const { L, tick, now, stage } = c; const S = c.S; const e = S.escape; stage.set('escape');
  const real = () => document.body.classList.contains('hut3d') && document.body.classList.contains('bgon'); const is3 = real();
  if (!e.started) {
    L.innerHTML = `<div class="center"><div class="kicker fade-up">Escape-Room</div><h1 class="title-xl gold reveal-letters" style="margin:2vh 0 3vh;font-size:8vh;max-width:86vw;text-align:center">Der verschlossene<br>Weihnachtskoffer</h1><div class="glass riddle fade-up" style="animation-delay:1.2s"><p>Grossvaters Berghütte, Heiligabend. Er hat für euch einen goldenen Koffer hinterlassen – mit drei Schlössern. Alles, was ihr braucht, ist in dieser Hütte versteckt. Untersucht alles, kombiniert, denkt nach.<br><br><b>Ziel: In etwa 30 Minuten den Koffer öffnen.</b></p></div><button class="btn primary esc-go fade-up" id="escGo" style="animation-delay:1.6s">▶ Los geht’s <small id="escCd"></small></button></div>`;
    // startet von selbst, damit niemand auf dem Text hängen bleibt
    const t0 = now(); const go = () => c.send('tv:esc', { do: 'start' }); L.querySelector('#escGo').onclick = go;
    tick(() => { const left = 25 - Math.floor((now() - t0) / 1000); const el = L.querySelector('#escCd'); if (el) el.textContent = left > 0 ? left : ''; if (left <= 0 && S.evening.phase === 'running' && c.S.escape && !c.S.escape.started) go(); }, 1000); return;
  }
  if (e.solvedAt) {
    c.voice('esc_solved', 'esc:' + e.solvedAt, 'Ihr habt es geschafft! Weihnachten ist gerettet!');
    if (c.now() - e.solvedAt < 5000) c.play3d?.('koffer', 'fxkoffer:' + e.solvedAt);
    L.innerHTML = `<div class="center"><div class="suitcase-open fade-in"><div class="lid"></div><div class="glowbox">✨</div></div><div class="kicker fade-up">Geschafft in ${fmt((e.solvedAt - e.startedAt) / 1000)} Minuten · ${e.hintsUsed} Hinweise</div><h1 class="title-xl gold reveal-letters" style="margin:2vh 0">Der Koffer ist offen!</h1><div class="sub fade-up" style="animation-delay:2s;max-width:70vw">Im Koffer liegt ein Zettel: «Das grösste Geschenk ist, dass wir zusammen sind. Frohe Weihnachten!»</div></div>`;
    c.fireworks(); return;
  }
  const ui = c.ui.esc ||= { panel: null, sel: null, combine: false, clock: { ...e.clock }, chest: [0, 0, 0, 0], sym: [...e.symbols], num: [0, 0, 0], ball: e.ballTurn, lastMsg: e.msgSeq, info: '', auto: e.auto?.n || 0 };
  if ((e.auto?.n || 0) < ui.auto) ui.auto = e.auto?.n || 0;
  if ((e.auto?.n || 0) > ui.auto) { ui.auto = e.auto.n; ui.panel = e.auto.p; ui.sel = null; ui.combine = false; ui.info = ''; ui.clock = { ...e.clock }; ui.sym = [...e.symbols]; if (e.flags.numLock) ui.num = [6, 4, 5]; ui.ball = e.ballTurn; }
  L.innerHTML = `<div class="esc-room">${is3 ? hut3D(e) : hutSVG(e)}<div class="esc-top"><span class="chip" id="et"></span><span class="chip">Rätsel ${Math.min(current(e) + 1, 8)} / 8 · ${RIDDLES[Math.min(current(e), 7)].title}</span><span class="chip">${Object.keys(e.flags).filter((k) => RIDDLES.some((r) => r.id === k)).length} gelöst</span></div>
    <div class="esc-msg glass" id="emsg">${esc(e.msg || 'Klickt auf Gegenstände in der Hütte, um sie zu untersuchen.')}</div>
    ${e.hint.level > 0 ? `<div class="esc-hint glass">💡 Hinweis ${e.hint.level}/3 – ${esc(RIDDLES[e.hint.riddle]?.title || '')}: ${esc(RIDDLES[e.hint.riddle]?.hints[e.hint.level - 1] || '')}</div>` : ''}
    <div class="esc-nav"><button class="btn" data-n="hint">💡 Tipp</button><button class="btn primary" data-n="auto">Weiter ▶</button></div>
    <div class="esc-inv glass">${e.inv.length ? e.inv.map((id) => `<button class="it ${ui.sel === id ? 'sel' : ''}" data-i="${id}"><span>${ITEM_ICON[id] || '•'}</span>${esc(ITEMS[id].name)}</button>`).join('') : '<span class="muted">Inventar leer</span>'}
      ${ui.sel ? `<span class="sep"></span><button data-a="look">Untersuchen</button><button data-a="combine" class="${ui.combine ? 'sel' : ''}">Kombinieren mit …</button><button data-a="drop">Ablegen</button>` : ''}</div>
    ${ui.info ? `<div class="esc-info glass">${esc(ui.info)}</div>` : ''}
    ${ui.panel ? `<div class="esc-panel"><div class="glass inner">${panelHTML(ui.panel, e, ui)}<button class="close" data-a="close">✕</button>${ui.sel ? `<div class="using">Ausgewählt: ${esc(ITEMS[ui.sel].name)}</div>` : ''}</div></div>` : ''}</div>`;
  tick(() => { if (real() !== is3) return c.rerender(); const el = L.querySelector('#et'); if (el) el.textContent = '⏱ ' + fmt((now() - e.startedAt) / 1000); }, 1000);
  if (e.msgSeq !== ui.lastMsg) { ui.lastMsg = e.msgSeq; ui.info = ''; }

  const act = (p) => c.send('escape:act', p);
  const target = (t, v) => {
    if (PANELS.includes(t) && ui.panel !== t) { ui.panel = t; ui.info = ''; act({ op: 'look', target: t }); return c.rerender(); }
    if (ui.sel && !['window', 'calendar', 'tree', 'fire', 'clock'].includes(t)) { const it = ui.sel; ui.sel = null; ui.combine = false; return act({ op: 'use', target: t, item: it, value: v }); }
    if (t === 'bell') { chime('bell' + v); return act({ op: 'use', target: 'bell', value: Number(v) }); }
    if (t === 'book') { ui.panel = 'book'; c.rerender(); }
    return act({ op: 'look', target: t, value: v });
  };
  L.querySelector('.esc-room').onclick = (ev) => {
    const nb = ev.target.closest('[data-n]'); if (nb) { ev.stopPropagation(); return c.send('tv:esc', { do: nb.dataset.n }); }
    const b = ev.target.closest('[data-i],[data-a],[data-c],[data-w],[data-t]'); if (!b) return; ev.stopPropagation();
    if (b.dataset.i) { const id = b.dataset.i; if (ui.combine && ui.sel && ui.sel !== id) { act({ op: 'combine', item: ui.sel, value: id }); ui.sel = null; ui.combine = false; } else ui.sel = ui.sel === id ? null : id; ui.info = ''; return c.rerender(); }
    if (b.dataset.a) { const a = b.dataset.a;
      if (a === 'close') ui.panel = null;
      if (a === 'drop') { ui.sel = null; ui.combine = false; }
      if (a === 'combine') ui.combine = !ui.combine;
      if (a === 'look') { if (ui.sel === 'ball') ui.panel = 'ball'; else if (ui.sel === 'map' || ui.sel === 'letter') ui.panel = ui.sel; else ui.info = ITEMS[ui.sel].name + ': ' + ITEMS[ui.sel].text; }
      return c.rerender(); }
    if (b.dataset.w) { const [k, i, d] = b.dataset.w.split(':'); const n = k === 'sym' ? SYMBOLS.length : 10; ui[k][i] = (ui[k][i] + Number(d) + n) % n; chime('tick'); return c.rerender(); }
    if (b.dataset.c) { const k = b.dataset.c;
      if (k === 'h-' || k === 'h+') { ui.clock.h = ((ui.clock.h - 1 + (k === 'h+' ? 1 : -1) + 12) % 12) + 1; chime('tick'); return c.rerender(); }
      if (k === 'm-' || k === 'm+') { ui.clock.m = (ui.clock.m + (k === 'm+' ? 5 : -5) + 60) % 60; chime('tick'); return c.rerender(); }
      if (k === 'setclock') return act({ op: 'set', target: 'clock', value: ui.clock });
      if (k === 'chest') return act({ op: 'set', target: 'chest', value: ui.chest.join('') });
      if (k === 'sym') return act({ op: 'set', target: 'suitcase', value: { symbols: ui.sym } });
      if (k === 'num') return act({ op: 'set', target: 'suitcase', value: { code: ui.num.join('') } });
      if (k === 'ball-' || k === 'ball+') { ui.ball = (ui.ball + (k === 'ball+' ? 1 : -1) + 4) % 4; act({ op: 'set', target: 'ball', value: ui.ball }); if (ui.ball === 0) ui.panel = null; return c.rerender(); }
    }
    if (b.dataset.t) return target(b.dataset.t, b.dataset.v);
  };
}
