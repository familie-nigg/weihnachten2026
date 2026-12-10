// CHRISTMAS EXPERIENCE 2026 – Standardinhalte (alles im Host-Bereich bearbeitbar)
// Schweizer Rechtschreibung: kein «ß».

export const PARTICIPANTS = ['Mama', 'Papa', 'Joel', 'Levin', 'Timon', 'Micha'];

export const PROGRAM = [
  { type: 'intro',    title: 'Weihnachtsintro',               subtitle: 'Willkommen zu einem Abend voller Wunder', time: '17:30', auto: true,  music: null },
  { type: 'missions', title: 'Geheime Familien-Missionen',    subtitle: 'Jeder erhält einen streng geheimen Auftrag', time: '17:35', auto: false, music: 'celebration' },
  { type: 'netflix',  title: 'Weihnachtsfilm',                subtitle: 'Popcorn bereit – der Film beginnt', time: '17:45', auto: false, music: null },
  { type: 'apero',    title: 'Apéro',                         subtitle: 'Anstossen, plaudern, geniessen', time: '19:30', auto: false, music: 'modern' },
  { type: 'fondue',   title: 'Fondue Chinoise',               subtitle: 'En Guete', time: '20:00', auto: false, music: 'dinner' },
  { type: 'songs',    title: 'Weihnachtslieder',              subtitle: 'Wir singen gemeinsam', time: '21:00', auto: false, music: null },
  { type: 'book',     title: 'Die Weihnachtsgeschichte',      subtitle: 'Aus unserem Buch vorgelesen', time: '21:20', auto: false, music: 'christian' },
  { type: 'prayer',   title: 'Gemeinsames Gebet',             subtitle: 'Einen Moment der Stille', time: '21:35', auto: false, music: null },
  { type: 'film',     title: 'CHRISTMAS: 23:59',              subtitle: 'Das Geheimnis der Weihnachtsnacht', time: '21:45', auto: true, music: null },
  { type: 'dessert',  title: 'Dessert',                       subtitle: 'Süsses und gemütliches Zusammensitzen', time: '22:20', auto: false, music: 'classics' },
  { type: 'gameshow', title: 'Die grosse Familien-Spielshow', subtitle: 'Wer holt sich die goldene Trophäe?', time: '22:50', auto: false, music: 'celebration' },
  { type: 'escape',   title: 'Weihnachts-Escape-Room',        subtitle: 'Rettet die Weihnachtsnacht', time: '23:30', auto: false, music: null },
  { type: 'reveal',   title: 'Die Missionen – Auflösung',     subtitle: 'Wer hat seinen Auftrag erfüllt?', time: '23:55', auto: false, music: 'celebration' },
  { type: 'gifts',    title: 'GROSSE BESCHERUNG',             subtitle: 'Frohe Weihnachten', time: '00:00', auto: false, music: 'celebration' },
];

export const MUSIC_CATEGORIES = [
  { id: 'classics',    name: 'Christmas Classics' },
  { id: 'christian',   name: 'Christian Christmas' },
  { id: 'modern',      name: 'Modern Christmas' },
  { id: 'dinner',      name: 'Christmas Dinner' },
  { id: 'celebration', name: 'Christmas Celebration' },
];

// Netflix: Links führen zur offiziellen Netflix-Suche. Alles Netflix-Originale (in der Schweiz im Angebot, Stand Dez. 2026) – kurz vorher trotzdem prüfen.
export const FILMS = [
  { title: 'The Christmas Chronicles', desc: 'Zwei Geschwister wollen den Weihnachtsmann filmen – und landen mitten in einem rasanten Abenteuer, um Weihnachten zu retten.', duration: 'ca. 104 Min.', url: 'https://www.netflix.com/search?q=The%20Christmas%20Chronicles', cover: '', hue: 0 },
  { title: 'The Christmas Chronicles 2', desc: 'Kate reist zum Nordpol, wo ein mysteriöser Unruhestifter Weihnachten für immer zerstören will.', duration: 'ca. 112 Min.', url: 'https://www.netflix.com/search?q=The%20Christmas%20Chronicles%202', cover: '', hue: 200 },
  { title: 'Die Familie Claus', desc: 'Jules mag Weihnachten nicht mehr – bis er im Spielzeugladen seiner Oma entdeckt, dass seine Familie ein grosses Geheimnis hütet. Netflix-Original.', duration: 'ca. 98 Min.', url: 'https://www.netflix.com/search?q=Die%20Familie%20Claus', cover: '', hue: 340 },
  { title: 'Klaus', desc: 'Ein verwöhnter Postbote und ein zurückgezogener Spielzeugmacher entdecken, wie kleine Gesten der Freundlichkeit eine ganze Stadt verändern.', duration: 'ca. 97 Min.', url: 'https://www.netflix.com/search?q=Klaus', cover: '', hue: 30 },
  { title: 'Jingle Jangle Journey', desc: 'Ein genialer Spielzeugmacher, seine Enkelin und eine magische Erfindung – ein farbenprächtiges Weihnachtsmusical.', duration: 'ca. 119 Min.', url: 'https://www.netflix.com/search?q=Jingle%20Jangle', cover: '', hue: 140 },
];

// Gemeinfreie Liedtexte. Zeitmarken (cues) = Sekunden in der jeweiligen Instrumentalaufnahme pro Zeile.
// Leere cues bedeuten: Synchronisation noch NICHT erstellt (wird im Vorbereitungsmodus angezeigt).
const v = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
export const SONGS = [
  {
    title: 'O du fröhliche', scene: 'bells', credit: 'Text: Johannes Daniel Falk (1816) / Heinrich Holzschuher',
    verses: [
      v(`O du fröhliche, o du selige,
        gnadenbringende Weihnachtszeit!
        Welt ging verloren, Christ ist geboren:
        Freue, freue dich, o Christenheit!`),
      v(`O du fröhliche, o du selige,
        gnadenbringende Weihnachtszeit!
        Christ ist erschienen, uns zu versühnen:
        Freue, freue dich, o Christenheit!`),
      v(`O du fröhliche, o du selige,
        gnadenbringende Weihnachtszeit!
        Himmlische Heere jauchzen dir Ehre:
        Freue, freue dich, o Christenheit!`),
    ], audio: '', cues: [],
  },
  {
    title: 'Ihr Kinderlein kommet', scene: 'nativity', credit: 'Text: Christoph von Schmid (1798)',
    verses: [
      v(`Ihr Kinderlein, kommet, o kommet doch all!
        Zur Krippe her kommet in Bethlehems Stall
        und seht, was in dieser hochheiligen Nacht
        der Vater im Himmel für Freude uns macht.`),
      v(`O seht in der Krippe im nächtlichen Stall,
        seht hier bei des Lichtleins hellglänzendem Strahl
        in reinlichen Windeln das himmlische Kind,
        viel schöner und holder, als Engel es sind.`),
      v(`Da liegt es, ihr Kinder, auf Heu und auf Stroh;
        Maria und Joseph betrachten es froh;
        die redlichen Hirten knien betend davor,
        hoch oben schwebt jubelnd der Engelein Chor.`),
      v(`O beugt wie die Hirten anbetend die Knie,
        erhebet die Händlein und danket wie sie!
        Stimmt freudig, ihr Kinder, wer sollt sich nicht freun,
        stimmt freudig zum Jubel der Engel mit ein!`),
    ], audio: '', cues: [],
  },
  {
    title: 'Kommet, ihr Hirten', scene: 'shepherds', credit: 'Text: Carl Riedel (1870)',
    verses: [
      v(`Kommet, ihr Hirten, ihr Männer und Fraun,
        kommet, das liebliche Kindlein zu schaun,
        Christus, der Herr, ist heute geboren,
        den Gott zum Heiland euch hat erkoren.
        Fürchtet euch nicht!`),
      v(`Lasset uns sehen in Bethlehems Stall,
        was uns verheissen der himmlische Schall;
        was wir dort finden, lasset uns künden,
        lasset uns preisen in frommen Weisen:
        Halleluja!`),
      v(`Wahrlich, die Engel verkündigen heut
        Bethlehems Hirtenvolk gar grosse Freud:
        Nun soll es werden Friede auf Erden,
        den Menschen allen ein Wohlgefallen:
        Ehre sei Gott!`),
    ], audio: '', cues: [],
  },
  {
    title: 'Stille Nacht, heilige Nacht', scene: 'chapel', credit: 'Text: Joseph Mohr (1818)',
    verses: [
      v(`Stille Nacht, heilige Nacht!
        Alles schläft, einsam wacht
        nur das traute hochheilige Paar.
        Holder Knabe im lockigen Haar,
        schlaf in himmlischer Ruh,
        schlaf in himmlischer Ruh!`),
      v(`Stille Nacht, heilige Nacht!
        Hirten erst kundgemacht,
        durch der Engel Halleluja
        tönt es laut von fern und nah:
        Christ, der Retter, ist da!
        Christ, der Retter, ist da!`),
      v(`Stille Nacht, heilige Nacht!
        Gottes Sohn, o wie lacht
        Lieb aus deinem göttlichen Mund,
        da uns schlägt die rettende Stund,
        Christ, in deiner Geburt!
        Christ, in deiner Geburt!`),
    ], audio: '', cues: [],
  },
];

export const MISSIONS = [
  'Bringe Papa dazu, das Wort «wunderbar» zu sagen – ohne dass er es merkt.',
  'Sorge dafür, dass Mama heute Abend dreimal lacht, und zähle mit.',
  'Mache drei Personen ein ehrliches Kompliment – unauffällig verteilt über den Abend.',
  'Bring jemanden dazu, dir ein Getränk zu holen, ohne direkt darum zu bitten.',
  'Erzähle beim Essen eine lustige Erinnerung aus 2026 – mit einem Detail, das niemand kennt.',
  'Sorge dafür, dass beim Fondue jemand das Wort «Schnee» sagt.',
  'Verstecke unbemerkt einen kleinen Gegenstand bei jemand anderem und lass ihn bis zur Auflösung dort.',
  'Bringe die ganze Familie dazu, gleichzeitig zu lachen.',
  'Sage dreimal im Laufe des Abends «Das ist ja wie im Film!».',
  'Bedanke dich bei jedem Familienmitglied für etwas Konkretes aus diesem Jahr.',
  'Schaffe es, dass jemand dich beim Spielabend um einen Tipp bittet.',
  'Summe unauffällig ein Weihnachtslied, bis jemand mitsummt.',
];

export const GAME_ROUNDS = [
  { type: 'quiz', title: 'Weihnachtsquiz', questions: [
    { q: 'In welcher Stadt wurde Jesus nach der Bibel geboren?', options: ['Nazareth', 'Bethlehem', 'Jerusalem', 'Kapernaum'], correct: 1, points: 100 },
    { q: 'Wie viele Geschenke brachten die Weisen aus dem Morgenland?', options: ['Zwei', 'Drei', 'Vier', 'Sieben'], correct: 1, points: 100 },
    { q: 'Aus welchem Land stammt das Lied «Stille Nacht»?', options: ['Deutschland', 'Schweiz', 'Österreich', 'Italien'], correct: 2, points: 150 },
    { q: 'Welches Fleisch ist beim Fondue Chinoise der Klassiker?', options: ['Rindfleisch', 'Lachs', 'Wild', 'Lamm'], correct: 0, points: 100 },
    { q: 'Was bedeutet «Advent»?', options: ['Erwartung', 'Ankunft', 'Licht', 'Freude'], correct: 1, points: 150 },
  ] },
  { type: 'estimate', title: 'Schätzfragen', questions: [
    { q: 'Wie hoch ist der Weihnachtsbaum auf dem Petersplatz in Rom 2026 ungefähr (Meter)? – Wert im Host-Bereich anpassen', answer: 30, unit: 'm', points: 200 },
    { q: 'Wie viele Minuten dauert unser ganzer Weihnachtsabend heute (Schätzung)?', answer: 420, unit: 'Min.', points: 200 },
    { q: 'Wie viele Lichter hat unser Christbaum?', answer: 200, unit: 'Lichter', points: 200 },
  ] },
  { type: 'buzzer', title: 'Buzzer-Runde', questions: [
    { q: 'Nennt ein Rentier des Weihnachtsmanns!', points: 100 },
    { q: 'Summt die ersten Töne von «O du fröhliche»!', points: 100 },
    { q: 'Nennt drei Dinge, die zu einem Fondue Chinoise gehören!', points: 150 },
  ] },
  { type: 'taboo', title: 'Geheime Tabu-Karten', questions: [
    { q: 'Christbaum', taboo: ['Baum', 'Weihnachten', 'Kugeln', 'grün', 'Tanne'], points: 150 },
    { q: 'Krippe', taboo: ['Jesus', 'Stall', 'Maria', 'Josef', 'Heu'], points: 150 },
    { q: 'Schneemann', taboo: ['Schnee', 'Karotte', 'Winter', 'kalt', 'bauen'], points: 150 },
    { q: 'Fondue', taboo: ['Käse', 'Gabel', 'Caquelon', 'Brot', 'Schweiz'], points: 150 },
  ] },
];

export const ESCAPE = {
  intro: 'Die Weihnachtsuhr ist stehen geblieben. Nur wer fünf Rätsel löst, bringt die Zeit zurück. Ihr habt alle Zeit der Welt – aber Weihnachten wartet.',
  riddles: [
    { title: 'Das Rätsel der Kerzen', text: 'An jedem Adventssonntag wird eine Kerze mehr entzündet. Wie viele Kerzen haben insgesamt gebrannt, wenn man alle vier Sonntage zusammenzählt (1+2+3+4)?', answer: '10', hint: 'Zählt einfach 1 + 2 + 3 + 4 zusammen.' },
    { title: 'Der Stern von Bethlehem', text: 'Ich führte Weise durch die Nacht, über einem Stall hab ich gewacht. Was bin ich? (ein Wort)', answer: 'STERN', hint: 'Er steht ganz oben auf dem Christbaum.' },
    { title: 'Das Uhrwerk', text: 'Die Uhr zeigt 23:59. Wie viele Minuten fehlen noch bis zum Weihnachtstag des nächsten Jahres, wenn sie jetzt um genau 1 Minute weiterspringt? Tipp: Die Antwort ist kleiner als 2.', answer: '0', hint: 'Nach einer Minute ist es 00:00.' },
    { title: 'Das Geheimversteck', text: 'Sucht in der Wohnstube! Der Gastgeber hat einen Zettel mit einer Zahl versteckt – dort, wo heute Abend die Geschenke liegen.', answer: '2026', hint: 'Schaut unter dem Christbaum nach.' },
    { title: 'Das letzte Wort', text: 'Nehmt von jedem Wort den ersten Buchstaben: Licht – Innigkeit – Ehre – Barmherzigkeit – Engel.', answer: 'LIEBE', hint: 'Fünf Buchstaben – das Wichtigste an Weihnachten.' },
  ],
  outro: 'Die Zeiger bewegen sich wieder. Ihr habt die Weihnachtsnacht gerettet – gemeinsam.',
};

export const BOOK = {
  title: 'Unser Weihnachtsbuch',
  pages: [
    { title: 'Es war einmal …', text: 'Wir lesen gemeinsam aus unserem Weihnachtsbuch. (Titel und Seiten in der Regie unter «Inhalte» anpassen.)', image: '' },
    { title: 'Kapitel 1', text: '', image: '' },
    { title: 'Kapitel 2', text: '', image: '' },
    { title: 'Kapitel 3', text: '', image: '' },
  ],
};

export const PRAYER = {
  verse: 'Denn uns ist ein Kind geboren, ein Sohn ist uns gegeben.',
  ref: 'Jesaja 9,5',
};

export const REVIEW = {
  opening: '2026 – Ein Jahr voller Erinnerungen.',
  closing: 'Danke für dieses Jahr. Danke, dass wir einander haben.',
  video: '',
  items: [], // { src, caption, season }
};

export const INTRO = {
  video: '',
  welcome: 'Liebe Familie Nigg. Willkommen zu einem ganz besonderen Weihnachtsabend. Heute geht es um Freude, Abenteuer, Erinnerungen und vor allem darum, dass wir gemeinsam Weihnachten feiern dürfen. Ein Abend voller Überraschungen wartet auf euch. Frohe Weihnachten!',
};

// Gemeinfreie Weihnachtsaufnahmen (US-Militärorchester, Wikimedia Commons) – Dateien in media/music/<kategorie>/
export const LIBRARY = [
 {
  "id": "m-carol-of-the-bells",
  "title": "Carol of the Bells",
  "artist": "U.S. Air Force Band of the Rockies",
  "cat": "classics",
  "src": "music/classics/carol-of-the-bells.mp3"
 },
 {
  "id": "m-o-christmas-tree",
  "title": "O Christmas Tree",
  "artist": "Airmen of Note",
  "cat": "classics",
  "src": "music/classics/o-christmas-tree.mp3"
 },
 {
  "id": "m-joy-to-the-world",
  "title": "Joy to the World",
  "artist": "The Diplomats",
  "cat": "classics",
  "src": "music/classics/joy-to-the-world.mp3"
 },
 {
  "id": "m-the-first-noel",
  "title": "The First Noel",
  "artist": "U.S. Air Force Band of Mid-America",
  "cat": "classics",
  "src": "music/classics/the-first-noel.mp3"
 },
 {
  "id": "m-we-wish-you",
  "title": "We Wish You a Merry Christmas",
  "artist": "U.S. Air Force Band of Mid-America",
  "cat": "classics",
  "src": "music/classics/we-wish-you.mp3"
 },
 {
  "id": "m-o-holy-night",
  "title": "O Holy Night",
  "artist": "U.S. Air Force Heritage of America Band",
  "cat": "christian",
  "src": "music/christian/o-holy-night.mp3"
 },
 {
  "id": "m-silent-nights",
  "title": "Silent Nights",
  "artist": "U.S. Air Force Band of the Rockies",
  "cat": "christian",
  "src": "music/christian/silent-nights.mp3"
 },
 {
  "id": "m-o-come-emmanuel",
  "title": "O Come, O Come Emmanuel",
  "artist": "U.S. Army Band",
  "cat": "christian",
  "src": "music/christian/o-come-emmanuel.mp3"
 },
 {
  "id": "m-lo-how-a-rose",
  "title": "Lo, How a Rose",
  "artist": "U.S. Army Band",
  "cat": "christian",
  "src": "music/christian/lo-how-a-rose.mp3"
 },
 {
  "id": "m-midnight-clear",
  "title": "It Came Upon the Midnight Clear",
  "artist": "The Diplomats",
  "cat": "christian",
  "src": "music/christian/midnight-clear.mp3"
 },
 {
  "id": "m-bleak-midwinter",
  "title": "In the Bleak Midwinter",
  "artist": "Stellar Brass",
  "cat": "dinner",
  "src": "music/dinner/bleak-midwinter.mp3"
 },
 {
  "id": "m-bells-of-speyer",
  "title": "The Merry Bells of Speyer",
  "artist": "Stellar Brass",
  "cat": "dinner",
  "src": "music/dinner/bells-of-speyer.mp3"
 },
 {
  "id": "m-winter",
  "title": "Winter",
  "artist": "U.S. Air Force Band",
  "cat": "dinner",
  "src": "music/dinner/winter.mp3"
 },
 {
  "id": "m-good-king-wenceslas",
  "title": "Good King Wenceslas",
  "artist": "Airmen of Note",
  "cat": "modern",
  "src": "music/modern/good-king-wenceslas.mp3"
 },
 {
  "id": "m-christmas-back-home",
  "title": "Christmas Back Home",
  "artist": "Wild Blue Country",
  "cat": "modern",
  "src": "music/modern/christmas-back-home.mp3"
 },
 {
  "id": "m-christmas-overture",
  "title": "Christmas Overture",
  "artist": "U.S. Air Force Heartland of America Band",
  "cat": "celebration",
  "src": "music/celebration/christmas-overture.mp3"
 },
 {
  "id": "m-ring-the-bells",
  "title": "Ring the Bells",
  "artist": "U.S. Air Force Band of Mid-America",
  "cat": "celebration",
  "src": "music/celebration/ring-the-bells.mp3"
 }
];

// Instrumental-Aufnahmen zum Mitsingen (Wikimedia Commons) mit automatisch ermittelten Zeitmarken je Zeile
const SONG_MEDIA = {"O du fröhliche": {"audio": "songs/o-du-froehliche.mp3", "cues": [45.8, 55.6, 65.4, 75.2, 85.2, 95.5, 105.8, 116.0, 126.5, 136.8, 147.0, 157.2], "audioCredit": "Orgel: Aurel von Bismarck (Freie Kirchenmusik, CC BY-SA 4.0)"}, "Ihr Kinderlein kommet": {"audio": "songs/ihr-kinderlein.mp3", "cues": [33.2, 39.4, 45.6, 51.8, 58.2, 64.4, 70.6, 76.8, 83.2, 89.4, 95.6, 101.8, 108.2, 114.4, 120.6, 126.8], "audioCredit": "Orgel (holzgedackt), Wikimedia Commons"}, "Kommet, ihr Hirten": {"audio": "songs/kommet-ihr-hirten-3x.mp3", "cues": [1.7, 9.1, 16.5, 23.8, 31.2, 41.5, 48.9, 56.3, 63.6, 71.0, 81.3, 88.7, 96.1, 103.4, 110.8], "audioCredit": "Orgel: Matthias Roth (Wikimedia Commons)"}, "Stille Nacht, heilige Nacht": {"audio": "songs/stille-nacht.mp3", "cues": [40.0, 48.9, 57.8, 66.8, 75.7, 84.6, 94.0, 102.6, 111.2, 119.8, 128.3, 136.9, 146.0, 156.0, 166.0, 176.0, 186.0, 196.0], "audioCredit": "Orgel: Aurel von Bismarck (Freie Kirchenmusik, CC BY-SA 4.0)"}};
SONGS.forEach((x) => Object.assign(x, SONG_MEDIA[x.title] || {}));
