// Verschlüsselt den fertigen Film (media/film) für die Webseite → public/media/film-enc. Der Schlüssel liegt in data/film-code.json (nie auf GitHub).
// Jede Datei: 12 Byte IV + AES-256-GCM + 16 Byte Prüfsumme, der Dateiname ist mitgeschützt. Geheimer Link: Film-Link.txt
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = R + '/public/media/film-enc', KF = R + '/data/film-code.json', SRC = R + '/media/film';
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(R + '/data', { recursive: true });
if (!fs.existsSync(KF)) fs.writeFileSync(KF, JSON.stringify({ code: crypto.randomBytes(32).toString('base64url') }), { mode: 0o600 });
const { code } = JSON.parse(fs.readFileSync(KF, 'utf8')), key = Buffer.from(code, 'base64url'), files = [];
const names = fs.readdirSync(SRC).filter((n) => /\.(vtt|mp4)$/.test(n)).sort((a, b) => a.endsWith('.mp4') - b.endsWith('.mp4') || a.localeCompare(b));
let old = []; try { old = JSON.parse(fs.readFileSync(OUT + '/index.json', 'utf8')).files; } catch {}
const same = (n, e) => { // unveränderte Dateien behalten, damit niemand den ganzen Film neu laden muss
  try { const b = fs.readFileSync(`${OUT}/${n}.bin`), d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)); d.setAAD(Buffer.from(n)); d.setAuthTag(b.subarray(-16)); return b.length === e.s && Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).equals(fs.readFileSync(`${SRC}/${n}`)); } catch { return false; }
};
let fresh = 0;
for (const n of names) {
  const e = old.find((x) => x.n === n); if (e && same(n, e)) { files.push(e); continue; } fresh++;
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); c.setAAD(Buffer.from(n));
  const d = Buffer.concat([iv, c.update(fs.readFileSync(`${SRC}/${n}`)), c.final(), c.getAuthTag()]);
  fs.writeFileSync(`${OUT}/${n}.bin`, d); files.push({ n, s: d.length, h: crypto.createHash('sha256').update(d).digest('hex').slice(0, 16) });
}
fs.writeFileSync(OUT + '/index.json', JSON.stringify({ files }));
fs.writeFileSync(R + '/Film-Link.txt', `Geheimer Film-Link (nur für die Familie, nicht weitergeben)\n\nIm Browser öffnen, in dem Regie und Fernseher laufen:\n\nhttps://familie-nigg.github.io/weihnachten2026/#/tv?film=${code}\n`, { mode: 0o600 });
console.log(files.length, 'Dateien,', fresh, 'neu,', Math.round(files.reduce((a, f) => a + f.s, 0) / 1e6), 'MB');
