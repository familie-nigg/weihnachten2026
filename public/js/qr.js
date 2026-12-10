// Kompakter QR-Code-Generator (Byte-Modus, Fehlerkorrektur M, Version 1–15). Keine Abhängigkeiten.
const ECC_M = { // [Codewörter Fehlerkorrektur pro Block, Blöcke Gruppe1, Daten pro Block G1, Blöcke G2, Daten pro Block G2]
  1: [10, 1, 16, 0, 0], 2: [16, 1, 28, 0, 0], 3: [26, 1, 44, 0, 0], 4: [18, 2, 32, 0, 0], 5: [24, 2, 43, 0, 0],
  6: [16, 4, 27, 0, 0], 7: [18, 4, 31, 0, 0], 8: [22, 2, 38, 2, 39], 9: [22, 3, 36, 2, 37], 10: [26, 4, 43, 1, 44],
  11: [30, 1, 50, 4, 51], 12: [22, 6, 36, 2, 37], 13: [22, 8, 37, 1, 38], 14: [24, 4, 40, 5, 41], 15: [24, 5, 41, 5, 42],
};
const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];

const EXP = new Array(512), LOG = new Array(256);
(() => { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function rsGen(n) { let g = [1]; for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); } g = ng; } return g; }
function rsRem(data, n) { const g = rsGen(n); const r = new Array(n).fill(0); for (const d of data) { const f = d ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); } return r; }

export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let ver = 1, info;
  for (; ver <= 15; ver++) { info = ECC_M[ver]; const cap = info[1] * info[2] + info[3] * info[4]; const need = Math.ceil((4 + (ver < 10 ? 8 : 16) + bytes.length * 8) / 8); if (need <= cap) break; }
  if (ver > 15) throw new Error('Text zu lang für QR');
  const [ecn, b1, d1, b2, d2] = info; const dataCap = b1 * d1 + b2 * d2;
  // Bitstrom
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, dataCap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0; data.length < dataCap; p++) data.push(p % 2 ? 0x11 : 0xec);
  // Blöcke + Fehlerkorrektur, verschachtelt
  const blocks = []; let k = 0; for (let i = 0; i < b1 + b2; i++) { const len = i < b1 ? d1 : d2; const blk = data.slice(k, k + len); k += len; blocks.push({ d: blk, e: rsRem(blk, ecn) }); }
  const out = []; for (let i = 0; i < Math.max(d1, d2); i++) blocks.forEach((b) => { if (i < b.d.length) out.push(b.d[i]); });
  for (let i = 0; i < ecn; i++) blocks.forEach((b) => out.push(b.e[i]));
  // Matrix
  const N = ver * 4 + 17; const M = Array.from({ length: N }, () => new Array(N).fill(null));
  const finder = (r, c) => { for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) { const rr = r + y, cc = c + x; if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue; const on = y >= 0 && y <= 6 && x >= 0 && x <= 6 && (y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4)); M[rr][cc] = on; } };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  for (let i = 8; i < N - 8; i++) { M[6][i] = i % 2 === 0; M[i][6] = i % 2 === 0; }
  const al = ALIGN[ver], L = al[al.length - 1]; for (const r of al) for (const c of al) { if ((r === 6 && c === 6) || (r === 6 && c === L) || (r === L && c === 6)) continue; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) M[r + y][c + x] = Math.max(Math.abs(x), Math.abs(y)) !== 1; }
  M[N - 8][8] = true;
  const reserve = () => { for (let i = 0; i < 9; i++) { if (M[8][i] === null) M[8][i] = false; if (M[i][8] === null) M[i][8] = false; } for (let i = 0; i < 8; i++) { if (M[8][N - 1 - i] === null) M[8][N - 1 - i] = false; if (M[N - 1 - i][8] === null) M[N - 1 - i][8] = false; } if (ver >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { M[i][N - 11 + j] = false; M[N - 11 + j][i] = false; } };
  reserve();
  const isFn = M.map((row) => row.map((v) => v !== null));
  // Daten platzieren
  const dbits = []; out.forEach((b) => { for (let i = 7; i >= 0; i--) dbits.push((b >> i) & 1); });
  let bi = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (let j = 0; j < 2; j++) { const cc = c - j; if (!isFn[r][cc]) M[r][cc] = !!dbits[bi++]; } } up = !up; }
  // Maske wählen
  const masks = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0, (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];
  const fmtBits = (mask) => { const d = (0 << 3) | mask; let v = d << 10; for (let i = 14; i >= 10; i--) if (v & (1 << i)) v ^= 0x537 << (i - 10); return ((d << 10) | v) ^ 0x5412; }; // M = 00
  const verBits = () => { let v = ver << 12; for (let i = 17; i >= 12; i--) if (v & (1 << i)) v ^= 0x1f25 << (i - 12); return (ver << 12) | v; };
  const build = (mask) => {
    const A = M.map((row, r) => row.map((v, c) => (isFn[r][c] ? v : v !== masks[mask](r, c))));
    const f = fmtBits(mask);
    for (let i = 0; i < 15; i++) { const b = !!((f >> i) & 1);
      if (i < 6) A[i][8] = b; else if (i === 6) A[7][8] = b; else if (i === 7) A[8][8] = b; else if (i === 8) A[8][7] = b; else A[8][14 - i] = b;
      if (i < 8) A[8][N - 1 - i] = b; else A[N - 15 + i][8] = b; }
    A[N - 8][8] = true;
    if (ver >= 7) { const vb = verBits(); for (let i = 0; i < 18; i++) { const b = !!((vb >> i) & 1); const a = Math.floor(i / 3), bb = (i % 3) + N - 11; A[a][bb] = b; A[bb][a] = b; } }
    return A;
  };
  const penalty = (A) => { let p = 0; for (let r = 0; r < N; r++) { let run = 1; for (let c = 1; c < N; c++) { if (A[r][c] === A[r][c - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let c = 0; c < N; c++) { let run = 1; for (let r = 1; r < N; r++) { if (A[r][c] === A[r - 1][c]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { const v = A[r][c]; if (v === A[r + 1][c] && v === A[r][c + 1] && v === A[r + 1][c + 1]) p += 3; }
    let dark = 0; A.forEach((row) => row.forEach((v) => { if (v) dark++; })); p += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10; return p; };
  let best = null, bp = Infinity; for (let m = 0; m < 8; m++) { const A = build(m); const p = penalty(A); if (p < bp) { bp = p; best = A; } }
  return best;
}

export function qrSVG(text, { dark = '#050807', light = '#F5E9D4', margin = 3 } = {}) {
  const A = qrMatrix(text); const N = A.length, S = N + margin * 2; let d = '';
  A.forEach((row, r) => row.forEach((v, c) => { if (v) d += `M${c + margin} ${r + margin}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" shape-rendering="crispEdges"><rect width="${S}" height="${S}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}
