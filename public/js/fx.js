// Szenen-Engine: mehrschichtige, prozedurale Canvas-Welten mit Parallax, Licht, Partikeln und Bloom.
// Grafikmodi: performance | high | ultra. Automatische Leistungsanpassung + reduzierte Bewegung.

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (t) => (t = clamp(t), t * t * (3 - 2 * t));
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- vorgerenderte Leuchtsprites ----------
const spriteCache = new Map();
function glowSprite(color, size = 64, core = 0.15) {
  const k = color + size + core;
  if (spriteCache.has(k)) return spriteCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const r = size / 2;
  const gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(core, color); gr.addColorStop(0.45, color.replace(/[\d.]+\)$/, '0.25)')); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  spriteCache.set(k, c); return c;
}
const GOLD = 'rgba(232,203,145,1)', WARM = 'rgba(255,190,110,1)', FIRE = 'rgba(255,120,40,1)', ICE = 'rgba(190,215,255,1)', RED = 'rgba(220,70,80,1)', GREEN = 'rgba(120,220,150,1)';

// ---------- Basisebenen ----------
function sky(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
function makeStars(n, seed = 7) { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r(), y: r() * 0.75, s: r() ** 3 * 2.2 + 0.4, p: r() * TAU, f: 0.5 + r() * 2 })); }
function stars(ctx, w, h, t, list, cam, alpha = 1) {
  const sp = glowSprite('rgba(220,230,255,1)', 32, 0.2);
  for (const s of list) {
    const a = alpha * (0.55 + 0.45 * Math.sin(t * s.f + s.p));
    const x = (s.x * w * 1.1 - cam.x * 0.05 * w) % (w * 1.1), y = s.y * h - cam.y * 0.03 * h;
    ctx.globalAlpha = a; const z = s.s * 3.2 * (h / 1080 + 0.3);
    ctx.drawImage(sp, x - z, y - z, z * 2, z * 2);
  }
  ctx.globalAlpha = 1;
}
function moon(ctx, x, y, r, alpha = 1) {
  ctx.globalAlpha = alpha;
  const sp = glowSprite('rgba(200,220,255,1)', 256, 0.08);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sp, x - r * 6, y - r * 6, r * 12, r * 12); ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#FFFDF4'); g.addColorStop(1, '#D9DCCD'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
}
function makeRidge(seed, n = 240, rough = 1) {
  const r = rng(seed); const waves = Array.from({ length: 7 }, (_, i) => ({ f: (i + 1) * (0.6 + r()) * 1.3, a: 1 / (i + 1) ** (1.1 / rough), p: r() * TAU }));
  const pts = []; for (let i = 0; i <= n; i++) { const x = i / n; let y = 0; for (const wv of waves) y += Math.sin(x * wv.f * TAU + wv.p) * wv.a; pts.push(y); }
  const mn = Math.min(...pts), mx = Math.max(...pts); return pts.map((y) => (y - mn) / (mx - mn));
}
function mountains(ctx, w, h, cam, ridge, o) {
  const { base, amp, par, top, bottom, snow = 0.6, haze = 0 } = o;
  const off = cam.x * par * w; const n = ridge.length - 1;
  ctx.beginPath(); ctx.moveTo(-50, h);
  for (let i = 0; i <= n; i++) { const x = (i / n) * (w + 200) - 100 - off; ctx.lineTo(x, h * base - ridge[i] * h * amp + cam.y * par * h); }
  ctx.lineTo(w + 50, h); ctx.closePath();
  const yTop = h * (base - amp), g = ctx.createLinearGradient(0, yTop, 0, h * base + h * 0.1);
  g.addColorStop(0, top); g.addColorStop(snow, bottom); g.addColorStop(1, bottom); ctx.fillStyle = g; ctx.fill();
  if (haze) { const hg = ctx.createLinearGradient(0, h * base - h * amp * 0.3, 0, h * base + h * 0.05); hg.addColorStop(0, 'rgba(150,170,200,0)'); hg.addColorStop(1, `rgba(150,170,200,${haze})`); ctx.fillStyle = hg; ctx.fill(); }
}
function fir(ctx, x, y, hgt, color, snowCol) {
  const w = hgt * 0.42; const tiers = 5;
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < tiers; i++) {
    const ty = y - hgt * (i / tiers) * 0.92, tw = w * (1 - i / tiers * 0.78), th = hgt * 0.34;
    ctx.moveTo(x, ty - th); ctx.lineTo(x + tw * 0.5, ty); ctx.lineTo(x + tw * 0.18, ty - th * 0.08); ctx.lineTo(x - tw * 0.18, ty - th * 0.08); ctx.lineTo(x - tw * 0.5, ty); ctx.closePath();
  }
  ctx.fill(); ctx.fillRect(x - hgt * 0.025, y - 2, hgt * 0.05, hgt * 0.08);
  if (snowCol) { ctx.fillStyle = snowCol; for (let i = 0; i < tiers; i++) { const ty = y - hgt * (i / tiers) * 0.92, tw = w * (1 - i / tiers * 0.78), th = hgt * 0.34; ctx.beginPath(); ctx.moveTo(x, ty - th); ctx.lineTo(x + tw * 0.2, ty - th * 0.62); ctx.lineTo(x - tw * 0.22, ty - th * 0.6); ctx.closePath(); ctx.fill(); } }
}
function makeForest(seed, n, minH, maxH) { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r(), h: lerp(minH, maxH, r() ** 1.5), j: r() })).sort((a, b) => a.h - b.h); }
function forest(ctx, w, h, cam, list, o) {
  const off = cam.x * o.par * w;
  for (const f of list) { const x = ((f.x * (w + 300) - off) % (w + 300) + w + 300) % (w + 300) - 150; fir(ctx, x, h * o.base + f.j * h * 0.03 + cam.y * o.par * h, f.h * h * (o.scale || 1), o.color, o.snow); }
}
function makeVillage(seed, n) { const r = rng(seed); return Array.from({ length: n }, (_, i) => ({ x: i / n + r() * 0.02, w: 0.02 + r() * 0.025, h: 0.025 + r() * 0.03, roof: r(), win: Array.from({ length: 1 + Math.floor(r() * 3) }, () => ({ x: r(), y: r(), f: r() * TAU })) })); }
function village(ctx, w, h, t, cam, list, o) {
  const off = cam.x * o.par * w, by = h * o.base + cam.y * o.par * h; const sp = glowSprite(WARM, 64, 0.1);
  for (const v of list) {
    const x = v.x * w * o.span + w * o.x - off, ww = v.w * w, hh = v.h * h;
    ctx.fillStyle = o.color; ctx.fillRect(x, by - hh, ww, hh);
    ctx.beginPath(); ctx.moveTo(x - ww * 0.1, by - hh); ctx.lineTo(x + ww / 2, by - hh - ww * (0.4 + v.roof * 0.3)); ctx.lineTo(x + ww * 1.1, by - hh); ctx.fill();
    ctx.fillStyle = 'rgba(230,235,245,0.5)'; ctx.beginPath(); ctx.moveTo(x - ww * 0.1, by - hh); ctx.lineTo(x + ww / 2, by - hh - ww * (0.4 + v.roof * 0.3)); ctx.lineTo(x + ww / 2, by - hh - ww * (0.4 + v.roof * 0.3) + 3); ctx.lineTo(x - ww * 0.05, by - hh + 2); ctx.fill();
    for (const wi of v.win) {
      const a = 0.75 + 0.25 * Math.sin(t * 1.3 + wi.f); const wx = x + ww * (0.15 + wi.x * 0.6), wy = by - hh * (0.25 + wi.y * 0.5), s = Math.max(2, ww * 0.16);
      ctx.fillStyle = `rgba(255,200,120,${a})`; ctx.fillRect(wx, wy, s, s * 1.2);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * a; ctx.drawImage(sp, wx - s * 3, wy - s * 3, s * 7, s * 7); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
}
// Mehrschichtiger Schnee
class Snow {
  constructor(n, seed = 3) { const r = rng(seed); this.p = Array.from({ length: n }, () => ({ x: r(), y: r(), z: r() ** 1.6, ph: r() * TAU })); }
  draw(ctx, w, h, t, dt, cam, o = {}) {
    const wind = (o.wind ?? 0.02) + Math.sin(t * 0.13) * 0.015; const sp = glowSprite('rgba(255,255,255,1)', 32, 0.35); const fall = o.speed ?? 1;
    for (const f of this.p) {
      const sz = lerp(1.2, 9, f.z) * (h / 1080);
      f.y += dt * fall * lerp(0.018, 0.12, f.z); f.x += dt * (wind * lerp(0.3, 1.4, f.z) + Math.sin(t * 0.8 + f.ph) * 0.004 * f.z);
      if (f.y > 1.05) { f.y = -0.05; f.x = Math.random(); } if (f.x > 1.05) f.x -= 1.1; if (f.x < -0.05) f.x += 1.1;
      const x = f.x * w - cam.x * w * f.z * 0.12, y = f.y * h;
      ctx.globalAlpha = (o.alpha ?? 1) * lerp(0.35, 0.95, f.z) * (f.z > 0.85 ? 0.6 : 1);
      ctx.drawImage(sp, x - sz, y - sz, sz * 2, sz * 2);
    }
    ctx.globalAlpha = 1;
  }
}
class Dust { // aufsteigende goldene Lichtpartikel
  constructor(n, seed = 11) { const r = rng(seed); this.p = Array.from({ length: n }, () => ({ x: r(), y: r(), z: r(), ph: r() * TAU, s: 0.4 + r() })); }
  draw(ctx, w, h, t, dt, cam, o = {}) {
    const sp = glowSprite(o.color || GOLD, 64, 0.12); ctx.globalCompositeOperation = 'lighter';
    for (const d of this.p) {
      d.y -= dt * 0.012 * d.s * (o.speed ?? 1); if (d.y < -0.05) { d.y = 1.05; d.x = Math.random(); }
      const x = (d.x + Math.sin(t * 0.3 + d.ph) * 0.02) * w - cam.x * w * d.z * 0.2, y = d.y * h; const s = lerp(3, 14, d.z) * (h / 1080) * (o.size ?? 1);
      ctx.globalAlpha = (o.alpha ?? 0.8) * (0.4 + 0.6 * Math.sin(t * 1.7 + d.ph) ** 2) * lerp(0.5, 1, d.z);
      ctx.drawImage(sp, x - s, y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
class Bokeh {
  constructor(n, seed = 21, colors = [GOLD, WARM, 'rgba(240,160,120,1)']) { const r = rng(seed); this.p = Array.from({ length: n }, () => ({ x: r(), y: r(), r: 0.02 + r() * 0.06, c: colors[Math.floor(r() * colors.length)], ph: r() * TAU, sp: 0.2 + r() * 0.5 })); }
  draw(ctx, w, h, t, cam, alpha = 0.35) {
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.p) {
      const x = (b.x + Math.sin(t * 0.05 * b.sp + b.ph) * 0.03) * w - cam.x * w * 0.1, y = (b.y + Math.cos(t * 0.04 * b.sp + b.ph) * 0.03) * h; const r = b.r * h;
      ctx.globalAlpha = alpha * (0.5 + 0.5 * Math.sin(t * 0.5 * b.sp + b.ph));
      ctx.fillStyle = b.c.replace(/[\d.]+\)$/, '0.35)'); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = b.c.replace(/[\d.]+\)$/, '0.25)'); ctx.lineWidth = r * 0.06; ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
function rays(ctx, x, y, len, t, o = {}) { // volumetrische Lichtstrahlen
  const n = o.n || 14; ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + t * (o.spin ?? 0.03) + Math.sin(i * 7.1) * 0.2; const wdt = (o.width ?? 0.06) * (0.6 + 0.4 * Math.sin(i * 3.3 + t * 0.4));
    const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    g.addColorStop(0, o.color || 'rgba(255,225,160,0.32)'); g.addColorStop(1, 'rgba(255,225,160,0)');
    ctx.fillStyle = g; ctx.globalAlpha = (o.alpha ?? 1) * (0.4 + 0.6 * Math.abs(Math.sin(i * 1.7 + t * 0.25)));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, len, a - wdt, a + wdt); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function shaft(ctx, x, y, angle, len, width, color, alpha) { // gerichteter Lichtkegel (Bühnen-/Fensterlicht)
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, color); g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-width * 0.06, 0); ctx.lineTo(width * 0.06, 0); ctx.lineTo(width / 2, len); ctx.lineTo(-width / 2, len); ctx.closePath(); ctx.fill(); ctx.restore();
}
function fog(ctx, w, h, t, y0, alpha = 0.25, col = '200,215,235') {
  for (let i = 0; i < 3; i++) {
    const y = h * (y0 + i * 0.05) + Math.sin(t * 0.1 + i) * h * 0.01; const g = ctx.createLinearGradient(0, y - h * 0.12, 0, y + h * 0.12);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${alpha * (0.6 + 0.4 * Math.sin(t * 0.07 + i * 2))})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, y - h * 0.12, w, h * 0.24);
  }
}
function vignette(ctx, w, h, k = 0.75) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
function starShape(ctx, x, y, r, rot = 0, pts = 5, inner = 0.45) {
  ctx.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = rot + (i * Math.PI) / pts - Math.PI / 2, rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath();
}
function goldStar(ctx, x, y, r, t, glow = 1) {
  ctx.globalCompositeOperation = 'lighter'; const sp = glowSprite('rgba(255,215,140,1)', 256, 0.06);
  ctx.globalAlpha = 0.9 * glow; ctx.drawImage(sp, x - r * 7, y - r * 7, r * 14, r * 14);
  rays(ctx, x, y, r * 9, t, { n: 10, width: 0.025, alpha: 0.7 * glow, spin: 0.05 });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#FFF6D8'); g.addColorStop(0.5, '#E8CB91'); g.addColorStop(1, '#B8893F');
  ctx.fillStyle = g; starShape(ctx, x, y, r, Math.sin(t * 0.5) * 0.05); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; starShape(ctx, x, y, r * 0.35, 0); ctx.fill();
}

// ---------- Weihnachtsbaum ----------
function makeTreeLights(seed, n) { const r = rng(seed); const cols = ['rgba(255,214,140,1)', 'rgba(255,240,200,1)', 'rgba(255,170,90,1)', 'rgba(255,120,110,1)']; return Array.from({ length: n }, () => { const v = r(); const u = (r() - 0.5) * (0.15 + v * 0.85); return { u, v, c: cols[Math.floor(r() * cols.length)], ph: r() * TAU, on: r() }; }).sort((a, b) => a.v - b.v); }
function xmasTree(ctx, x, y, H, t, lights, o = {}) {
  const W = H * 0.62; const reveal = o.lights ?? 1;
  // Schatten / Bodenlicht
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * reveal; const sp = glowSprite(WARM, 256, 0.05);
  ctx.drawImage(sp, x - W * 1.2, y - H * 0.9, W * 2.4, H * 1.4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - H * 0.03, y - H * 0.05, H * 0.06, H * 0.08);
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, ty = y - H * 0.04 - H * k * 0.82, tw = W * (1 - k * 0.86), th = H * 0.26;
    const g = ctx.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0); g.addColorStop(0, '#06140D'); g.addColorStop(0.45, '#14402B'); g.addColorStop(0.6, '#1B5236'); g.addColorStop(1, '#071A12');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, ty - th);
    const seg = 9; for (let s = 0; s <= seg; s++) { const px = x + tw / 2 - (tw * s) / seg, py = ty + Math.sin(s * 2.1 + i) * th * 0.05 + (s % 2 ? -th * 0.06 : 0); ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // Girlande
  ctx.strokeStyle = 'rgba(212,175,112,0.55)'; ctx.lineWidth = Math.max(1.5, H * 0.004);
  for (let i = 1; i < 6; i++) { const v = i / 6.3, tw = W * (1 - v * 0.95) * 0.5; const yy = y - H * 0.05 - H * v * 0.84; ctx.beginPath(); ctx.moveTo(x - tw, yy + H * 0.02); ctx.quadraticCurveTo(x, yy + H * 0.07, x + tw * 0.95, yy - H * 0.01); ctx.stroke(); }
  // Lichter
  ctx.globalCompositeOperation = 'lighter';
  for (const L of lights) {
    if (L.on > reveal) continue; const yy = y - H * 0.06 - L.v * H * 0.84, xx = x + L.u * W * (1 - L.v * 0.9);
    const a = 0.55 + 0.45 * Math.sin(t * 2.2 + L.ph); const s = H * 0.022 * (0.7 + a * 0.5);
    ctx.globalAlpha = a; ctx.drawImage(glowSprite(L.c, 64, 0.18), xx - s, yy - s, s * 2, s * 2);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // Kugeln
  const r = rng(99);
  for (let i = 0; i < 26; i++) { const v = 0.08 + r() * 0.8, u = (r() - 0.5) * (1 - v * 0.9) * 0.85; const bx = x + u * W, by = y - H * 0.07 - v * H * 0.82, br = H * 0.016;
    const col = i % 3 === 0 ? ['#F3D9A4', '#B8893F'] : i % 3 === 1 ? ['#C4485A', '#5A0F1C'] : ['#F5E9D4', '#9A8E7A'];
    const g = ctx.createRadialGradient(bx - br * 0.4, by - br * 0.4, br * 0.1, bx, by, br); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill(); }
  if (o.star !== false) goldStar(ctx, x, y - H * 0.93, H * 0.055, t, o.starGlow ?? 1);
}

// ---------- Kamin, Kerzen, Fenster ----------
class Fire {
  constructor(n) { this.p = []; this.n = n; }
  draw(ctx, x, y, wdt, t, dt, scale = 1) {
    for (let i = 0; i < this.n * dt * 1.6; i++) this.p.push({ x: x + (Math.random() - 0.5) * wdt * (0.8 + Math.random() * 0.2), y, vx: (Math.random() - 0.5) * 20, vy: -(60 + Math.random() * 120) * scale, life: 0, max: 0.6 + Math.random() * 0.9, s: (14 + Math.random() * 26) * scale });
    ctx.globalCompositeOperation = 'lighter';
    const spY = glowSprite('rgba(255,210,120,1)', 64, 0.25), spO = glowSprite(FIRE, 64, 0.15), spR = glowSprite('rgba(180,40,20,1)', 64, 0.1);
    this.p = this.p.filter((p) => (p.life += dt) < p.max);
    for (const p of this.p) {
      const k = p.life / p.max; p.x += (p.vx + Math.sin(t * 6 + p.y * 0.05) * 25) * dt; p.y += p.vy * dt; p.vx *= 0.98;
      const s = p.s * (1 - k * 0.7); ctx.globalAlpha = (1 - k) * 0.55;
      ctx.drawImage(k < 0.3 ? spY : k < 0.65 ? spO : spR, p.x - s, p.y - s, s * 2, s * 2);
    }
    if (Math.random() < dt * 6) this.p.push({ x: x + (Math.random() - 0.5) * wdt * 0.5, y: y - 30 * scale, vx: (Math.random() - 0.5) * 40, vy: -(150 + Math.random() * 120) * scale, life: 0, max: 1.6, s: 2.5 * scale });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
function candle(ctx, x, y, hgt, t, seed = 1) {
  const w = hgt * 0.28; const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, '#CFC1A5'); g.addColorStop(0.4, '#F7EEDB'); g.addColorStop(1, '#A89878');
  ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - hgt, w, hgt);
  ctx.fillStyle = 'rgba(255,240,210,0.8)'; ctx.beginPath(); ctx.ellipse(x, y - hgt, w / 2, w * 0.12, 0, 0, TAU); ctx.fill();
  const fl = 1 + Math.sin(t * 13 + seed) * 0.06 + Math.sin(t * 7.3 + seed * 2) * 0.08; const fh = hgt * 0.22 * fl, sway = Math.sin(t * 3 + seed) * w * 0.08;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.55 * fl; const sp = glowSprite(WARM, 128, 0.08); ctx.drawImage(sp, x - hgt * 0.9, y - hgt - hgt * 0.95, hgt * 1.8, hgt * 1.8); ctx.globalAlpha = 1;
  const fg = ctx.createRadialGradient(x + sway * 0.5, y - hgt - fh * 0.35, 0, x, y - hgt - fh * 0.4, fh * 0.7);
  fg.addColorStop(0, 'rgba(255,255,240,1)'); fg.addColorStop(0.35, 'rgba(255,210,120,0.95)'); fg.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(x - w * 0.16, y - hgt - 2); ctx.quadraticCurveTo(x - w * 0.22, y - hgt - fh * 0.5, x + sway, y - hgt - fh); ctx.quadraticCurveTo(x + w * 0.22, y - hgt - fh * 0.5, x + w * 0.16, y - hgt - 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
function fireplaceScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#120806'], [0.6, '#1C0E08'], [1, '#0A0504']]);
  // Wand mit warmem Licht
  const wallGlow = ctx.createRadialGradient(w * 0.42, h * 0.75, 0, w * 0.42, h * 0.75, h * 0.9); const flick = 0.85 + Math.sin(t * 9) * 0.05 + Math.sin(t * 5.3) * 0.05;
  wallGlow.addColorStop(0, `rgba(160,70,25,${0.55 * flick})`); wallGlow.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = wallGlow; ctx.fillRect(0, 0, w, h);
  // Fenster rechts mit Schneelandschaft
  const fx = w * 0.66 - cam.x * w * 0.03, fy = h * 0.14, fw = w * 0.26, fh = h * 0.5;
  ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
  sky(ctx, w, h, [[0, '#0B1A30'], [0.5, '#1A3050'], [1, '#2A4060']]);
  ctx.save(); ctx.translate(fx, fy); stars(ctx, fw, fh, t, S.starsSmall, cam, 0.8); moon(ctx, fw * 0.75, fh * 0.2, fh * 0.05, 0.9);
  mountains(ctx, fw, fh, cam, S.r1, { base: 0.72, amp: 0.3, par: 0.02, top: '#C9D6EA', bottom: '#33465F', snow: 0.5 });
  forest(ctx, fw, fh, cam, S.forestSmall, { base: 0.95, par: 0.04, color: '#0E1C24', snow: 'rgba(220,230,245,0.55)', scale: 0.8 });
  S.snowWin.draw(ctx, fw, fh, t, dt, cam, { speed: 0.7 }); ctx.restore(); ctx.restore();
  // Fensterrahmen
  ctx.strokeStyle = '#2B1A10'; ctx.lineWidth = h * 0.018; ctx.strokeRect(fx, fy, fw, fh); ctx.beginPath(); ctx.moveTo(fx + fw / 2, fy); ctx.lineTo(fx + fw / 2, fy + fh); ctx.moveTo(fx, fy + fh / 2); ctx.lineTo(fx + fw, fy + fh / 2); ctx.stroke();
  ctx.fillStyle = 'rgba(240,245,255,0.85)'; ctx.fillRect(fx - h * 0.01, fy + fh, fw + h * 0.02, h * 0.012);
  // Kamin
  const kx = w * 0.42 - cam.x * w * 0.05, ky = h * 0.92, kw = w * 0.36, kh = h * 0.56;
  const stone = ctx.createLinearGradient(0, ky - kh, 0, ky); stone.addColorStop(0, '#3A2C24'); stone.addColorStop(1, '#1E1611');
  ctx.fillStyle = stone; ctx.fillRect(kx - kw / 2, ky - kh, kw, kh);
  ctx.fillStyle = '#4A3A2E'; ctx.fillRect(kx - kw * 0.58, ky - kh - h * 0.035, kw * 1.16, h * 0.04);
  const r = rng(5); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < 6; xx++) { const bw = kw / 6, bh = kh / 7; ctx.strokeRect(kx - kw / 2 + xx * bw + (yy % 2) * bw * 0.5 * r(), ky - kh + yy * bh, bw, bh); }
  const ow = kw * 0.62, oh = kh * 0.58; ctx.fillStyle = '#070302'; ctx.beginPath(); ctx.moveTo(kx - ow / 2, ky); ctx.lineTo(kx - ow / 2, ky - oh * 0.7); ctx.quadraticCurveTo(kx, ky - oh * 1.15, kx + ow / 2, ky - oh * 0.7); ctx.lineTo(kx + ow / 2, ky); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(kx - ow / 2, ky - oh * 1.1, ow, oh * 1.1); ctx.clip();
  const ig = ctx.createRadialGradient(kx, ky, 0, kx, ky, oh); ig.addColorStop(0, `rgba(255,140,50,${0.6 * flick})`); ig.addColorStop(1, 'rgba(60,10,0,0)'); ctx.fillStyle = ig; ctx.fillRect(kx - ow / 2, ky - oh, ow, oh);
  ctx.fillStyle = '#2A170C'; for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(kx + (i - 1) * ow * 0.18, ky - oh * 0.08); ctx.rotate((i - 1) * 0.25); ctx.fillRect(-ow * 0.2, -oh * 0.04, ow * 0.4, oh * 0.08); ctx.restore(); }
  S.fire.draw(ctx, kx, ky - oh * 0.1, ow * 0.55, t, dt, h / 1080); ctx.restore();
  // Kaminsims-Deko: Kerzen + Tannenzweig
  ctx.fillStyle = '#0D2A1B'; for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.ellipse(kx - kw * 0.55 + i * kw * 0.065, ky - kh - h * 0.04, kw * 0.05, h * 0.012, Math.sin(i) * 0.6, 0, TAU); ctx.fill(); }
  const lr = makeTreeLights(4, 16); ctx.globalCompositeOperation = 'lighter'; lr.forEach((L, i) => { const a = 0.5 + 0.5 * Math.sin(t * 2 + L.ph); ctx.globalAlpha = a; const s = h * 0.012; ctx.drawImage(glowSprite(L.c, 64, 0.2), kx - kw * 0.55 + i * kw * 0.073 - s, ky - kh - h * 0.035 - s, s * 2, s * 2); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  [[-0.42, 0.11], [-0.33, 0.075], [0.36, 0.09]].forEach(([ox, hh], i) => candle(ctx, kx + kw * ox, ky - kh - h * 0.035, h * hh, t, i * 3));
  // Boden + Kerzen vorne
  const fl = ctx.createLinearGradient(0, ky, 0, h); fl.addColorStop(0, '#1A0F0A'); fl.addColorStop(1, '#080403'); ctx.fillStyle = fl; ctx.fillRect(0, ky, w, h - ky);
  candle(ctx, w * 0.1 - cam.x * w * 0.08, h * 1.0, h * 0.2, t, 9); candle(ctx, w * 0.16 - cam.x * w * 0.08, h * 1.0, h * 0.14, t, 4);
  S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.35, color: WARM, speed: 0.6 });
}

// ---------- Glocken, Krippe, Hirten, Kapelle ----------
function bell(ctx, x, y, s, ang, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.strokeStyle = '#8A1F2C'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.lineTo(0, -s * 0.55); ctx.stroke();
  const g = ctx.createLinearGradient(-s, 0, s, 0); g.addColorStop(0, '#6E4A1C'); g.addColorStop(0.3, '#F7E2AE'); g.addColorStop(0.5, '#D4AF70'); g.addColorStop(0.8, '#8E6527'); g.addColorStop(1, '#4A3010');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-s * 0.35, -s * 0.6); ctx.bezierCurveTo(-s * 0.4, -s * 0.9, s * 0.4, -s * 0.9, s * 0.35, -s * 0.6);
  ctx.bezierCurveTo(s * 0.55, -s * 0.2, s * 0.5, s * 0.5, s * 0.95, s * 0.75); ctx.quadraticCurveTo(0, s * 0.95, -s * 0.95, s * 0.75); ctx.bezierCurveTo(-s * 0.5, s * 0.5, -s * 0.55, -s * 0.2, -s * 0.35, -s * 0.6); ctx.fill();
  ctx.fillStyle = 'rgba(60,35,10,0.9)'; ctx.beginPath(); ctx.ellipse(0, s * 0.8, s * 0.9, s * 0.12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#C79A4E'; ctx.beginPath(); ctx.arc(Math.sin(t * 2.4) * s * 0.18, s * 0.86, s * 0.13, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.fillStyle = 'rgba(255,240,200,0.6)'; ctx.beginPath(); ctx.ellipse(-s * 0.28, -s * 0.05, s * 0.07, s * 0.45, 0.25, 0, TAU); ctx.fill();
  ctx.restore();
}
function bellsScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#050A14'], [0.55, '#0E1C30'], [1, '#2A2330']]);
  stars(ctx, w, h, t, S.stars, cam);
  rays(ctx, w * 0.5, h * 0.18, h * 1.3, t, { n: 16, width: 0.05, alpha: 0.55 });
  mountains(ctx, w, h, cam, S.r1, { base: 0.62, amp: 0.3, par: 0.02, top: '#DDE6F2', bottom: '#2F3D55', snow: 0.45, haze: 0.2 });
  mountains(ctx, w, h, cam, S.r2, { base: 0.76, amp: 0.2, par: 0.05, top: '#A9B7CC', bottom: '#18223A', snow: 0.4 });
  village(ctx, w, h, t, cam, S.village, { base: 0.82, par: 0.08, x: 0.08, span: 0.85, color: '#0E1424' });
  forest(ctx, w, h, cam, S.forest, { base: 0.98, par: 0.14, color: '#06100C', snow: 'rgba(220,230,245,0.6)' });
  fog(ctx, w, h, t, 0.8, 0.12);
  const sw = Math.sin(t * 1.3) * 0.32; bell(ctx, w * 0.42 - cam.x * w * 0.1, h * 0.36, h * 0.13, sw, t); bell(ctx, w * 0.58 - cam.x * w * 0.1, h * 0.36, h * 0.13, -sw * 0.9, t + 0.3);
  ctx.fillStyle = '#8A1F2C'; ctx.beginPath(); ctx.ellipse(w * 0.5 - cam.x * w * 0.1, h * 0.17, h * 0.05, h * 0.03, 0, 0, TAU); ctx.fill();
  S.snow.draw(ctx, w, h, t, dt, cam); S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.6 });
}
function figure(ctx, kind, x, y, s, t, rim) {
  // respektvolle, stilisierte Figuren: Gewand, Kopf mit Tuch, warmes Randlicht
  ctx.save(); ctx.translate(x, y); const br = Math.sin(t * 0.8 + x) * s * 0.006; const sway = Math.sin(t * 0.6 + x) * s * 0.008;
  const robe = (c1, c2) => { const g = ctx.createLinearGradient(-s * 0.3, 0, s * 0.3, 0); g.addColorStop(0, c2); g.addColorStop(0.55, c1); g.addColorStop(1, c2); return g; };
  if (kind === 'maria') { // kniend, blauer Mantel, Schleier
    ctx.fillStyle = robe('#2E4A7A', '#141F38'); ctx.beginPath(); ctx.moveTo(-s * 0.34, 0); ctx.quadraticCurveTo(-s * 0.3, -s * 0.28, -s * 0.16, -s * 0.46 - br); ctx.quadraticCurveTo(0, -s * 0.54 - br, s * 0.14, -s * 0.46 - br); ctx.quadraticCurveTo(s * 0.26, -s * 0.24, s * 0.3, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E2C6A4'; ctx.beginPath(); ctx.arc(s * 0.03 + sway, -s * 0.57 - br, s * 0.075, 0, TAU); ctx.fill();
    ctx.fillStyle = '#EDE6D8'; ctx.beginPath(); ctx.moveTo(-s * 0.1 + sway, -s * 0.44 - br); ctx.quadraticCurveTo(-s * 0.1 + sway, -s * 0.7 - br, s * 0.03 + sway, -s * 0.68 - br); ctx.quadraticCurveTo(s * 0.13 + sway, -s * 0.66 - br, s * 0.1 + sway, -s * 0.56 - br); ctx.quadraticCurveTo(s * 0.04 + sway, -s * 0.62 - br, -s * 0.02 + sway, -s * 0.55 - br); ctx.quadraticCurveTo(-s * 0.04, -s * 0.46, -s * 0.1 + sway, -s * 0.44 - br); ctx.fill();
    ctx.fillStyle = '#E2C6A4'; ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.3, s * 0.035, s * 0.05, 0.6, 0, TAU); ctx.fill();
  } else { // stehend mit Stab (Josef / Hirten)
    const brown = kind === 'josef' ? ['#6B4A2B', '#2E1E10'] : ['#5A5040', '#221C14'];
    ctx.fillStyle = robe(brown[0], brown[1]); ctx.beginPath(); ctx.moveTo(-s * 0.2, 0); ctx.lineTo(-s * 0.15, -s * 0.62 - br); ctx.quadraticCurveTo(-s * 0.13, -s * 0.76 - br, 0, -s * 0.78 - br); ctx.quadraticCurveTo(s * 0.13, -s * 0.76 - br, s * 0.15, -s * 0.62 - br); ctx.lineTo(s * 0.22, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = s * 0.01; ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.6); ctx.lineTo(-s * 0.05, 0); ctx.stroke();
    ctx.fillStyle = '#D9B994'; ctx.beginPath(); ctx.arc(sway, -s * 0.86 - br, s * 0.075, 0, TAU); ctx.fill();
    ctx.fillStyle = kind === 'josef' ? '#8A6A44' : '#7A6A50'; ctx.beginPath(); ctx.arc(sway, -s * 0.87 - br, s * 0.095, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(s * 0.1 + sway, -s * 0.74 - br); ctx.lineTo(s * 0.07 + sway, -s * 0.84 - br); ctx.arc(sway, -s * 0.86 - br, s * 0.07, 0, Math.PI, true); ctx.lineTo(-s * 0.1 + sway, -s * 0.74 - br); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4A3420'; ctx.lineWidth = s * 0.025; ctx.beginPath(); ctx.moveTo(s * 0.3, 0); ctx.lineTo(s * 0.27, -s * 1.02); ctx.quadraticCurveTo(s * 0.26, -s * 1.12, s * 0.35, -s * 1.1); ctx.stroke();
    ctx.fillStyle = '#D9B994'; ctx.beginPath(); ctx.ellipse(s * 0.25, -s * 0.5, s * 0.035, s * 0.045, 0, 0, TAU); ctx.fill();
  }
  // warmes Randlicht
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; const sp = glowSprite(rim.replace(/[\d.]+\)$/, '1)'), 128, 0.05); ctx.drawImage(sp, -s * 0.5, -s * 1.1, s, s * 1.2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
function nativityScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#04060E'], [0.6, '#0C1424'], [1, '#1A1410']]);
  stars(ctx, w, h, t, S.stars, cam); goldStar(ctx, w * 0.5 - cam.x * w * 0.02, h * 0.12, h * 0.035, t, 1);
  shaft(ctx, w * 0.5, h * 0.12, 0, h * 0.7, w * 0.3, 'rgba(255,225,160,0.22)', 0.8 + Math.sin(t * 0.5) * 0.1);
  mountains(ctx, w, h, cam, S.r2, { base: 0.86, amp: 0.12, par: 0.03, top: '#2B2A2E', bottom: '#120F0C', snow: 0.9 });
  const cx = w * 0.5 - cam.x * w * 0.06, by = h * 0.9, sw = w * 0.5, sh = h * 0.5;
  // Stall
  ctx.fillStyle = '#1C1209'; ctx.beginPath(); ctx.moveTo(cx - sw / 2, by); ctx.lineTo(cx - sw / 2, by - sh * 0.75); ctx.lineTo(cx, by - sh); ctx.lineTo(cx + sw / 2, by - sh * 0.75); ctx.lineTo(cx + sw / 2, by); ctx.fill();
  const ig = ctx.createRadialGradient(cx, by - sh * 0.2, 0, cx, by - sh * 0.3, sh); const fl = 0.9 + Math.sin(t * 8) * 0.04 + Math.sin(t * 3.1) * 0.05;
  ig.addColorStop(0, `rgba(255,190,110,${0.75 * fl})`); ig.addColorStop(0.6, 'rgba(120,60,20,0.35)'); ig.addColorStop(1, 'rgba(30,15,5,0)');
  ctx.fillStyle = ig; ctx.beginPath(); ctx.moveTo(cx - sw * 0.44, by); ctx.lineTo(cx - sw * 0.44, by - sh * 0.7); ctx.lineTo(cx, by - sh * 0.92); ctx.lineTo(cx + sw * 0.44, by - sh * 0.7); ctx.lineTo(cx + sw * 0.44, by); ctx.fill();
  ctx.strokeStyle = '#2E1E10'; ctx.lineWidth = h * 0.02; ctx.beginPath(); ctx.moveTo(cx - sw * 0.56, by - sh * 0.7); ctx.lineTo(cx, by - sh * 1.04); ctx.lineTo(cx + sw * 0.56, by - sh * 0.7); ctx.stroke();
  [-0.42, 0.42].forEach((k) => { ctx.fillStyle = '#2A1B0E'; ctx.fillRect(cx + sw * k - h * 0.012, by - sh * 0.74, h * 0.024, sh * 0.74); });
  // Heu
  ctx.fillStyle = '#6E5326'; ctx.beginPath(); ctx.ellipse(cx, by, sw * 0.42, h * 0.03, 0, Math.PI, TAU); ctx.fill();
  // Krippe mit Kind
  const mx = cx, my = by - h * 0.06; ctx.fillStyle = '#3B2614'; ctx.beginPath(); ctx.moveTo(mx - h * 0.1, my - h * 0.04); ctx.lineTo(mx + h * 0.1, my - h * 0.04); ctx.lineTo(mx + h * 0.075, my + h * 0.02); ctx.lineTo(mx - h * 0.075, my + h * 0.02); ctx.fill();
  ctx.strokeStyle = '#3B2614'; ctx.lineWidth = h * 0.01; ctx.beginPath(); ctx.moveTo(mx - h * 0.09, my); ctx.lineTo(mx - h * 0.06, my + h * 0.06); ctx.moveTo(mx + h * 0.09, my); ctx.lineTo(mx + h * 0.06, my + h * 0.06); ctx.stroke();
  ctx.fillStyle = '#C9A45A'; ctx.beginPath(); ctx.ellipse(mx, my - h * 0.045, h * 0.1, h * 0.018, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#F3E6CC'; ctx.beginPath(); ctx.ellipse(mx - h * 0.008, my - h * 0.06, h * 0.05, h * 0.02, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#E8C9A0'; ctx.beginPath(); ctx.arc(mx + h * 0.042, my - h * 0.066, h * 0.016, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7 + Math.sin(t) * 0.1; const sp = glowSprite('rgba(255,230,170,1)', 256, 0.05); ctx.drawImage(sp, mx - h * 0.25, my - h * 0.3, h * 0.5, h * 0.5); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  figure(ctx, 'maria', cx - sw * 0.17, by, h * 0.36, t, 'rgba(255,200,130,0.7)');
  figure(ctx, 'josef', cx + sw * 0.2, by, h * 0.34, t + 1, 'rgba(255,200,130,0.6)');
  candle(ctx, cx - sw * 0.36, by, h * 0.07, t, 2); candle(ctx, cx + sw * 0.36, by, h * 0.06, t, 5);
  S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.55, speed: 0.5 });
}
function makeSheep(n) { const r = rng(17); return Array.from({ length: n }, () => ({ x: r(), y: 0.78 + r() * 0.14, s: 0.7 + r() * 0.5, d: r() < 0.5 ? -1 : 1, ph: r() * TAU, sp: 0.002 + r() * 0.004 })); }
function shepherdsScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#04081A'], [0.5, '#101C38'], [1, '#22202A']]);
  stars(ctx, w, h, t, S.stars, cam);
  // Himmelslicht + Engel
  const ax = w * 0.62 - cam.x * w * 0.02, ay = h * 0.24 + Math.sin(t * 0.6) * h * 0.01;
  rays(ctx, ax, ay, h * 1.4, t, { n: 18, width: 0.05, alpha: 0.7, color: 'rgba(255,240,200,0.3)' });
  ctx.globalCompositeOperation = 'lighter'; const sp = glowSprite('rgba(255,245,220,1)', 256, 0.05); ctx.globalAlpha = 0.9; ctx.drawImage(sp, ax - h * 0.35, ay - h * 0.35, h * 0.7, h * 0.7);
  ctx.globalAlpha = 0.55; ctx.fillStyle = 'rgba(255,250,235,0.6)';
  [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(ax, ay - h * 0.02); ctx.quadraticCurveTo(ax + d * h * 0.16, ay - h * 0.16 - Math.sin(t * 1.5) * h * 0.02, ax + d * h * 0.2, ay - h * 0.02); ctx.quadraticCurveTo(ax + d * h * 0.1, ay + h * 0.02, ax, ay + h * 0.02); ctx.fill(); });
  ctx.beginPath(); ctx.moveTo(ax - h * 0.03, ay); ctx.quadraticCurveTo(ax, ay - h * 0.04, ax + h * 0.03, ay); ctx.lineTo(ax + h * 0.05, ay + h * 0.14); ctx.lineTo(ax - h * 0.05, ay + h * 0.14); ctx.fill();
  ctx.beginPath(); ctx.arc(ax, ay - h * 0.04, h * 0.022, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  goldStar(ctx, w * 0.18 - cam.x * w * 0.02, h * 0.16, h * 0.022, t, 0.9);
  // Wolken
  ctx.fillStyle = 'rgba(160,170,200,0.08)'; for (let i = 0; i < 6; i++) { const cxx = ((i * 0.23 + t * 0.004) % 1.3 - 0.15) * w; ctx.beginPath(); ctx.ellipse(cxx, h * (0.15 + (i % 3) * 0.08), w * 0.16, h * 0.03, 0, 0, TAU); ctx.fill(); }
  // Hügel bei Bethlehem
  mountains(ctx, w, h, cam, S.r2, { base: 0.7, amp: 0.12, par: 0.03, top: '#3A3A4A', bottom: '#1A1820', snow: 0.9 });
  village(ctx, w, h, t, cam, S.village2, { base: 0.66, par: 0.03, x: 0.12, span: 0.25, color: '#14121A' });
  mountains(ctx, w, h, cam, S.r3, { base: 0.86, amp: 0.14, par: 0.07, top: '#2B3326', bottom: '#11140E', snow: 0.95 });
  // Schafe
  for (const sh of S.sheep) {
    sh.x += sh.d * sh.sp * dt * (0.5 + 0.5 * Math.sin(t * 0.3 + sh.ph)); if (sh.x > 1.05) sh.d = -1; if (sh.x < -0.05) sh.d = 1;
    const x = sh.x * w - cam.x * w * 0.1, y = sh.y * h, s = h * 0.03 * sh.s; const bob = Math.abs(Math.sin(t * 2 + sh.ph)) * s * 0.05;
    ctx.fillStyle = '#D9D2C2'; ctx.beginPath(); ctx.ellipse(x, y - bob, s * 1.2, s * 0.75, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,210,0.25)'; ctx.beginPath(); ctx.ellipse(x + s * 0.3, y - s * 0.3 - bob, s * 0.6, s * 0.3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2A241E'; ctx.beginPath(); ctx.ellipse(x + sh.d * s * 1.2, y - s * 0.2 - bob + Math.sin(t + sh.ph) * s * 0.1, s * 0.35, s * 0.28, 0, 0, TAU); ctx.fill();
    ctx.fillRect(x - s * 0.6, y + s * 0.5, s * 0.15, s * 0.5); ctx.fillRect(x + s * 0.5, y + s * 0.5, s * 0.15, s * 0.5);
  }
  // Hirten
  [[0.12, 0.26], [0.2, 0.22], [0.86, 0.2]].forEach(([k, s], i) => figure(ctx, 'hirte', w * k - cam.x * w * 0.15, h * (0.86 + i * 0.01), h * s, t + i, 'rgba(255,240,200,0.45)'));
  fog(ctx, w, h, t, 0.86, 0.1);
  S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.5 });
}
function chapelScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#02050E'], [0.5, '#081A36'], [1, '#1A2E52']]);
  stars(ctx, w, h, t, S.stars, cam); moon(ctx, w * 0.8 - cam.x * w * 0.02, h * 0.16, h * 0.04);
  ctx.fillStyle = 'rgba(150,170,210,0.07)'; for (let i = 0; i < 5; i++) { const cxx = ((i * 0.27 + t * 0.003) % 1.3 - 0.15) * w; ctx.beginPath(); ctx.ellipse(cxx, h * (0.12 + (i % 2) * 0.1), w * 0.2, h * 0.025, 0, 0, TAU); ctx.fill(); }
  mountains(ctx, w, h, cam, S.r1, { base: 0.66, amp: 0.3, par: 0.02, top: '#DDE8F8', bottom: '#2B3E60', snow: 0.5, haze: 0.15 });
  mountains(ctx, w, h, cam, S.r3, { base: 0.86, amp: 0.16, par: 0.06, top: '#EAF0FA', bottom: '#8FA2C2', snow: 0.8 });
  // Kapelle
  const cx = w * 0.56 - cam.x * w * 0.06, by = h * 0.76, s = h * 0.24;
  ctx.fillStyle = '#E6E9F0'; ctx.fillRect(cx - s * 0.5, by - s * 0.55, s, s * 0.55);
  ctx.fillStyle = '#3A2C28'; ctx.beginPath(); ctx.moveTo(cx - s * 0.6, by - s * 0.5); ctx.lineTo(cx, by - s * 0.95); ctx.lineTo(cx + s * 0.6, by - s * 0.5); ctx.fill();
  ctx.fillStyle = 'rgba(245,248,255,0.95)'; ctx.beginPath(); ctx.moveTo(cx - s * 0.6, by - s * 0.5); ctx.lineTo(cx, by - s * 0.95); ctx.lineTo(cx, by - s * 0.88); ctx.lineTo(cx - s * 0.55, by - s * 0.48); ctx.fill();
  ctx.fillStyle = '#DDE1EA'; ctx.fillRect(cx + s * 0.32, by - s * 1.1, s * 0.22, s * 1.1);
  ctx.fillStyle = '#3A2C28'; ctx.beginPath(); ctx.moveTo(cx + s * 0.29, by - s * 1.1); ctx.lineTo(cx + s * 0.43, by - s * 1.45); ctx.lineTo(cx + s * 0.57, by - s * 1.1); ctx.fill();
  ctx.strokeStyle = '#D4AF70'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.moveTo(cx + s * 0.43, by - s * 1.45); ctx.lineTo(cx + s * 0.43, by - s * 1.6); ctx.moveTo(cx + s * 0.38, by - s * 1.54); ctx.lineTo(cx + s * 0.48, by - s * 1.54); ctx.stroke();
  const sp = glowSprite(WARM, 128, 0.08); const fl = 0.85 + Math.sin(t * 7) * 0.06 + Math.sin(t * 2.3) * 0.08;
  [[-0.28, -0.3], [0, -0.32], [0.43, -0.8]].forEach(([ox, oy]) => { const wx = cx + s * ox, wy = by + s * oy; ctx.fillStyle = `rgba(255,190,100,${fl})`; ctx.beginPath(); ctx.moveTo(wx - s * 0.05, wy + s * 0.12); ctx.lineTo(wx - s * 0.05, wy - s * 0.04); ctx.arc(wx, wy - s * 0.04, s * 0.05, Math.PI, 0); ctx.lineTo(wx + s * 0.05, wy + s * 0.12); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7 * fl; ctx.drawImage(sp, wx - s * 0.4, wy - s * 0.4, s * 0.8, s * 0.8); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; });
  // Lichtschein auf Schnee
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * fl; ctx.fillStyle = 'rgba(255,190,110,0.5)'; ctx.beginPath(); ctx.ellipse(cx, by + h * 0.02, s * 0.9, h * 0.03, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  forest(ctx, w, h, cam, S.forest, { base: 1.0, par: 0.14, color: '#071322', snow: 'rgba(225,235,250,0.7)' });
  fog(ctx, w, h, t, 0.82, 0.12);
  S.snow.draw(ctx, w, h, t, dt, cam, { speed: 0.6, wind: 0.01 });
}
function nightScene(ctx, w, h, t, dt, cam, S, o = {}) {
  sky(ctx, w, h, [[0, '#02040A'], [0.45, '#081525'], [0.8, '#10283A'], [1, '#1A2C3A']]);
  stars(ctx, w, h, t, S.stars, cam, o.starAlpha ?? 1);
  if (o.moon !== false) moon(ctx, w * 0.2 - cam.x * w * 0.02, h * 0.17, h * 0.035, 0.9);
  ctx.fillStyle = 'rgba(160,180,220,0.06)'; for (let i = 0; i < 5; i++) { const cxx = ((i * 0.3 + t * 0.004) % 1.4 - 0.2) * w; ctx.beginPath(); ctx.ellipse(cxx, h * (0.14 + (i % 3) * 0.06), w * 0.22, h * 0.022, 0, 0, TAU); ctx.fill(); }
  mountains(ctx, w, h, cam, S.r1, { base: 0.6, amp: 0.34, par: 0.02, top: '#E4ECF6', bottom: '#2A3B55', snow: 0.42, haze: 0.18 });
  mountains(ctx, w, h, cam, S.r2, { base: 0.74, amp: 0.22, par: 0.05, top: '#B8C6DA', bottom: '#14203A', snow: 0.4 });
  if (o.village !== false) village(ctx, w, h, t, cam, S.village, { base: 0.8, par: 0.08, x: 0.05, span: 0.5, color: '#0B1222' });
  if (o.bigStar) goldStar(ctx, w * 0.62 - cam.x * w * 0.02, h * 0.2, h * 0.03 * (0.6 + o.bigStar * 0.4), t, o.bigStar);
  forest(ctx, w, h, cam, S.forestFar, { base: 0.86, par: 0.1, color: '#081610', snow: 'rgba(210,225,240,0.45)', scale: 0.7 });
  fog(ctx, w, h, t, 0.8, 0.14);
  if (o.tree) xmasTree(ctx, w * (o.treeX ?? 0.72) - cam.x * w * 0.12, h * 0.97, h * (o.treeH ?? 0.72), t, S.treeLights, { lights: o.lights ?? 1, starGlow: o.starGlow ?? 1 });
  forest(ctx, w, h, cam, S.forest, { base: 1.02, par: 0.18, color: '#040B08', snow: 'rgba(225,235,250,0.65)', scale: 1.1 });
  S.snow.draw(ctx, w, h, t, dt, cam, { alpha: o.snowAlpha ?? 1 });
  S.dust.draw(ctx, w, h, t, dt, cam, { alpha: o.dust ?? 0.7 });
}
function stageScene(ctx, w, h, t, dt, cam, S, gold = false) {
  sky(ctx, w, h, [[0, '#06030A'], [0.6, '#12081A'], [1, '#05030A']]);
  const cols = gold ? ['rgba(255,220,150,0.5)', 'rgba(255,240,200,0.45)', 'rgba(232,203,145,0.5)'] : ['rgba(255,210,140,0.5)', 'rgba(200,60,80,0.45)', 'rgba(240,233,212,0.4)', 'rgba(90,160,140,0.35)'];
  for (let i = 0; i < 8; i++) { const x = w * (0.08 + i * 0.12), a = Math.sin(t * (0.6 + i * 0.07) + i * 1.7) * 0.5; shaft(ctx, x, -h * 0.02, a, h * 1.3, w * 0.22, cols[i % cols.length], 0.55); }
  const fl = ctx.createLinearGradient(0, h * 0.72, 0, h); fl.addColorStop(0, '#120A16'); fl.addColorStop(1, '#030204'); ctx.fillStyle = fl; ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const a = Math.sin(t * (0.6 + i * 0.07) + i * 1.7) * 0.5; const x = w * (0.08 + i * 0.12) - Math.sin(a) * h * 0.9; ctx.globalAlpha = 0.12; ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.ellipse(x, h * 0.86, w * 0.1, h * 0.03, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // Lauflichter am Bühnenrand
  ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const on = (Math.floor(t * 6) + i) % 4 === 0; const s = h * 0.012; ctx.globalAlpha = on ? 1 : 0.25; ctx.drawImage(glowSprite(GOLD, 64, 0.25), (i / 40) * w + w / 80 - s, h * 0.72 - s, s * 2, s * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  fog(ctx, w, h, t, 0.7, 0.08, '200,170,220');
  S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.5 });
}
function clockFace(ctx, x, y, r, t, mins = 59, A = 1) {
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * A; ctx.drawImage(glowSprite('rgba(200,170,110,1)', 256, 0.05), x - r * 2.5, y - r * 2.5, r * 5, r * 5); ctx.globalAlpha = A; ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, '#F5E9D4'); g.addColorStop(1, '#BFAF8F'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#D4AF70'; ctx.lineWidth = r * 0.07; ctx.stroke();
  ctx.fillStyle = '#2A1E12'; ctx.font = `600 ${r * 0.16}px Cinzel, Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = (i / 12) * TAU - Math.PI / 2; ctx.fillText(n, x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); });
  const tremble = Math.sin(t * 30) * 0.004;
  const hand = (a, l, wdt) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#1A120A'; ctx.beginPath(); ctx.moveTo(-wdt, r * 0.1); ctx.lineTo(0, -l); ctx.lineTo(wdt, r * 0.1); ctx.fill(); ctx.restore(); };
  hand((11 + mins / 60) / 12 * TAU + tremble, r * 0.5, r * 0.05); hand(mins / 60 * TAU + tremble, r * 0.75, r * 0.035);
  ctx.save(); ctx.translate(x, y); ctx.rotate((Math.floor(t) % 60) / 60 * TAU); ctx.strokeStyle = '#711F2B'; ctx.lineWidth = r * 0.012; ctx.beginPath(); ctx.moveTo(0, r * 0.15); ctx.lineTo(0, -r * 0.85); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#D4AF70'; ctx.beginPath(); ctx.arc(x, y, r * 0.05, 0, TAU); ctx.fill();
}
function escapeScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#010308'], [0.6, '#061224'], [1, '#02040A']]);
  stars(ctx, w, h, t, S.stars, cam, 0.5);
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(w * (0.2 + i * 0.3), h * 0.5); ctx.rotate(t * 0.05 * (i % 2 ? 1 : -1)); ctx.strokeStyle = 'rgba(212,175,112,0.07)'; ctx.lineWidth = h * 0.01; const R = h * (0.25 + i * 0.07); ctx.beginPath(); for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; const rr = k % 2 ? R : R * 1.08; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.stroke(); ctx.restore(); }
  clockFace(ctx, w * 0.5 - cam.x * w * 0.05, h * 0.5, h * 0.42, t, 59, 0.2); ctx.globalAlpha = 1;
  fog(ctx, w, h, t, 0.75, 0.15, '120,150,200'); S.snow.draw(ctx, w, h, t, dt, cam, { alpha: 0.5, speed: 0.4 }); S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.4 });
}
function giftBox(ctx, x, y, s, c1, c2, rib, t) {
  const g = ctx.createLinearGradient(x - s / 2, 0, x + s / 2, 0); g.addColorStop(0, c2); g.addColorStop(0.35, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(x - s / 2, y - s * 0.8, s, s * 0.8); ctx.fillStyle = c1; ctx.fillRect(x - s * 0.55, y - s * 0.95, s * 1.1, s * 0.2);
  ctx.fillStyle = rib; ctx.fillRect(x - s * 0.07, y - s * 0.95, s * 0.14, s * 0.95); ctx.fillRect(x - s * 0.55, y - s * 0.88, s * 1.1, s * 0.07);
  ctx.beginPath(); ctx.ellipse(x - s * 0.15, y - s * 1.02, s * 0.17, s * 0.09, -0.5, 0, TAU); ctx.ellipse(x + s * 0.15, y - s * 1.02, s * 0.17, s * 0.09, 0.5, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 + Math.sin(t * 2 + x) * 0.06; ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.42, y - s * 0.75, s * 0.12, s * 0.6); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function giftsScene(ctx, w, h, t, dt, cam, S) {
  nightScene(ctx, w, h, t, dt, cam, S, { tree: true, treeX: 0.5, treeH: 0.8, village: false, dust: 0.9 });
  const gs = [[0.36, 0.13, '#711F2B', '#3A0C14', '#E8CB91'], [0.44, 0.09, '#10291F', '#04120B', '#D4AF70'], [0.56, 0.11, '#F5E9D4', '#A79A82', '#711F2B'], [0.64, 0.14, '#D4AF70', '#7A5A22', '#711F2B'], [0.5, 0.07, '#081525', '#02060E', '#E8CB91']];
  gs.forEach(([x, s, a, b, r], i) => giftBox(ctx, w * x - cam.x * w * 0.14, h * (0.99 - (i === 4 ? 0.0 : 0)), h * s, a, b, r, t + i));
}
function blackScene(ctx, w, h) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); }
function prayerScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#010207'], [0.7, '#060B1A'], [1, '#0B0A0C']]);
  stars(ctx, w, h, t * 0.5, S.stars, cam, 0.9);
  const g = ctx.createRadialGradient(w / 2, h * 0.75, 0, w / 2, h * 0.75, h * 0.8); g.addColorStop(0, 'rgba(212,175,112,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  candle(ctx, w / 2, h * 0.95, h * 0.32, t * 0.7, 1);
}
function warmScene(ctx, w, h, t, dt, cam, S, o = {}) { // Apéro / Dessert / Rückblick
  sky(ctx, w, h, o.sky || [[0, '#0E0806'], [0.6, '#1A0F0B'], [1, '#080404']]);
  S.bokeh.draw(ctx, w, h, t, cam, o.bokeh ?? 0.5);
  if (o.tree) xmasTree(ctx, w * 0.84 - cam.x * w * 0.1, h * 1.02, h * 0.62, t, S.treeLights, {});
  if (o.candles) { candle(ctx, w * 0.1, h * 1.02, h * 0.22, t, 3); candle(ctx, w * 0.17, h * 1.02, h * 0.15, t, 7); }
  S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.5, color: WARM });
  if (o.snow) S.snow.draw(ctx, w, h, t, dt, cam, { alpha: 0.35, speed: 0.5 });
}
function cinemaScene(ctx, w, h, t, dt, cam, S) {
  sky(ctx, w, h, [[0, '#050203'], [1, '#110406']]);
  shaft(ctx, w * 0.5, -h * 0.05, 0, h * 1.1, w * 0.9, 'rgba(113,31,43,0.5)', 0.6);
  S.bokeh2.draw(ctx, w, h, t, cam, 0.25); S.dust.draw(ctx, w, h, t, dt, cam, { alpha: 0.3 });
}

// ---------- Effekte: Konfetti, Feuerwerk ----------
class Bursts {
  constructor() { this.p = []; }
  confetti(w, h, n = 220) { const cols = ['#D4AF70', '#E8CB91', '#F5E9D4', '#711F2B', '#10291F', '#C4485A']; for (let i = 0; i < n; i++) { const left = i % 2; this.p.push({ k: 'c', x: left ? -10 : w + 10, y: h * (0.5 + Math.random() * 0.4), vx: (left ? 1 : -1) * (300 + Math.random() * 900) * (w / 1920), vy: -(500 + Math.random() * 900) * (h / 1080), r: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, s: (6 + Math.random() * 10) * (h / 1080), c: cols[i % cols.length], life: 0, max: 4 + Math.random() * 2 }); } }
  firework(w, h, x, y) { const n = 90; const c = ['rgba(232,203,145,1)', 'rgba(255,240,210,1)', 'rgba(220,90,100,1)'][Math.floor(Math.random() * 3)]; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, sp = (200 + Math.random() * 260) * (h / 1080); this.p.push({ k: 'f', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c, life: 0, max: 1.4 + Math.random() * 0.8 }); } }
  draw(ctx, w, h, dt) {
    if (!this.p.length) return;
    this.p = this.p.filter((p) => (p.life += dt) < p.max);
    for (const p of this.p) {
      p.vy += (p.k === 'c' ? 900 : 160) * dt * (h / 1080); p.vx *= p.k === 'c' ? 0.985 : 0.97; p.vy *= p.k === 'c' ? 0.985 : 0.97; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - (p.life / p.max) ** 3;
      if (p.k === 'c') { p.r += p.vr * dt; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.sin(p.r * 2)); ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
      else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; const s = 10 * (h / 1080); ctx.drawImage(glowSprite(p.c, 32, 0.3), p.x - s, p.y - s, s * 2, s * 2); ctx.globalCompositeOperation = 'source-over'; }
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- Stage ----------
const QUALITY = {
  performance: { scale: 0.6, snow: 140, dust: 40, stars: 220, bloom: false, grain: false, fire: 60 },
  high: { scale: 0.72, snow: 300, dust: 70, stars: 380, bloom: false, grain: false, fire: 100 },
  ultra: { scale: 1, snow: 700, dust: 160, stars: 650, bloom: true, grain: true, fire: 170 },
};
const SCENES = { clear: (c, w, h) => c.clearRect(0, 0, w, h), night: nightScene, home: (c, w, h, t, d, cam, S) => nightScene(c, w, h, t, d, cam, S, { tree: true, treeX: 0.86, treeH: 0.66 }), fireplace: fireplaceScene, bells: bellsScene, nativity: nativityScene, shepherds: shepherdsScene, chapel: chapelScene, stage: stageScene, gold: (c, w, h, t, d, cam, S) => stageScene(c, w, h, t, d, cam, S, true), escape: escapeScene, gifts: giftsScene, black: blackScene, prayer: prayerScene, warm: warmScene, cozy: (c, w, h, t, d, cam, S) => warmScene(c, w, h, t, d, cam, S, { tree: true, candles: true, snow: true }), review: (c, w, h, t, d, cam, S) => warmScene(c, w, h, t, d, cam, S, { bokeh: 0.3 }), cinema: cinemaScene, book: (c, w, h, t, d, cam, S) => warmScene(c, w, h, t, d, cam, S, { candles: true, bokeh: 0.35 }), snowblack: (c, w, h, t, d, cam, S, o) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); S.snow.draw(c, w, h, t, d, cam, { alpha: o.alpha ?? 1, speed: 0.5 }); },
  intro: (c, w, h, t, d, cam, S, o) => nightScene(c, w, h, t, d, cam, S, o),
  announce: (c, w, h, t, d, cam, S) => { sky(c, w, h, [[0, '#020403'], [0.5, '#071A13'], [1, '#020403']]); rays(c, w / 2, h * 0.45, h * 1.2, t, { n: 18, width: 0.04, alpha: 0.6 }); S.dust.draw(c, w, h, t, d, cam, { alpha: 0.8 }); S.snow.draw(c, w, h, t, d, cam, { alpha: 0.4, speed: 0.5 }); } };

export class Stage {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.ctx = canvas.getContext('2d', { alpha: true });
    this.mode = opts.mode || 'high'; this.reduced = !!opts.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scene = 'home'; this.prev = null; this.fade = 1; this.t = 0; this.last = performance.now(); this.timeOverride = null; this.params = {};
    this.autoScale = 1; this.frameTimes = []; this.bursts = new Bursts(); this.flash = 0;
    this.build(); this.resize(); addEventListener('resize', () => this.resize());
    this.bloomC = document.createElement('canvas'); this.bloomX = this.bloomC.getContext('2d');
    this.running = true; requestAnimationFrame((n) => this.loop(n));
  }
  build() {
    const q = QUALITY[this.mode];
    this.S = {
      stars: makeStars(q.stars), starsSmall: makeStars(Math.floor(q.stars / 3), 9),
      r1: makeRidge(4, 240, 1.2), r2: makeRidge(8, 240, 0.9), r3: makeRidge(15, 200, 0.6),
      forest: makeForest(5, 26, 0.14, 0.3), forestFar: makeForest(6, 60, 0.05, 0.1), forestSmall: makeForest(7, 30, 0.12, 0.3),
      village: makeVillage(3, 14), village2: makeVillage(12, 8), treeLights: makeTreeLights(42, this.mode === 'performance' ? 90 : 180),
      snow: new Snow(this.reduced ? Math.floor(q.snow / 3) : q.snow), snowWin: new Snow(Math.floor(q.snow / 3), 8), dust: new Dust(q.dust),
      bokeh: new Bokeh(26), bokeh2: new Bokeh(14, 5, [RED, GOLD]), fire: new Fire(q.fire), sheep: makeSheep(14),
    };
  }
  setMode(mode, reduced) { if (mode && mode !== this.mode) { this.mode = mode; this.autoScale = 1; this.build(); this.resize(); } if (reduced !== undefined) this.reduced = reduced; }
  resize() {
    const q = QUALITY[this.mode]; const dpr = this.mode === 'ultra' ? Math.min(devicePixelRatio || 1, 1.5) : 1; // Hintergrund weich – niedrige Auflösung reicht, spart viel Rechenleistung
    const s = q.scale * this.autoScale * dpr; this.c.width = Math.round(innerWidth * s); this.c.height = Math.round(innerHeight * s);
  }
  set(scene, params = {}, fade = 1.6) { if (scene === this.scene && JSON.stringify(params) === JSON.stringify(this.params)) return; if (scene !== this.scene) { this.prev = this.scene; this.prevParams = this.params; this.fade = 0; this.fadeDur = fade; } this.scene = scene; this.params = params; }
  burst(name) {
    const w = this.c.width, h = this.c.height;
    if (name === 'confetti' || name === 'victory' || name === 'trophy') this.bursts.confetti(w, h, this.mode === 'performance' ? 120 : 260);
    if (name === 'victory' || name === 'trophy' || name === 'fireworks') for (let i = 0; i < 4; i++) setTimeout(() => this.bursts.firework(w, h, w * (0.2 + Math.random() * 0.6), h * (0.15 + Math.random() * 0.3)), i * 450);
    if (name === 'unlock' || name === 'reveal' || name === 'points' || name === 'buzz' || name === 'select') this.flash = 1;
  }
  drawScene(name, params, t, dt, cam) {
    const f = SCENES[name] || SCENES.night; const z = params.zoom || 1, ctx = this.ctx, w = this.c.width, h = this.c.height;
    if (z !== 1) { ctx.save(); ctx.translate(w / 2, h * (params.zoomY ?? 0.6)); ctx.scale(z, z); ctx.translate(-w / 2, -h * (params.zoomY ?? 0.6)); }
    f(ctx, w, h, t, dt, cam, this.S, params);
    if (z !== 1) ctx.restore();
  }
  loop(now) {
    if (!this.running) return; requestAnimationFrame((n) => this.loop(n));
    let dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    // automatische Leistungsanpassung
    this.frameTimes.push(dt); if (this.frameTimes.length > 45) { const avg = this.frameTimes.reduce((a, b) => a + b) / this.frameTimes.length; this.frameTimes = []; if (avg > 1 / 50 && this.autoScale > 0.35) { this.autoScale = Math.max(0.35, this.autoScale - 0.2); this.resize(); if (this.autoScale < 0.6 && this.mode !== 'performance') this.setMode('performance'); } else if (avg < 1 / 58 && this.autoScale < 1) { this.autoScale = Math.min(1, this.autoScale + 0.05); this.resize(); } }
    const motion = this.reduced ? 0.25 : 1; this.t += dt * (this.reduced ? 0.6 : 1);
    const t = this.timeOverride ?? this.t; const cam = { x: Math.sin(t * 0.045) * 0.6 * motion + (this.params.camX || 0), y: Math.sin(t * 0.031) * 0.3 * motion };
    const ctx = this.ctx, w = this.c.width, h = this.c.height;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    this.drawScene(this.scene, this.params, t, dt, cam);
    if (this.prev && this.fade < 1) { this.fade += dt / this.fadeDur; ctx.globalAlpha = 1 - ease(this.fade); const tmp = this.ctx.globalAlpha; if (tmp > 0.01) { ctx.save(); ctx.globalAlpha = tmp; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.restore(); } ctx.globalAlpha = 1; } else this.prev = null;
    // Bloom (Cinematic Ultra)
    if (QUALITY[this.mode].bloom && this.autoScale > 0.7) {
      const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2); if (this.bloomC.width !== bw) { this.bloomC.width = bw; this.bloomC.height = bh; }
      this.bloomX.filter = 'blur(6px) brightness(1.1)'; this.bloomX.clearRect(0, 0, bw, bh); this.bloomX.drawImage(this.c, 0, 0, bw, bh); this.bloomX.filter = 'none';
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45; ctx.drawImage(this.bloomC, 0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    this.bursts.draw(ctx, w, h, dt);
    if (this.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(232,203,145,${this.flash * 0.25})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; this.flash = Math.max(0, this.flash - dt * 1.5); }
    vignette(ctx, w, h, this.scene === 'black' ? 0 : 0.7);
    if (QUALITY[this.mode].grain) { ctx.globalAlpha = 0.04; ctx.fillStyle = (Math.random() > 0.5) ? '#fff' : '#000'; for (let i = 0; i < 300; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); ctx.globalAlpha = 1; }
  }
}

export const INTRO_SCENES = { nightScene, xmasTree };
