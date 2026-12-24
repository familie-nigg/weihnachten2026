// CHRISTMAS EXPERIENCE 2026 – Standardinhalte (alles im Host-Bereich bearbeitbar)
// Schweizer Rechtschreibung: kein «ß».

export const PARTICIPANTS = ['Mama', 'Papa', 'Joel', 'Levin', 'Timon', 'Micha'];

export const PROGRAM = [
  { type: 'intro',    title: 'Weihnachtsintro',               subtitle: 'Willkommen zu einem Abend voller Wunder', time: '17:30', auto: true,  music: null },
  { type: 'missions', title: 'Geheime Familien-Missionen',    subtitle: 'Jeder erhält einen streng geheimen Auftrag', time: '17:35', auto: false, music: 'celebration' },
  { type: 'netflix',  title: 'Filmzeit',                      subtitle: 'Jetzt schauen wir einen Film', time: '17:45', auto: false, music: null },
  { type: 'apero',    title: 'Apéro',                         subtitle: 'Anstossen, plaudern, geniessen', time: '19:30', auto: false, music: 'modern' },
  { type: 'fondue',   title: 'Fondue Chinoise',               subtitle: 'En Guete', time: '20:00', auto: false, music: 'dinner' },
  { type: 'songs',    title: 'Weihnachtslieder',              subtitle: 'Wir singen gemeinsam', time: '21:00', auto: false, music: null },
  { type: 'book',     title: 'Die Weihnachtsgeschichte',      subtitle: 'Aus unserem Buch vorgelesen', time: '21:20', auto: false, music: 'christian' },
  { type: 'prayer',   title: 'Gemeinsames Gebet',             subtitle: 'Einen Moment der Stille', time: '21:35', auto: false, music: null },
  { type: 'review',   title: 'Unser Jahr 2026',               subtitle: 'Ein Rückblick voller Erinnerungen', time: '21:40', auto: true, music: null },
  { type: 'film',     title: 'DAS LETZTE LICHT',              subtitle: 'Eine Nacht am Falkenhorn', time: '21:50', auto: true, music: null },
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

export const BOOK = { // Text und Bilder von Levin, wörtlich
  title: 'Der Platz am Weihnachtstisch',
  pages: [
    {"title": "Der Platz am Weihnachtstisch", "text": "Es war der 24. Dezember. Draussen fielen leise Schneeflocken vom Himmel. In den Fenstern der Häuser leuchteten Weihnachtssterne, und aus manchen Wohnzimmern hörte man Weihnachtsmusik.\nAuch bei Familie Berger war alles für den Heiligen Abend vorbereitet. Der Weihnachtsbaum war geschmückt, die Geschenke lagen bereit, und aus der Küche duftete es herrlich.\nDer elfjährige Noah sass auf dem Sofa und schaute auf sein Handy.\n«Mama, wann dürfen wir endlich die Geschenke öffnen?»", "image": "bg/buch_dorf.jpg", "plate": 1},
    {"title": "Der Platz am Weihnachtstisch", "text": "«Nach dem Essen und der Weihnachtsgeschichte», antwortete seine Mutter.\n«Wie jedes Jahr», murmelte Noah.\nSeine ältere Schwester Emma war damit beschäftigt, den Weihnachtsbaum zu fotografieren. Papa stand in der Küche, und die Grossmutter zündete die Kerzen an.\nEigentlich war alles perfekt.\nDoch dann geschah etwas, das niemand erwartet hatte.", "image": "bg/buch_fenster.jpg", "cont": 1},
    {"title": "Eine unerwartete Begegnung", "text": "«Oh nein!», rief Mama plötzlich. «Ich habe das Brot vergessen!»\nNoah erklärte sich bereit, noch schnell zum kleinen Laden an der Strassenecke zu gehen.\nEr zog seine Winterjacke an, steckte die Kopfhörer in die Ohren und machte sich auf den Weg.\nVor dem Laden bemerkte er einen älteren Mann, der alleine auf einer Bank sass.\nEr trug eine graue Mütze und hielt eine kleine Einkaufstasche in der Hand.", "image": "bg/buch_bank.jpg", "plate": 1},
    {"title": "Eine unerwartete Begegnung", "text": "Noah kannte ihn vom Sehen. Er wohnte ein paar Häuser weiter. Herr Keller hiess er, glaubte Noah.\n«Frohe Weihnachten!», sagte Noah im Vorbeigehen.\nDer Mann lächelte schwach.\n«Danke, mein Junge. Dir auch.»\nNoah ging weiter. Doch irgendetwas an diesem Lächeln beschäftigte ihn. Es sah nicht wirklich fröhlich aus.", "image": "bg/buch_noah.jpg", "cont": 1},
    {"title": "Eine unerwartete Begegnung", "text": "Als er mit dem Brot aus dem Laden kam, sass Herr Keller immer noch auf der Bank.\nNoah nahm seine Kopfhörer heraus.\n«Feiern Sie heute auch Weihnachten?», fragte er.\nDer alte Mann schwieg einen Moment.\n«Weisst du, früher haben meine Frau und ich immer zusammen gefeiert. Aber sie ist vor einiger Zeit gestorben. Meine Kinder wohnen weit weg. Heute werde ich wohl etwas fernsehen und früh ins Bett gehen.»", "image": "bg/buch_keller.jpg", "cont": 1},
    {"title": "Eine unerwartete Begegnung", "text": "«Ganz alleine?», fragte Noah.\nHerr Keller nickte.\n«Man gewöhnt sich an vieles. Aber an Weihnachten ist es manchmal ein bisschen schwieriger.»\nNoah wusste nicht, was er darauf antworten sollte.\nEr verabschiedete sich und ging nach Hause.\nDoch auf dem ganzen Heimweg musste er an den alten Mann denken.", "image": "bg/buch_laterne.jpg", "cont": 1},
    {"title": "Was würde Jesus tun?", "text": "Als Noah nach Hause kam, waren alle bester Laune. Papa hatte Weihnachtsmusik eingeschaltet, und Emma verteilte die Geschenke unter dem Baum.\nAber Noah war ungewöhnlich still.\n«Was ist denn mit dir los?», fragte Mama.\nNoah erzählte von Herrn Keller.\n«Er sitzt ganz alleine dort draussen. Und wir haben hier so viel Essen, so viele Geschenke und sind alle zusammen. Irgendwie finde ich das unfair.»", "image": "bg/buch_fenster.jpg"},
    {"title": "Was würde Jesus tun?", "text": "Mama setzte sich neben ihn.\n«Das ist traurig», sagte sie.\n«Könnten wir ihn nicht zu uns einladen?», fragte Noah.\nPapa schaute aus der Küche.\n«Heute? An Heiligabend? Wir kennen ihn doch kaum.»\nAuch Emma war zunächst nicht begeistert.\n«Aber Weihnachten feiern wir doch immer nur mit unserer Familie!»", "image": "bg/buch_noah.jpg", "cont": 1},
    {"title": "Was würde Jesus tun?", "text": "Für einen Moment wurde es still.\nDann meldete sich die Grossmutter zu Wort.\n«Wisst ihr eigentlich noch, was damals an Weihnachten in Bethlehem geschah?»\n«Natürlich», sagte Emma. «Jesus wurde geboren.»\n«Genau. Und Maria und Josef suchten einen Platz, an dem sie bleiben konnten. Aber sie fanden keinen Platz in der Herberge.»\nDie Grossmutter zeigte auf die kleine Weihnachtskrippe unter dem Baum.", "image": "bg/buch_krippe.jpg", "plate": 1, "cont": 1},
    {"title": "Was würde Jesus tun?", "text": "«Gott kam als kleines, hilfloses Kind auf diese Welt. Nicht in einen prächtigen Palast, sondern unter ganz einfachen Umständen. Damit zeigte er uns, dass seine Liebe allen Menschen gilt.»\nNoah schaute auf die Krippe.\n«Meinst du, Jesus würde Herrn Keller einladen?»\nDie Grossmutter lächelte.\n«Was denkst du denn?»\nNoah musste nicht lange überlegen.", "image": "bg/buch_krippe.jpg", "plate": 1, "cont": 1},
    {"title": "Ein zusätzlicher Stuhl", "text": "Wenig später standen Noah und sein Papa vor der Wohnungstür von Herrn Keller.\nNoah klingelte.\nAls sich die Tür öffnete, schaute der alte Mann überrascht.\n«Habe ich etwas vergessen?»\n«Nein», sagte Noah. «Aber wir haben noch einen Platz an unserem Weihnachtstisch. Und wir würden uns freuen, wenn Sie heute mit uns feiern.»\nHerr Keller sagte zunächst nichts.", "image": "bg/buch_tuer.jpg", "plate": 1},
    {"title": "Ein zusätzlicher Stuhl", "text": "Dann wurden seine Augen feucht.\n«Aber ich möchte euch doch nicht stören.»\n«Sie stören nicht», antwortete Papa. «Sie sind herzlich willkommen.»\nEine Viertelstunde später klingelte es bei Familie Berger.\nHerr Keller stand vor der Tür. In seinen Händen hielt er eine kleine Schachtel Pralinen.\n«Ich konnte doch nicht mit leeren Händen kommen», sagte er etwas verlegen.", "image": "bg/buch_willkommen.jpg", "cont": 1},
    {"title": "Ein zusätzlicher Stuhl", "text": "Mama begrüsste ihn herzlich, Emma holte einen zusätzlichen Stuhl, und Noah zeigte ihm den Weihnachtsbaum.\nAnfangs war Herr Keller noch etwas zurückhaltend. Doch schon bald erzählte er Geschichten aus seiner Kindheit. Davon, wie Weihnachten früher gewesen war, wie er seine Frau kennengelernt hatte und welche Streiche er als Junge gespielt hatte.\nBei einer Geschichte musste sogar Emma so sehr lachen, dass ihr die Tränen kamen.\nSie legte ihr Handy zur Seite.", "image": "bg/buch_lachen.jpg", "cont": 1},
    {"title": "Ein zusätzlicher Stuhl", "text": "Die Familie ass, lachte und sang gemeinsam Weihnachtslieder.\nUnd niemand bemerkte, dass es inzwischen viel später geworden war als ursprünglich geplant.", "image": "bg/buch_kinder.jpg", "cont": 1},
    {"title": "Das wertvollste Geschenk", "text": "Nach dem Essen holte Papa die Bibel hervor und las die Weihnachtsgeschichte vor.\nAlle hörten aufmerksam zu.\nAls er fertig war, sagte Herr Keller leise:\n«Wisst ihr, heute Morgen habe ich gebetet. Ich habe Gott gesagt, dass ich mich vor diesem Abend fürchte. Ich habe ihn gebeten, mir zu zeigen, dass er mich nicht vergessen hat.»\nEr schaute zu Noah.\n«Und dann bist du gekommen.»", "image": "bg/buch_tisch.jpg", "plate": 1},
    {"title": "Das wertvollste Geschenk", "text": "Noah wurde ein bisschen verlegen.\n«Ich habe doch gar nichts Besonderes gemacht.»\n«Doch», antwortete Herr Keller. «Du hast mich gesehen.»\nDiese Worte blieben Noah im Herzen.\nEr hatte Herrn Keller kein teures Geschenk gekauft. Er hatte ihm nichts Aussergewöhnliches versprochen. Er hatte einfach angehalten, zugehört und ihn eingeladen.\nUnd genau das hatte für diesen Menschen einen grossen Unterschied gemacht.", "image": "bg/buch_noah.jpg", "cont": 1},
    {"title": "Das wertvollste Geschenk", "text": "Später wurden die Geschenke geöffnet. Noah bekam etwas, das er sich schon lange gewünscht hatte. Er freute sich riesig darüber.\nDoch als Mama ihn am Ende des Abends fragte, was für ihn das Schönste an diesem Weihnachten gewesen sei, zeigte er nicht auf seine Geschenke.\nEr zeigte auf den zusätzlichen Stuhl am Weihnachtstisch.\n«Das da», sagte er.", "image": "bg/buch_kerzen.jpg", "cont": 1},
    {"title": "Weihnachten geht weiter", "text": "Als Noah später in seinem Bett lag, dachte er noch einmal über alles nach.\nVielleicht musste man gar keine grossen Wunder vollbringen, um Gottes Liebe weiterzugeben.\nVielleicht begann es damit, jemanden wahrzunehmen, den andere übersahen.\nMit einem freundlichen Wort.\nMit einer Umarmung.\nMit einer Entschuldigung.\nMit einem Besuch.\nOder einfach mit einem zusätzlichen Stuhl am Tisch.", "image": "bg/buch_dorf.jpg", "plate": 1},
    {"title": "Weihnachten geht weiter", "text": "Noah faltete seine Hände und betete:\n«Lieber Jesus, danke, dass du auf diese Welt gekommen bist. Danke, dass du uns liebst. Hilf mir, auch nach Weihnachten die Menschen zu sehen, die mich brauchen. Und hilf mir, deine Liebe weiterzugeben. Amen.»\nDraussen fiel noch immer leise der Schnee.\nUnd während in vielen Häusern langsam die Weihnachtslichter erloschen, war an diesem Abend in einem Herzen ein neues Licht aufgegangen.\nEin Licht, das auch nach Weihnachten weiterleuchten sollte.", "image": "bg/buch_laterne.jpg", "cont": 1},
    {"title": "Die christliche Botschaft", "text": "Jesus sagt in Matthäus 25,40:\nWas ihr einem meiner geringsten Brüder getan habt, das habt ihr mir getan.\nWeihnachten bedeutet, dass Gott uns Menschen nahekommt. Er liebt uns nicht, weil wir perfekt sind oder etwas Besonderes leisten, sondern weil wir seine geliebten Kinder sind. Und diese Liebe dürfen wir an andere weitergeben.", "image": "bg/buch_krippe.jpg", "plate": 1},
    {"title": "Drei Fragen für eure Familie", "text": "Vielleicht könnt ihr nach dem Vorlesen noch kurz gemeinsam darüber sprechen:\n1 Wer in unserem Umfeld könnte gerade etwas Liebe, Zeit oder Aufmerksamkeit gebrauchen?\n2 Was können wir anderen schenken, das kein Geld kostet?\n3 Wie können wir die Liebe von Jesus auch im neuen Jahr im Alltag sichtbar machen?", "image": "bg/buch_kinder.jpg"},
    {"title": "Ein gemeinsames Abschlussgebet", "text": "Lieber himmlischer Vater, wir danken dir für Weihnachten und für das grösste Geschenk, das du uns gemacht hast: deinen Sohn Jesus Christus.\nDanke für unsere Familie, für die gemeinsame Zeit und für all die schönen Momente, die wir miteinander erleben dürfen.\nSchenke uns offene Augen für Menschen, die einsam sind, offene Ohren für Menschen, die jemanden zum Reden brauchen, und offene Herzen für Menschen, die deine Liebe besonders nötig haben.", "image": "bg/buch_krippe.jpg", "plate": 1},
    {"title": "Ein gemeinsames Abschlussgebet", "text": "Hilf uns, einander zu vergeben, füreinander da zu sein und dankbar zu bleiben für das, was wir haben.\nLass dein Licht durch uns leuchten, nicht nur heute an Weihnachten, sondern an jedem einzelnen Tag.\nAmen.", "image": "bg/buch_laterne.jpg", "cont": 1},
  ],
};

export const PRAYER = {
  verse: 'Denn uns ist ein Kind geboren, ein Sohn ist uns gegeben.',
  ref: 'Jesaja 9,5',
};

export const REVIEW = {
  opening: '2026 – Ein Jahr voller Erinnerungen.',
  closing: 'Danke für dieses Jahr. Danke, dass wir einander haben.',
  video: 'film/rueckblick.mp4', // entsteht mit tools/rueckblick.py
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

// Texte der fertigen Moderator-Aufnahmen (für die Untertitel)
export const MOD_TEXTS = {"item_review": "Und jetzt lehnt euch zurück. Ein ganzes Jahr, voller Lachen, Abenteuer und kleiner Wunder. Das war unser Jahr zweitausendsechsundzwanzig!", "film_vote": "Und jetzt entscheidet ihr! Nehmt eure Handys und stimmt ab.", "welcome": "Meine Damen und Herren … liebe Familie Nigg! Herzlich willkommen zur Christmas Experience zweitausendsechsundzwanzig! Heute Abend erwarten euch geheime Missionen, eine gigantische Spielshow, ein Escape-Room, ein Film, in dem IHR entscheidet – und eine Bescherung, wie ihr sie noch nie erlebt habt. Lehnt euch zurück … oder besser: macht euch bereit. Die Show beginnt – jetzt!", "item_intro": "Licht aus. Spot an. Der Weihnachtsabend zweitausendsechsundzwanzig beginnt!", "item_missions": "Achtung, Agenten! Jeder von euch bekommt jetzt einen streng geheimen Auftrag aufs Handy. Niemand darf davon erfahren. Niemand! Erfüllt eure Mission – unauffällig, clever und mit einem Lächeln.", "item_netflix": "Popcorn bereit? Decken bereit? Dann ab aufs Sofa – jetzt läuft unser Weihnachtsfilm!", "item_apero": "Es ist Apéro-Zeit! Gläser hoch, Häppchen schnappen – und vergesst eure geheimen Missionen nicht!", "item_fondue": "Jetzt wird es heiss! Fondue Chinoise. Das Feuer brennt, die Bouillon dampft – und wer sein Fleisch verliert, wird ausgelacht. En Guete!", "item_book": "Jetzt wird es still. Wir schlagen das Buch auf und hören die schönste Geschichte der Welt.", "item_film": "Und jetzt … wird es spannend. Das letzte Licht. Ein Film, in dem ihr entscheidet, wie die Geschichte ausgeht. Haltet eure Handys bereit!", "item_dessert": "Zeit für Süsses! Holt euch das Dessert – ihr habt es euch verdient.", "item_gameshow": "Und jetzt … das grosse Highlight des Abends! Die Familien-Spielshow! Sechs Spiele, unendlich viel Ehre und eine goldene Trophäe. Wer wird heute Abend Champion? Handys raus – los geht's!", "item_escape": "Achtung, Achtung! Die Weihnachtsnacht ist in Gefahr! Ihr seid in einer verschlossenen Hütte gefangen. Nur wenn ihr alle Rätsel löst, ist Weihnachten gerettet. Die Uhr läuft!", "item_reveal": "Der Moment der Wahrheit! Wer hat seine geheime Mission erfüllt? Wer wurde ertappt? Jetzt kommt alles ans Licht!", "item_gifts": "Meine Damen und Herren – es ist so weit! Die grosse Bescherung! Das Glücksrad entscheidet, wer als Nächstes auspacken darf!", "item_songs": "Und jetzt wird es ganz besinnlich. Wir tauchen ein in unsere Liederzeit – vier wunderschöne Weihnachtslieder. Singt mit, so laut ihr wollt!", "item_prayer": "Wir werden still und danken gemeinsam für diesen Abend.", "round_family": "Spiel eins: das persönliche Familienquiz! Wie gut kennt ihr euch wirklich? Antwortet am Handy – die Mehrheit entscheidet!", "round_mil": "Wer wird Weihnachtsmillionär? Zehn Fragen, alle spielen mit, und jede richtige Antwort bringt euch näher an die Krone! Ob ihr richtig liegt, seht ihr auf eurem Handy.", "round_est": "Die grosse Schätz-Challenge! Niemand weiss es genau – aber wer am nächsten dran ist, räumt ab! Tippt eure Schätzung ins Handy.", "round_taboo": "Weihnachts-Tabu! Wer dran ist, stellt sich nach vorne und drückt auf Start. Sechzig Sekunden, so viele Begriffe wie möglich – aber Achtung, die verbotenen Wörter sind tabu!", "round_bible": "Das Buzzer-Bibelquiz! Wer zuerst den Buzzer drückt, muss die Antwort am Handy eintippen. Richtig gibt hundert Punkte – falsch oder zu langsam kostet fünfzig! Tippfehler sind egal. Seid ihr bereit?", "round_five": "Die Fünf-Sekunden-Challenge! Wer dran ist, drückt am Handy auf Start – dann erscheint die Aufgabe, und ihr habt nur fünf Sekunden. Die anderen entscheiden, ob es gereicht hat!", "mil_done": "Alle zehn Fragen sind geschafft! Wie viele Punkte ihr geholt habt, bleibt geheim – bis zur Siegerehrung!", "final_intro": "Trommelwirbel, bitte! Es ist Zeit für die Siegerehrung. Wer hat die Spielshow gewonnen? Wer holt sich die goldene Trophäe?", "final_winner": "Und die goldene Trophäe geht an … unsere Champions! Herzlichen Glückwunsch!", "final_winner_Mama": "Und die goldene Trophäe geht an … Mama! Applaus für unsere Siegerin!", "final_winner_Papa": "Und die goldene Trophäe geht an … Papa! Applaus für den Champion des Abends!", "final_winner_Joel": "Und die goldene Trophäe geht an … Joel! Applaus für den Champion des Abends!", "final_winner_Levin": "Und die goldene Trophäe geht an … Levin! Applaus für den Champion des Abends!", "final_winner_Timon": "Und die goldene Trophäe geht an … Timon! Applaus für den Champion des Abends!", "final_winner_Micha": "Und die goldene Trophäe geht an … Micha! Applaus für den Champion des Abends!", "esc_solved": "Unglaublich! Ihr habt es geschafft! Die Hütte ist offen – und Weihnachten ist gerettet!", "gift_Mama": "Mama! Das Rad hat entschieden – du bist dran! Frohe Weihnachten, Mama!", "gift_Papa": "Papa! Das Rad hat entschieden – du bist dran! Frohe Weihnachten, Papa!", "gift_Joel": "Joel! Das Rad hat entschieden – du bist dran! Frohe Weihnachten, Joel!", "gift_Levin": "Levin! Das Rad hat entschieden – du bist dran! Frohe Weihnachten, Levin!", "gift_Timon": "Timon! Das Rad hat entschieden – du bist dran! Frohe Weihnachten, Timon!", "gift_Micha": "Micha! Das Rad hat entschieden – du bist dran! Frohe Weihnachten, Micha!", "giftgroup_Die_Jungs": "Ein Geschenk für Joel, Levin, Timon und Micha! Jungs – packt es gemeinsam aus!", "giftgroup_Die_Eltern": "Ein Geschenk für Mami und Papi! Ihr zwei – ab nach vorne und gemeinsam auspacken!", "giftgroup_Ganze_Familie": "Ein Geschenk für die ganze Familie! Alle zusammen – reisst es auf!", "finale": "Was für ein Abend! Familie Nigg – danke für das Lachen, die Spannung und all die Liebe. Frohe Weihnachten! Und bis nächstes Jahr!", "milq_0": "Welche Farbe hat der Mantel des Samichlaus traditionell?", "milq_1": "Wie viele Tage hat der Dezember?", "milq_2": "Was hängt man traditionell an den Weihnachtsbaum?", "milq_3": "Welche Tiere ziehen den Schlitten des Weihnachtsmanns?", "milq_4": "An welchem Datum ist der Stephanstag?", "milq_5": "Was kommt am Samichlaustag traditionell in den Stiefel?", "milq_6": "Wie viele Kerzen hat ein klassischer Adventskranz?", "milq_7": "Welches Guetzli backt man in der Schweiz traditionell zu Weihnachten?", "milq_8": "Wie heisst der Begleiter des Samichlaus in der Schweiz?", "milq_9": "Was feiert man am 6. Januar?", "milq_10": "Wie heisst das Rentier mit der leuchtend roten Nase?", "milq_11": "Wie viele Kantone hat die Schweiz?", "milq_12": "Welcher Komponist schrieb das Ballett Der Nussknacker?", "milq_13": "In welchem Land entstand der Brauch des Adventskranzes?", "milq_14": "Was ist ein Grittibänz?", "milq_15": "In welcher Stadt wurde Jesus laut der Bibel geboren?", "milq_16": "Welche ist die bevölkerungsreichste Stadt der Schweiz?", "milq_17": "Wie viele Zacken hat ein Schneekristall typischerweise?", "milq_18": "Wer schrieb Eine Weihnachtsgeschichte (A Christmas Carol)?", "milq_19": "Wie heisst der geizige Hauptcharakter in Eine Weihnachtsgeschichte?", "milq_20": "In welchem Jahr wurde Stille Nacht zum ersten Mal gesungen?", "milq_21": "Wie heisst der höchste Berggipfel der Schweiz?", "milq_22": "Welche Stadt erhält jedes Jahr als Dank einen Weihnachtsbaum aus Oslo?", "milq_23": "Wie viele Knochen hat ein erwachsener Mensch ungefähr?", "milq_24": "Welcher Fluss fliesst durch Basel?", "milq_25": "Wie heisst das jüdische Lichterfest, das oft im Dezember gefeiert wird?", "milq_26": "Welches Gas nehmen Pflanzen für die Fotosynthese auf?", "milq_27": "Wie heisst der Filmklassiker, in dem Kevin an Weihnachten allein zu Hause zurückbleibt?", "milq_28": "In welchem Land ist es Tradition, an Weihnachten Fried Chicken zu essen?", "milq_29": "Welches Element hat das chemische Symbol Au?", "milq_30": "Was bedeutet das lateinische Wort adventus?", "milq_31": "Welcher Heilige ist das Vorbild für den Samichlaus?", "milq_32": "In welcher Schweizer Stadt hat das Internationale Olympische Komitee seinen Sitz?", "milq_33": "Wie lautet der internationale Währungscode des Schweizer Frankens?", "milq_34": "In welchem Jahr fiel die Berliner Mauer?", "milq_35": "Wie viele Sterne hat die Flagge der Europäischen Union?", "milq_36": "Wie viele Geschenke werden im Lied The Twelve Days of Christmas insgesamt verschenkt?", "milq_37": "Welcher Schweizer gründete das Rote Kreuz?", "milq_38": "Wie lange braucht das Sonnenlicht ungefähr bis zur Erde?", "milq_39": "Welche Stadt ist berühmt für ihren Christstollen?", "milq_40": "Mit welchem Instrument wurde Stille Nacht bei der Uraufführung 1818 begleitet?", "milq_41": "Welche Farbe haben die liturgischen Gewänder im Advent traditionell?", "milq_42": "In welchem Jahr wurde die Schweiz zum modernen Bundesstaat?", "milq_43": "Welcher Papst führte 1582 den heutigen Kalender ein?", "milq_44": "Wie heisst die Heilige, deren Gedenktag am 4. Dezember ist und nach der Zweige benannt sind, die an Weihnachten blühen?", "milq_45": "Welcher Monat trägt im Namen die Zahl zehn, weil er im alten römischen Kalender der zehnte war?", "milq_46": "Welches ist laut Guinness-Buch die meistverkaufte Single aller Zeiten?", "milq_47": "Welche Pflanze, die zu Weihnachten beliebt ist, stammt ursprünglich aus Mexiko?", "milq_48": "Wer komponierte das Oratorium Messias mit dem berühmten Halleluja?", "milq_49": "Wer schrieb den Text von Stille Nacht?", "milq_50": "Welcher Reformator wirkte ab 1519 am Grossmünster in Zürich?", "milq_51": "Wer gilt als Erfinder des ersten gedruckten Adventskalenders?", "milq_52": "In welchem Jahr wurde der erste elektrisch beleuchtete Weihnachtsbaum vorgestellt?", "milq_53": "In welchem Jahrhundert ist das Weihnachtsfest am 25. Dezember in Rom zum ersten Mal belegt?", "milq_54": "In welchem Schweizer Ort findet am Vorabend des Nikolaustags das berühmte Klausjagen mit leuchtenden Iffelen statt?", "milq_55": "Wie heisst der Brauch in Appenzell Ausserrhoden, bei dem Chläuse auch am 13. Januar unterwegs sind?", "milq_56": "Wie hoch ist die Dufourspitze?", "milq_57": "Welcher Evangelist berichtet von den Weisen aus dem Morgenland?", "milq_58": "Wie viele Strophen hatte Stille Nacht im Original von Joseph Mohr?", "milq_59": "Welches Ereignis feiert die Kirche am 2. Februar, 40 Tage nach Weihnachten?", "bz_open": "Der Buzzer ist frei!", "bz_buzz_Mama": "Mama hat den Buzzer gedrückt! Jetzt schnell die Antwort eintippen!", "tb_ready_Mama": "Mama ist dran! Komm nach vorne und drück auf Start, wenn du bereit bist.", "bz_buzz_Papa": "Papa hat den Buzzer gedrückt! Jetzt schnell die Antwort eintippen!", "tb_ready_Papa": "Papa ist dran! Komm nach vorne und drück auf Start, wenn du bereit bist.", "bz_buzz_Joel": "Joel hat den Buzzer gedrückt! Jetzt schnell die Antwort eintippen!", "tb_ready_Joel": "Joel ist dran! Komm nach vorne und drück auf Start, wenn du bereit bist.", "bz_buzz_Levin": "Levin hat den Buzzer gedrückt! Jetzt schnell die Antwort eintippen!", "tb_ready_Levin": "Levin ist dran! Komm nach vorne und drück auf Start, wenn du bereit bist.", "bz_buzz_Timon": "Timon hat den Buzzer gedrückt! Jetzt schnell die Antwort eintippen!", "tb_ready_Timon": "Timon ist dran! Komm nach vorne und drück auf Start, wenn du bereit bist.", "bz_buzz_Micha": "Micha hat den Buzzer gedrückt! Jetzt schnell die Antwort eintippen!", "tb_ready_Micha": "Micha ist dran! Komm nach vorne und drück auf Start, wenn du bereit bist.", "bz_right": "Richtig! Hundert Punkte!", "bz_wrong": "Leider falsch! Minus fünfzig Punkte. Der Buzzer ist wieder frei – die anderen dürfen es versuchen!", "bz_late": "Zu spät! Minus fünfzig Punkte. Der Buzzer ist wieder frei!", "bz_nobody": "Niemand traut sich? Schade!", "bz_allwrong": "Alle sind raus bei dieser Frage!", "bz_done": "Das war das Buzzer-Bibelquiz! Wer wie viele Punkte hat, bleibt geheim – bis zur Siegerehrung.", "tb_go": "Die Zeit läuft – los geht's!", "tb_over": "Stopp! Die Zeit ist um!", "tb_done": "Das war Weihnachts-Tabu! Grossartig erklärt, grossartig geraten!", "bz_ans_0": "Die richtige Antwort ist: Bethlehem.", "bz_ans_1": "Die richtige Antwort ist: Maria.", "bz_ans_2": "Die richtige Antwort ist: In eine Krippe.", "bz_ans_3": "Die richtige Antwort ist: Hirten.", "bz_ans_4": "Die richtige Antwort ist: Gold, Weihrauch, Myrrhe.", "bz_ans_5": "Die richtige Antwort ist: Noah.", "bz_ans_6": "Die richtige Antwort ist: David.", "bz_ans_7": "Die richtige Antwort ist: Jona.", "bz_ans_8": "Die richtige Antwort ist: 12.", "bz_ans_9": "Die richtige Antwort ist: Mose.", "bz_ans_10": "Die richtige Antwort ist: 6.", "bz_ans_11": "Die richtige Antwort ist: Das Unservater.", "bz_ans_12": "Die richtige Antwort ist: Judas.", "bz_ans_13": "Die richtige Antwort ist: Die Auferstehung Jesu.", "bz_ans_14": "Die richtige Antwort ist: Die Sendung des Heiligen Geistes.", "bz_ans_15": "Die richtige Antwort ist: Josef.", "bz_ans_16": "Die richtige Antwort ist: Gabriel.", "bz_ans_17": "Die richtige Antwort ist: Augustus.", "bz_ans_18": "Die richtige Antwort ist: Herodes.", "bz_ans_19": "Die richtige Antwort ist: Nach Ägypten.", "bz_ans_20": "Die richtige Antwort ist: Nazareth.", "bz_ans_21": "Die richtige Antwort ist: Johannes der Täufer.", "bz_ans_22": "Die richtige Antwort ist: Wasser zu Wein in Kana.", "bz_ans_23": "Die richtige Antwort ist: 5000.", "bz_ans_24": "Die richtige Antwort ist: Petrus.", "bz_ans_25": "Die richtige Antwort ist: Thomas.", "bz_ans_26": "Die richtige Antwort ist: Adam und Eva.", "bz_ans_27": "Die richtige Antwort ist: 10.", "bz_ans_28": "Die richtige Antwort ist: Methusalem.", "bz_ans_29": "Die richtige Antwort ist: Vom verlorenen Sohn.", "bz_ans_30": "Die richtige Antwort ist: Ein Samariter.", "bz_ans_31": "Die richtige Antwort ist: «Der Herr ist mein Hirte».", "bz_ans_32": "Die richtige Antwort ist: Daniel.", "bz_ans_33": "Die richtige Antwort ist: Sara.", "bz_ans_34": "Die richtige Antwort ist: Jesaja.", "bz_ans_35": "Die richtige Antwort ist: Micha.", "bz_ans_36": "Die richtige Antwort ist: Simeon.", "bz_ans_37": "Die richtige Antwort ist: Hanna.", "bz_ans_38": "Die richtige Antwort ist: Zacharias.", "bz_ans_39": "Die richtige Antwort ist: Johannes.", "bz_ans_40": "Die richtige Antwort ist: 12.", "bz_ans_41": "Die richtige Antwort ist: 30.", "bz_ans_42": "Die richtige Antwort ist: Zachäus.", "bz_ans_43": "Die richtige Antwort ist: Aaron.", "bz_ans_44": "Die richtige Antwort ist: Offenbarung.", "bz_ans_45": "Die richtige Antwort ist: Nach Damaskus.", "bz_ans_46": "Die richtige Antwort ist: Ruth.", "bz_ans_47": "Die richtige Antwort ist: Bergpredigt.", "bz_ans_48": "Die richtige Antwort ist: «Ehre sei Gott in der Höhe».", "bz_ans_49": "Die richtige Antwort ist: Wunder-Rat, Gott-Held, Ewig-Vater, Friede-Fürst.", "aq_open": "Ihr habt dreissig Sekunden – antwortet am Handy!", "aq_reveal": "Und hier ist die Auflösung!", "aq_done": "Spiel geschafft! Gleich geht es weiter mit dem nächsten Spiel!", "five_vote": "Hat es gereicht? Stimmt jetzt am Handy ab – Daumen hoch oder Daumen runter!", "five_ok": "Geschafft! Fünfzig Punkte!", "five_no": "Leider nicht geschafft!", "five_done": "Das war die Fünf-Sekunden-Challenge! Nerven aus Stahl, liebe Familie!", "five_ready_Mama": "Mama, du bist dran! Drück auf Start, wenn du bereit bist.", "five_ready_Papa": "Papa, du bist dran! Drück auf Start, wenn du bereit bist.", "five_ready_Joel": "Joel, du bist dran! Drück auf Start, wenn du bereit bist.", "five_ready_Levin": "Levin, du bist dran! Drück auf Start, wenn du bereit bist.", "five_ready_Timon": "Timon, du bist dran! Drück auf Start, wenn du bereit bist.", "five_ready_Micha": "Micha, du bist dran! Drück auf Start, wenn du bereit bist."};
