// Escape-Room «Der verschlossene Weihnachtskoffer» – reine Spiellogik (Server und Browser).
// Die Lösungen stehen ausführlich in ESCAPE_ROOM_SOLUTIONS.md.

export const ITEMS = {
  key: { name: 'Messingschlüssel', text: 'Ein kleiner, alter Schlüssel. Im Griff ist eine Schublade eingraviert.' },
  matches: { name: 'Streichhölzer', text: 'Eine Schachtel Streichhölzer. Noch fünf Hölzer drin.' },
  lens: { name: 'Lupe', text: 'Eine Lupe mit Holzgriff. Damit erkennt man feine Gravuren.' },
  crank: { name: 'Kurbel', text: 'Eine winzige Messingkurbel mit Vierkant – passt zu einer Spieldose.' },
  ball: { name: 'Rote Christbaumkugel', text: 'Sie ist schwerer als sie sein sollte. Innen klappert etwas. Auf dem Rand: «Dreh mich, bis der Norden oben steht.»' },
  map1: { name: 'Kartenstück (links)', text: 'Die linke Hälfte einer Zeichnung. Man sieht den Kamin und einen Haken.' },
  map2: { name: 'Kartenstück (rechts)', text: 'Die rechte Hälfte einer Zeichnung. Pfeile und Zahlen.' },
  map: { name: 'Hüttenplan', text: 'Zusammengesetzt: «Vom Kaminhaken drei Ziegel nach rechts, dann zwei nach oben.»' },
  star: { name: 'Goldener Stern', text: 'Ein schwerer goldener Stern mit fünf Zacken. Auf der Rückseite ein Steg wie ein Schlüsselbart.' },
  letter: { name: 'Brief der Grosseltern', text: '«Für das Symbolschloss erzählt unsere Weihnacht in vier Bildern: was zuerst am Himmel stand – wer den Hirten die Nachricht brachte – worunter wir die Geschenke legen – was unser Haus am Abend erhellt.\nFür das Zahlenschloss: so viele goldene Kugeln, wie am Baum hängen – so viele Scheiben, wie das Fenster hat – so viele Türchen, wie im Kalender noch einen Stern tragen.»' },
};

// Kerzen auf dem Tisch von links nach rechts: Höhe (in %) und Ziffer unten am Fuss
export const CANDLES = [{ h: 60, d: 3 }, { h: 85, d: 1 }, { h: 40, d: 7 }, { h: 100, d: 9 }];
export const CHEST_CODE = '7319';
export const SYMBOLS = ['Stern', 'Engel', 'Tanne', 'Kerze', 'Glocke', 'Schlitten'];
export const SUITCASE_SYMBOLS = ['Stern', 'Engel', 'Tanne', 'Kerze'];
export const SUITCASE_CODE = '645';
export const MELODY = [3, 1, 2, 4, 0]; // Glocken am Baum (0 = tiefste … 4 = höchste)
export const BRICK = { col: 4, row: 2 }; // Haken: Spalte 1, unterste Reihe (0) → 3 nach rechts, 2 nach oben
export const HOOK = { col: 1, row: 0 };
export const CLOCK = { h: 10, m: 45 };
export const SCENE = { goldBalls: 6, panes: 4, starDoors: [3, 8, 11, 17, 22] };

export const RIDDLES = [
  { id: 'clock', title: 'Die stehengebliebene Uhr', hints: ['Lest das Hüttenbuch auf dem Tisch ganz genau.', 'Der Grossvater schreibt, wann er gegangen ist – und dass die Uhr dort stehen bleiben soll.', 'Stellt die Uhr auf Viertel vor elf: 10:45.'] },
  { id: 'drawer', title: 'Die Tischschublade', hints: ['Habt ihr etwas gefunden, das klein und aus Messing ist?', 'Der Schlüssel zeigt eine eingravierte Schublade.', 'Nehmt den Messingschlüssel und benutzt ihn an der Schublade des Tisches.'] },
  { id: 'candles', title: 'Die Adventskerzen', hints: ['Unter den Kerzen sind winzige Ziffern – aber man sieht sie nur, wenn die Kerzen brennen und man genau hinschaut.', 'Im Hüttenbuch steht: «wie im Advent: die älteste Kerze zuerst». Welche Kerze brennt im Advent am längsten und ist darum am kürzesten?', 'Lest die Ziffern von der kürzesten zur längsten Kerze: 7 – 3 – 1 – 9. Code der Truhe: 7319.'] },
  { id: 'chest', title: 'Die Holztruhe', hints: ['Die Truhe hat ein vierstelliges Zahlenschloss.', 'Die vier Ziffern stecken in den Kerzen.', 'Gebt 7319 ein.'] },
  { id: 'music', title: 'Die Spieldose und die Glocken', hints: ['Die Spieldose auf dem Regal hat keine Kurbel – vielleicht liegt sie in der Truhe.', 'Die Spieldose spielt fünf Töne. Am Baum hängen fünf Glocken von tief (unten) bis hoch (oben). Auf dem Notenfetzen sieht man die Melodie auch ohne Ton.', 'Spielt die Glocken in dieser Reihenfolge: 4., 2., 3., 5., 1. Glocke von unten gezählt.'] },
  { id: 'ball', title: 'Die rote Kugel', hints: ['Untersucht die rote Kugel genau.', 'Auf dem Rand steht, dass sie gedreht werden will, bis der Norden oben steht.', 'Dreht die Kugel, bis das «N» der Windrose ganz oben ist.'] },
  { id: 'map', title: 'Der Hüttenplan', hints: ['Zwei Kartenstücke – vielleicht gehören sie zusammen.', 'Kombiniert die beiden Kartenstücke. Der Plan zeigt einen Weg vom Haken am Kamin.', 'Vom Haken drei Ziegel nach rechts und zwei nach oben: Klickt diesen Ziegel an.'] },
  { id: 'suitcase', title: 'Der goldene Koffer', hints: ['Der Koffer hat drei Schlösser: eine Sternform, vier Symbole und drei Ziffern. Der Brief erklärt die Symbole und Ziffern.', 'Symbole: Stern von Bethlehem, Engel, Tannenbaum, Kerze. Ziffern: Zählt die goldenen Kugeln am Baum, die Fensterscheiben und die Kalendertürchen mit Stern.', 'Stern einsetzen, Symbole Stern – Engel – Tanne – Kerze, Zahl 645.'] },
];

export function escapeState() {
  return { started: false, startedAt: 0, solvedAt: 0, inv: [], flags: {}, lit: [], bells: [], symbols: [0, 0, 0, 0], ballTurn: 2, clock: { h: 12, m: 0 }, msg: '', msgSeq: 0, hint: { riddle: -1, level: 0 }, hintsUsed: 0, log: [] };
}

export const current = (e) => { const i = RIDDLES.findIndex((r) => !e.flags[r.id]); return i < 0 ? RIDDLES.length : i; };
const has = (e, id) => e.inv.includes(id);
const give = (e, ...ids) => ids.forEach((id) => { if (!has(e, id)) e.inv.push(id); });
const take = (e, id) => { e.inv = e.inv.filter((x) => x !== id); };
const say = (e, m) => { e.msg = m; e.msgSeq++; };

// op: look | take | use | combine | set | reset
export function escapeAct(e, p, now) {
  if (!e.started) return { error: 'Der Escape-Room ist noch nicht gestartet' };
  if (e.solvedAt) return { error: 'Schon gelöst!' };
  const { op, target, item, value } = p; const f = e.flags; let fx = '';
  const done = (id, m, sound = 'unlock') => { if (!f[id]) { f[id] = now; e.log.unshift({ id, at: now }); } say(e, m); fx = sound; };

  if (op === 'combine') {
    const pair = [item, value].sort().join('+');
    if (pair === 'map1+map2' && has(e, 'map1') && has(e, 'map2')) { take(e, 'map1'); take(e, 'map2'); give(e, 'map'); say(e, 'Die beiden Stücke passen zusammen: ein Hüttenplan!'); return { fx: 'unlock' }; }
    if (pair === 'ball+lens') { say(e, 'Unter der Lupe: eine feine Windrose auf der Kugel. Das «N» zeigt gerade nach unten.'); return {}; }
    say(e, 'Das passt nicht zusammen.'); return {};
  }
  if (item && !has(e, item)) return { error: 'Gegenstand nicht im Inventar' };

  switch (target) {
    case 'book': say(e, 'Hüttenbuch, letzter Eintrag: «23. Dezember. Um Viertel vor elf abends habe ich die Hütte verlassen. Die Uhr soll dort stehen bleiben, wo ich ging. Den Kerzen-Code legt ihr wie im Advent: die älteste Kerze zuerst.»'); return {};
    case 'clock':
      if (op === 'set') {
        e.clock = { h: ((Number(value?.h) % 12) + 12) % 12 || 12, m: ((Math.round(Number(value?.m) / 5) * 5) % 60 + 60) % 60 };
        if (!f.clock && e.clock.h === CLOCK.h && e.clock.m === CLOCK.m) { give(e, 'key'); done('clock', 'Ein Klicken! Unter der Uhr springt ein Fach auf: ein Messingschlüssel.'); }
        else say(e, f.clock ? 'Die Uhr steht still.' : 'Die Uhr tickt kurz – nichts passiert.');
        return { fx };
      }
      say(e, f.clock ? 'Die Uhr steht auf 10:45. Das Fach ist leer.' : 'Eine Kuckucksuhr. Sie ist stehen geblieben. Die Zeiger lassen sich verstellen.'); return {};
    case 'drawer':
      if (f.drawer) { say(e, 'Die Schublade ist leer.'); return {}; }
      if (op === 'use' && item === 'key') { take(e, 'key'); give(e, 'matches', 'lens'); done('drawer', 'Die Schublade gleitet auf: Streichhölzer und eine Lupe.'); return { fx }; }
      say(e, 'Die Schublade ist abgeschlossen. Ein kleines Schlüsselloch aus Messing.'); return {};
    case 'candle': {
      const i = Number(value); const c = CANDLES[i]; if (!c) return { error: '?' };
      if (op === 'use' && item === 'matches') { if (!e.lit.includes(i)) e.lit.push(i); say(e, 'Die Kerze brennt. Am Fuss glänzt etwas Eingraviertes.'); if (e.lit.length === 4 && !f.candles) done('candles', 'Alle vier Kerzen brennen. Jetzt sieht man unter jeder Kerze eine winzige Ziffer.', 'reveal'); return { fx: fx || 'ding' }; }
      if (op === 'use' && item === 'lens') { if (!e.lit.includes(i)) { say(e, 'Zu dunkel – unter der Kerze kann man nichts erkennen.'); return {}; } say(e, `Unter der Lupe: Am Fuss dieser Kerze steht die Ziffer ${c.d}.`); return {}; }
      say(e, e.lit.includes(i) ? 'Die Kerze brennt ruhig.' : 'Eine Adventskerze, noch nicht angezündet. Sie ist ' + ['etwas niedriger', 'ziemlich hoch', 'die niedrigste', 'die höchste'][i] + '.'); return {};
    }
    case 'chest':
      if (f.chest) { say(e, 'Die Truhe ist offen und leer.'); return {}; }
      if (op === 'set') {
        if (String(value) === CHEST_CODE) { give(e, 'crank', 'ball', 'map1'); done('chest', 'Die Truhe springt auf! Darin: eine Kurbel, eine rote Kugel und ein Kartenstück.'); return { fx }; }
        say(e, 'Das Schloss rührt sich nicht.'); return { fx: 'wrong' };
      }
      say(e, 'Eine schwere Holztruhe mit einem vierstelligen Zahlenschloss.'); return {};
    case 'musicbox':
      if (op === 'use' && item === 'crank') { take(e, 'crank'); f.crank = now; say(e, 'Die Kurbel passt! Die Spieldose spielt fünf helle Töne.'); return { fx: 'melody' }; }
      if (f.crank) { say(e, 'Die Spieldose spielt ihre fünf Töne noch einmal.'); return { fx: 'melody' }; }
      say(e, 'Eine Spieldose. Die Kurbel fehlt. Darunter klebt ein Notenfetzen.'); return {};
    case 'bell': {
      if (f.music) { say(e, 'Die Glocken klingen hell.'); return { fx: 'bell' + value }; }
      const b = Number(value); if (!(b >= 0 && b < 5)) return { error: '?' };
      e.bells.push(b); e.bells = e.bells.slice(-5);
      if (e.bells.length === 5 && e.bells.every((x, i) => x === MELODY[i])) { give(e, 'star'); done('music', 'Die Melodie stimmt! Von der Baumspitze fällt ein goldener Stern.', 'chime'); return { fx }; }
      return { fx: 'bell' + b, silent: true };
    }
    case 'ball':
      if (op === 'set') {
        if (!has(e, 'ball')) return { error: 'Kugel fehlt' };
        e.ballTurn = ((Number(value) % 4) + 4) % 4;
        if (e.ballTurn === 0) { take(e, 'ball'); give(e, 'map2'); done('ball', 'Der Norden steht oben – die Kugel klappt auf! Darin: ein zweites Kartenstück.'); return { fx }; }
        say(e, 'Die Kugel dreht sich knirschend.'); return {};
      }
      return {};
    case 'brick': {
      const [c, r] = String(value).split(',').map(Number);
      if (f.map) { say(e, 'Der Ziegel ist herausgenommen.'); return {}; }
      if (c === BRICK.col && r === BRICK.row) {
        if (!has(e, 'map')) { say(e, 'Dieser Ziegel wackelt ein wenig … aber warum gerade dieser? Ohne Plan lassen wir ihn lieber.'); return {}; }
        take(e, 'map'); give(e, 'letter'); done('map', 'Hinter dem Ziegel liegt ein Brief der Grosseltern!'); return { fx };
      }
      say(e, 'Ein fester Ziegel.'); return {};
    }
    case 'suitcase': {
      let snd = '';
      if (op === 'use' && item === 'star') { take(e, 'star'); f.starLock = now; say(e, 'Der Stern passt genau ins Sternschloss. Klick!'); snd = 'unlock'; }
      if (op === 'set' && value?.symbols) {
        e.symbols = value.symbols.map((x) => ((Number(x) % SYMBOLS.length) + SYMBOLS.length) % SYMBOLS.length).slice(0, 4);
        const ok = e.symbols.every((x, i) => SYMBOLS[x] === SUITCASE_SYMBOLS[i]);
        if (ok && !f.symbolLock) { f.symbolLock = now; say(e, 'Das Symbolschloss klickt auf.'); snd = 'unlock'; }
        else if (!ok) { say(e, 'Die Symbole sitzen noch nicht richtig.'); return {}; }
      }
      if (op === 'set' && value?.code !== undefined) {
        if (String(value.code) === SUITCASE_CODE) { if (!f.numLock) snd = 'unlock'; f.numLock = now; say(e, 'Das Zahlenschloss gibt nach.'); }
        else { say(e, 'Falsche Zahl.'); return { fx: 'wrong' }; }
      }
      if (f.starLock && f.symbolLock && f.numLock && !f.suitcase) { done('suitcase', 'Alle drei Schlösser sind offen. Der goldene Koffer öffnet sich …', 'victory'); e.solvedAt = now; return { fx }; }
      if (op === 'look') say(e, 'Der goldene Koffer. Drei Schlösser: eine Sternform, vier Symbolräder und drei Zahlenräder.');
      else if (op === 'use' && item !== 'star') say(e, 'Das passt hier nicht.');
      return { fx: snd };
    }
    case 'window': say(e, `Ein Fenster mit ${SCENE.panes} Scheiben. Draussen fällt Schnee.`); return {};
    case 'calendar': say(e, 'Ein Adventskalender mit 24 Türchen. Auf einigen Türchen glänzt ein kleiner Stern.'); return {};
    case 'tree': say(e, `Ein Christbaum mit ${SCENE.goldBalls} goldenen Kugeln, fünf Glocken von unten nach oben – und einem leeren Platz an der Spitze.`); return {};
    case 'fire': say(e, 'Das Feuer knistert. Links über der Öffnung hängt ein eiserner Haken in der Ziegelwand.'); return {};
    case 'note': say(e, 'Ein Notenfetzen: fünf Noten – die 4., dann 2., 3., 5. und zuletzt die 1. Linie von unten.'); return {};
  }
  say(e, 'Nichts Besonderes.'); return {};
}

// «Weiter»-Knopf: löst den nächsten Schritt vor (für alle, die einfach durchklicken möchten)
const AUTO = [
  { p: 'book', ok: (e) => e.flags.clock || e.read, run: () => [{ op: 'look', target: 'book' }], m: 'Im Hüttenbuch steht: «Um Viertel vor elf habe ich die Hütte verlassen.» Die Uhr muss also auf 10:45 stehen!', after: (e) => { e.read = true; } },
  { p: 'clock', ok: (e) => e.flags.clock, run: () => [{ op: 'set', target: 'clock', value: CLOCK }], m: 'Klick! Unter der Uhr springt ein Fach auf – darin liegt ein Messingschlüssel.' },
  { p: 'table', ok: (e) => e.flags.drawer, run: () => [{ op: 'use', target: 'drawer', item: 'key' }], m: 'Der Schlüssel passt in die Tischschublade: Streichhölzer und eine Lupe!' },
  { p: 'table', ok: (e) => e.flags.candles, run: () => [0, 1, 2, 3].map((i) => ({ op: 'use', target: 'candle', item: 'matches', value: i })), m: 'Alle vier Kerzen brennen. Unter jeder glänzt eine winzige Ziffer …' },
  { p: 'table', ok: (e) => e.flags.chest || e.digits, run: () => [{ op: 'use', target: 'candle', item: 'lens', value: 2 }], m: 'Mit der Lupe, von der kürzesten zur längsten Kerze: 7 – 3 – 1 – 9. Das muss der Code der Truhe sein!', after: (e) => { e.digits = true; } },
  { p: 'chest', ok: (e) => e.flags.chest, run: () => [{ op: 'set', target: 'chest', value: CHEST_CODE }], m: '7319 – die Truhe springt auf! Darin: eine Kurbel, eine rote Kugel und ein Kartenstück.' },
  { p: 'musicbox', ok: (e) => e.flags.crank, run: () => [{ op: 'use', target: 'musicbox', item: 'crank' }], m: 'Die Kurbel passt in die Spieldose. Hört genau hin: fünf Töne!' },
  { p: 'tree', ok: (e) => e.flags.music, run: () => MELODY.map((b) => ({ op: 'use', target: 'bell', value: b })), m: 'Dieselbe Melodie auf den Glocken am Baum – und von der Spitze fällt ein goldener Stern!' },
  { p: null, ok: (e) => e.flags.ball, run: () => [{ op: 'set', target: 'ball', value: 0 }], m: 'Der Norden steht oben, die rote Kugel klappt auf: das zweite Kartenstück!' },
  { p: 'map', ok: (e) => e.flags.map || has(e, 'map'), run: () => [{ op: 'combine', item: 'map1', value: 'map2' }], m: 'Zusammen ergeben sie einen Plan: vom Kaminhaken drei Ziegel nach rechts, zwei nach oben.' },
  { p: 'letter', ok: (e) => e.flags.map, run: () => [{ op: 'use', target: 'brick', value: `${BRICK.col},${BRICK.row}` }], m: 'Der Ziegel ist locker – dahinter liegt ein Brief der Grosseltern!' },
  { p: 'suitcase', ok: (e) => e.flags.starLock, run: () => [{ op: 'use', target: 'suitcase', item: 'star' }], m: 'Der goldene Stern passt genau ins erste Schloss. Klick!' },
  { p: 'suitcase', ok: (e) => e.flags.symbolLock, run: () => [{ op: 'set', target: 'suitcase', value: { symbols: SUITCASE_SYMBOLS.map((x) => SYMBOLS.indexOf(x)) } }], m: 'Stern, Engel, Tanne, Kerze – das Symbolschloss geht auf!' },
  { p: 'suitcase', ok: (e) => e.flags.numLock, run: () => [{ op: 'set', target: 'suitcase', value: { code: SUITCASE_CODE } }], m: '6 Kugeln, 4 Scheiben, 5 Sternentürchen – 645!' },
];
export function escapeAuto(e, now) {
  if (!e.started || e.solvedAt) return { error: 'Gerade nicht möglich' };
  const st = AUTO.find((x) => !x.ok(e)); if (!st) return { error: 'Alles gelöst' };
  let fx = ''; for (const a of st.run()) { const r = escapeAct(e, a, now); if (r.error) return r; if (r.fx) fx = r.fx; }
  st.after?.(e); e.auto = { p: st.p, n: (e.auto?.n || 0) + 1 }; e.hint = { riddle: -1, level: 0 }; if (!e.solvedAt) say(e, st.m); return { fx };
}

// Selbsttest: Gibt es eine Lösung ohne Sackgasse? (wird im Test-Skript aufgerufen)
export function solvePath() {
  return [
    { target: 'book', op: 'look' }, { target: 'clock', op: 'set', value: { h: 10, m: 45 } }, { target: 'drawer', op: 'use', item: 'key' },
    ...[0, 1, 2, 3].map((i) => ({ target: 'candle', op: 'use', item: 'matches', value: i })), { target: 'candle', op: 'use', item: 'lens', value: 2 },
    { target: 'chest', op: 'set', value: '7319' }, { target: 'musicbox', op: 'use', item: 'crank' },
    ...MELODY.map((b) => ({ target: 'bell', op: 'use', value: b })), { target: 'ball', op: 'set', value: 0 },
    { op: 'combine', item: 'map1', value: 'map2' }, { target: 'brick', op: 'use', value: '4,2' },
    { target: 'suitcase', op: 'use', item: 'star' }, { target: 'suitcase', op: 'set', value: { symbols: [0, 1, 2, 3] } }, { target: 'suitcase', op: 'set', value: { code: '645' } },
  ];
}
