// Kleiner SMTP-Client ohne Abhängigkeiten (TLS auf Port 465 oder STARTTLS auf 587), AUTH LOGIN/PLAIN.
import net from 'node:net';
import tls from 'node:tls';
import crypto from 'node:crypto';

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const encHeader = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const wrap = (s) => s.replace(/.{1,76}/g, '$&\r\n');
const clean = (s) => String(s || '').replace(/[\r\n]/g, ' ').trim();

export function buildMessage({ from, to, subject, text, html, attachments = [] }) {
  const mixed = 'mix_' + crypto.randomBytes(12).toString('hex'), alt = 'alt_' + crypto.randomBytes(12).toString('hex');
  const lines = [
    `From: ${((m) => (m ? `${encHeader(m[1].trim())} <${m[2]}>` : clean(from)))(/^(.*?)<([^>]+)>$/.exec(clean(from)))}`, `To: ${clean(to)}`, `Subject: ${encHeader(clean(subject))}`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${crypto.randomUUID()}@christmas-experience.local>`,
    'MIME-Version: 1.0', `Content-Type: multipart/mixed; boundary="${mixed}"`, '',
    `--${mixed}`, `Content-Type: multipart/alternative; boundary="${alt}"`, '',
    `--${alt}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(text || '')),
    `--${alt}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(html || text || '')),
    `--${alt}--`,
  ];
  for (const a of attachments) {
    lines.push(`--${mixed}`, `Content-Type: ${a.type}; name="${clean(a.name)}"`, 'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${clean(a.name)}"`, '', wrap(a.data.toString('base64')));
  }
  lines.push(`--${mixed}--`, '');
  return lines.join('\r\n').replace(/\r\n\./g, '\r\n..'); // Punkt am Zeilenanfang verdoppeln
}

export function sendMail(cfg, msg, timeoutMs = 30000) {
  const port = Number(cfg.port) || 465, implicit = port === 465;
  return new Promise((resolve, reject) => {
    let sock, buf = '', waiters = [], done = false;
    const fail = (e) => { if (done) return; done = true; try { sock?.destroy(); } catch {} reject(e instanceof Error ? e : new Error(String(e))); };
    const timer = setTimeout(() => fail(new Error('Zeitüberschreitung beim Mailserver')), timeoutMs);
    let pending = [];
    const onData = (d) => {
      buf += d.toString('utf8'); let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).replace(/\r$/, ''); buf = buf.slice(i + 1); pending.push(line);
        if (/^\d{3}(?: |$)/.test(line)) { const text = pending.join('\n'); pending = []; const w = waiters.shift(); if (w) w({ code: Number(line.slice(0, 3)), text }); }
      }
    };
    const next = () => new Promise((ok) => waiters.push(ok));
    const cmd = async (line, expect) => { if (line !== null) sock.write(line + '\r\n'); const r = await next(); if (!expect.includes(r.code)) throw new Error(`Mailserver: ${r.text.slice(0, 200)}`); return r; };
    const attach = (s) => { sock = s; sock.on('data', onData); sock.on('error', fail); };
    const run = async () => {
      await cmd(null, [220]);
      const ehlo = await cmd('EHLO christmas-experience.local', [250]);
      if (!implicit) {
        if (!/STARTTLS/i.test(ehlo.text)) throw new Error('Mailserver kann kein STARTTLS');
        await cmd('STARTTLS', [220]);
        sock.removeListener('data', onData);
        await new Promise((ok, no) => { const t = tls.connect({ socket: sock, servername: cfg.host }, ok); t.on('error', no); attach(t); });
        await cmd('EHLO christmas-experience.local', [250]);
      }
      await cmd('AUTH PLAIN ' + b64(`\0${cfg.user}\0${cfg.pass}`), [235]);
      const fromAddr = (/<([^>]+)>/.exec(cfg.from) || [, cfg.from || cfg.user])[1];
      await cmd(`MAIL FROM:<${clean(fromAddr)}>`, [250]);
      await cmd(`RCPT TO:<${clean(msg.toAddr)}>`, [250, 251]);
      await cmd('DATA', [354]);
      await cmd(buildMessage({ ...msg, from: cfg.from || cfg.user }) + '\r\n.', [250]);
      try { sock.write('QUIT\r\n'); } catch {}
      done = true; clearTimeout(timer); sock.end(); resolve(true);
    };
    const opts = { host: cfg.host, port, servername: cfg.host };
    attach(implicit ? tls.connect(opts) : net.connect(opts));
    run().catch((e) => { clearTimeout(timer); fail(e); });
  });
}
