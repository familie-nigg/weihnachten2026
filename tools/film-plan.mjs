// Erzeugt FILM_SHOTS.json (Shotliste mit Prompts) und kürzt die Szenendauern in public/story.json.
// Aufruf: node tools/film-plan.mjs
import fs from 'node:fs';

export const STYLE = 'Cinematic live-action film shot, photorealistic, Swiss alpine mountain village at Christmas night, warm golden candlelight against deep green and blue snow tones, soft film grain, anamorphic 16:9, shallow depth of field, gentle camera movement.';

export const CAST = {
  MAMA: 'a slim warm woman around 48 with long straight blond hair parted to the side, light eyes, fine smile lines, gentle smile, small stud earrings, cream cable-knit sweater (outdoors: long camel coat, red wool scarf)',
  PAPA: 'a middle-aged father around 52, clearly the oldest man in the family, with very short dark hair and a slightly receding hairline, short greyish stubble beard, blue-grey eyes with laugh lines, broad warm smile, dark green sweater (outdoors: navy winter coat)',
  JOEL: 'a young man around 21 with dark-blond hair and a long side-swept fringe, grey-blue eyes, fair skin, big open smile, grey hoodie (outdoors: black parka)',
  LEVIN: 'a slim young man around 19 with short straight blond hair and a messy fringe, light blue eyes, fair skin, warm friendly smile, burgundy sweater (outdoors: burgundy knit beanie and olive jacket)',
  TIMON: 'a sporty teenage boy around 15 with tousled medium-length blond hair swept to the side, blue eyes, round friendly face, big open smile, blue sweater (outdoors: blue puffer jacket)',
  MICHA: 'a slim boy around 12 with short straight ash-blond hair and a fringe, blue-grey eyes, no glasses, shy warm smile, red sweater (outdoors: red jacket and yellow scarf)',
  ELIAS: 'a pale young man around 18 with dark curly hair, long grey wool scarf, old-fashioned dark wool coat',
  UHRMACHER: 'an old clockmaker around 75 with a white beard, round brass spectacles, leather apron over a brown coat',
  SCHAFFNERIN: 'a silent elderly train conductor woman around 65 with a grey bun, dark blue vintage railway uniform with brass buttons and a peaked cap',
};

// ===================== CHRISTMAS: 23:59 – Fassung 2 =====================
// 6 grosse Entscheidungen, viele Statisten (erstarrte Dorfbewohner, Reisende, Frostwächter – sie reden nie).
// Familie in Nahaufnahmen höchstens zu dritt, die ganze Familie nur von hinten oder aus der Ferne.
const FROST = 'tall faceless hooded figures made of frosted ice and mist, glowing pale blue cracks, gliding silently';
const FROZEN = 'many villagers frozen completely still mid-movement like statues, snowflakes hanging motionless in the air';

const S = {
  // ---------- Kapitel 1 ----------
  c01: { shots: [
    'Wide establishing shot slowly pushing in on a cosy wooden chalet in deep snow at night, every window glowing, snow falling',
    'Inside a cosy living room by the decorated Christmas tree: MAMA and PAPA laughing together on the sofa, camera drifting past the tree',
    'Inside: close-up of MICHA tearing gold wrapping paper, eyes wide with excitement',
    'Inside: TIMON holding up a pair of woollen socks with a sarcastic grin, JOEL laughing next to him',
    'Inside: LEVIN at the window wiping the fogged glass, curious look outside',
    'Inside: PAPA raising a glass and telling a joke, MAMA rolling her eyes with a smile',
    'Inside: the tree lights and candles flicker violently, MAMA and PAPA look up in surprise',
    'Inside: total blackout, only two candles lighting the faces of JOEL, LEVIN and TIMON frozen in silence',
    'Outside: close-up of heavy old boots crunching through fresh snow towards the chalet door, no face visible',
    'Close-up of a gloved hand knocking three times on an old wooden front door',
    'Inside: PAPA opening the front door with a candle, icy wind and snow blowing in, nobody outside',
    'Close-up: an old wooden box tied with a gold ribbon lying on the doormat, snow settling on it',
    'Inside by candlelight: MAMA and MICHA leaning over the open box, inside a golden pocket watch, an iron key and a folded old map',
    'Inside: a wall clock whose hands jump to 23:59 and stop, the pendulum freezing mid-swing',
    'Outside, wide shot from behind: a family of six stepping out of the chalet into a silent village, ' + FROZEN,
    'Wide shot of a snowy village street at night: ' + FROZEN + ', a man frozen while throwing a snowball, the snowball hanging in the air',
  ], audio: [
    ['ERZ', 'Vierundzwanzigster Dezember. Ein Chalet in den Bergen. Familie Nigg. Ein Abend wie jedes Jahr …'],
    ['ERZ', '… dachten sie.'],
    ['MICHA', 'Jaaa! Das ist das beste Geschenk überhaupt!'],
    ['TIMON', 'Krass. Socken. Mein Leben ist komplett.'],
    ['PAPA', 'Wisst ihr, warum der Weihnachtsbaum nie krank wird? Er hat immer Nadeln dabei.'],
    ['MAMA', 'Schatz. Jedes Jahr. Jedes. Jahr.'],
    ['SFX', 'Licht flackert, Stromausfall'],
    ['ERZ', 'Um dreiundzwanzig Uhr achtundfünfzig ging das Licht aus.'],
    ['SFX', 'Dreimal Klopfen'],
    ['JOEL', 'Bleibt hinter mir.'],
    ['PAPA', 'Hallo? … Da ist niemand.'],
    ['LEVIN', 'Eine Taschenuhr, ein Schlüssel … und eine Karte vom Dorf.'],
    ['MICHA', 'Die Uhr! Alle Uhren bleiben stehen!'],
    ['ERZ', 'Dreiundzwanzig Uhr neunundfünfzig. Und die Welt hielt den Atem an.'],
    ['TIMON', 'Okay. Das ist jetzt offiziell gruselig.'],
    ['MAMA', 'Die Leute … sie bewegen sich nicht mehr.'],
  ], choice: { question: 'Die Zeit ist eingefroren. Wohin geht ihr zuerst?', options: [{ label: 'Ins erstarrte Dorf', next: 'd1a' }, { label: 'Dem Licht im Wald folgen', next: 'd1b' }] } },
  d1a: { shots: [
    'A frozen Christmas market at night, wooden stalls with warm lights, ' + FROZEN + ', a vendor frozen pouring mulled wine, the liquid hanging in the air',
    'Close-up: TIMON and MICHA walking slowly between frozen villagers, waving a hand in front of a frozen face',
    'Frozen carol singers with open mouths and song books, snowflakes hanging around them, camera gliding past',
    'Between the frozen people a pale young man with dark curly hair turns around and looks straight into the camera: ELIAS',
  ], audio: [['TIMON', 'Hallo? Erde an Dorf?'], ['MICHA', 'Der Glühwein schwebt in der Luft!'], ['JOEL', 'Da! Da bewegt sich einer!']] },
  d1b: { shots: [
    'A snowy pine forest at night, a trail of small floating golden lights leading between the trees',
    'LEVIN and JOEL walking through deep snow following the floating lights, breath steaming',
    'An old ruined stone chapel in the forest, candles burning by themselves in the snow',
    'In the chapel ruin a pale young man with dark curly hair turns around, holding a lantern: ELIAS',
  ], audio: [['LEVIN', 'Die Lichter zeigen uns den Weg.'], ['JOEL', 'Oder sie locken uns in eine Falle.'], ['LEVIN', 'Da vorne! Jemand ist da!']] },

  // ---------- Kapitel 2 ----------
  c02: { shots: [
    'Close-up: ELIAS stepping closer, snowflakes hanging motionless around his face, worried eyes',
    'JOEL stepping protectively in front of MICHA, facing ELIAS',
    'ELIAS opening his old coat and showing an identical golden pocket watch, also stopped at 23:59',
    'Close-up of an old photograph from 2001 in ELIAS hand, a snowy village square',
    'MAMA taking the photo, her face pale, PAPA looking over her shoulder',
    'ELIAS pointing up at a dark clock tower high on a mountain above the village, its clock glowing pale blue',
    'Wide shot: the huge mountain clock tower against the night sky, lightning of blue light around its face',
    'Low angle: ' + FROST + ', emerging from the snow at the end of the village street',
    'More ' + FROST + ' turning their heads slowly towards the camera between frozen villagers',
    'Close-up: TIMON and MICHA ducking behind a frozen sleigh, hands over their mouths',
    'The frost guardians passing the frozen sleigh, ice crystals forming on the wood where they glide by',
    'LEVIN looking at the old map by the light of the pocket watch, finger tracing a path',
    'JOEL and LEVIN running through a narrow snowy alley between old wooden houses',
    'MAMA pulling MICHA by the hand around a corner, frost spreading over the wall behind them',
    'Wide shot from behind: a family of six and a young man hiding in the shadow of a church, ' + FROST + ' in the street',
    'Close-up: ELIAS whispering urgently, frost on his eyelashes',
  ], audio: [
    ['ELIAS', 'Ihr bewegt euch. Endlich. Ich warte seit fünfundzwanzig Jahren auf euch.'],
    ['JOEL', 'Keinen Schritt weiter. Wer bist du?'],
    ['ELIAS', 'Elias. Meine Uhr ist genauso stehen geblieben wie eure.'],
    ['MAMA', 'Das Foto … das sind wir. Aber es ist von 2001.'],
    ['ELIAS', 'Der Uhrturm dort oben hat die Weihnacht angehalten. Wenn er nicht weiterläuft, bleibt es für immer 23 Uhr 59.'],
    ['PAPA', 'Und was sind … die da?'],
    ['ELIAS', 'Die Frostwächter. Sie sehen alles, was sich bewegt.'],
    ['TIMON', 'Super. Und wir sind die Einzigen, die sich bewegen.'],
    ['SFX', 'Eisiges Knistern'],
    ['LEVIN', 'Die Karte zeigt zwei Wege zum Turm.'],
    ['MICHA', 'Sie kommen näher!'],
    ['PAPA', 'Ganz ruhig. Wir bleiben zusammen.'],
  ], choice: { question: 'Die Frostwächter kommen! Was tut ihr?', options: [{ label: 'Verstecken im Glockenturm', next: 'd2a' }, { label: 'Flucht mit den Schlitten', next: 'd2b' }] } },
  d2a: { shots: [
    'Inside an old wooden church bell tower, JOEL and TIMON climbing a steep creaking ladder in candlelight',
    'Inside the bell tower: huge bronze bells, MICHA pressing himself against the wall, holding his breath',
    'View down from the tower: ' + FROST + ' gliding through the street below',
    'Inside the bell tower: LEVIN touching a bell, a single deep tone vibrates, the frost guardians below turn away',
  ], audio: [['TIMON', 'Leise … ganz leise.'], ['LEVIN', 'Der Ton der Glocke! Sie mögen ihn nicht!'], ['JOEL', 'Sie ziehen ab. Weiter!']] },
  d2b: { shots: [
    'Two old wooden sleds racing down a steep snowy village street at night, snow spraying',
    'Close-up: MICHA and TIMON on a sled screaming with excitement and fear',
    'Close-up: PAPA steering a sled with MAMA behind him, both laughing and terrified',
    'The sleds shooting under a frozen arch of Christmas lights while ' + FROST + ' reach out and miss',
  ], audio: [['MICHA', 'Schneller! Schneller!'], ['PAPA', 'Ich habe seit 1990 keinen Schlitten mehr gesteuert!'], ['MAMA', 'Das merkt man, Schatz!']] },

  // ---------- Kapitel 3 ----------
  c03: { shots: [
    'Wide shot of an old abandoned mountain railway station at night, snow on the platform, a single lamp glowing',
    'A huge black steam locomotive rolling silently into the station, steam glowing golden, no driver',
    'Close-up: MICHA staring at the locomotive with open mouth',
    'A silent elderly train conductor woman stepping down from the train, holding up a lantern: SCHAFFNERIN',
    'Close-up: SCHAFFNERIN silently checking a ticket and pointing into the carriage with a white glove',
    'Inside an old wooden train carriage with brass lamps: travellers frozen in their seats like statues, a woman frozen while knitting',
    'Inside the train carriage: LEVIN and TIMON walking slowly past frozen passengers',
    'Inside the train carriage: MAMA sitting down next to a frozen grandmother holding a cake box, smiling softly',
    'Outside the train window: snowy mountains rushing by, then the landscape glitters and changes like a memory',
    'Outside the train window: a village street from 2001 with old cars and people moving in fast motion',
    'Inside the train carriage: ELIAS looking out of the window, tears in his eyes',
    'Inside: JOEL putting his hand on ELIAS shoulder',
    'The steam locomotive crossing a high stone viaduct above a frozen gorge under the stars',
    'Inside the train carriage: PAPA showing MICHA the golden pocket watch, its hands now trembling',
    'The train slowing down in a snowy village station from 2001, warm lights, people with old-fashioned coats on the platform',
    'Close-up: SCHAFFNERIN opening the carriage door and silently waiting',
  ], audio: [
    ['ERZ', 'Der alte Bahnhof war seit Jahren verlassen. Doch heute Nacht kam ein Zug.'],
    ['MICHA', 'Ein echter Dampfzug!'],
    ['TIMON', 'Kein Lokführer. Genau. Kein. Lokführer.'],
    ['PAPA', 'Ich hoffe, die nehmen Halbtax.'],
    ['ELIAS', 'Dieser Zug fährt nicht durch die Berge. Er fährt durch die Zeit.'],
    ['LEVIN', 'Die Reisenden … sie sind auch eingefroren.'],
    ['MAMA', 'Sie sehen so friedlich aus. Als würden sie nach Hause fahren.'],
    ['MICHA', 'Draussen! Da ist 2001!'],
    ['ELIAS', 'Dort war meine Mutter noch da. An Weihnachten 2001.'],
    ['JOEL', 'Wir sind bei dir, Elias.'],
    ['PAPA', 'Die Uhr … sie zittert. Als wollte sie wieder laufen.'],
    ['ERZ', 'Der Zug hielt. Die Tür ging auf. Und die Zeit wartete auf eine Antwort.'],
  ], choice: { question: 'Der Zug hält im Jahr 2001. Was tut ihr?', options: [{ label: 'Aussteigen und Elias’ Mutter suchen', next: 'd3a' }, { label: 'Weiterfahren bis ans Ende der Strecke', next: 'd3b' }] } },
  d3a: { shots: [
    'A snowy village square in 2001 at night, people in old-fashioned coats walking, a big Christmas tree in the middle',
    'ELIAS and MAMA walking through the crowd, ELIAS searching every face',
    'A warm window of a clock shop: a smiling woman with dark curly hair wrapping a present inside',
    'Close-up: ELIAS touching the cold glass, the woman inside looks up and smiles as if she sees him',
  ], audio: [['ELIAS', 'Mama …'], ['MAMA', 'Sie sieht dich. Ich glaube, sie sieht dich.'], ['ELIAS', 'Sie hat für Papa ein Geschenk gemacht. Eine Uhr.']] },
  d3b: { shots: [
    'The steam locomotive racing through a tunnel of ice, blue light flashing over the carriages',
    'Inside the train carriage: TIMON and MICHA pressed against the window, ice crystals racing past',
    'The train bursting out of the tunnel onto a glacier, the clock tower now very close on the mountain',
    'The train stopping at the end of the tracks in front of a gigantic glowing ice cave entrance',
  ], audio: [['TIMON', 'Das ist besser als jede Achterbahn!'], ['LEVIN', 'Der Turm! Wir sind fast da!'], ['MICHA', 'Und jetzt?']] },

  // ---------- Kapitel 4 ----------
  c04: { shots: [
    'A gigantic ice cave with glowing blue walls, huge frozen clock gears embedded in the ice',
    'Wide shot from behind: a family of six and a young man walking into the ice cave, tiny against the giant gears',
    'Close-up: LEVIN studying symbols carved into the ice next to a heavy iron gate',
    'Close-up: the old iron key turning in an ancient lock covered in frost',
    'The iron gate swinging open, snow and light pouring through',
    'A narrow gap in the ice wall, MICHA squeezing through it with a lantern',
    'Close-up: MICHA on the other side, pulling a lever with both hands',
    'A bridge of ice rising out of a dark abyss, glittering',
    'JOEL testing the ice bridge with one foot, cracks spreading',
    'Close-up: TIMON looking down into the abyss, swallowing hard',
    'Low angle: ' + FROST + ' appearing on the ice walls behind them, climbing silently',
    'MAMA and PAPA turning around, seeing the frost guardians, holding each other',
    'The ice bridge glowing as ELIAS steps on it',
    'Close-up: LEVIN with an idea, eyes lighting up',
    'Wide shot of the ice bridge stretching across the abyss towards a glowing door',
    'Close-up: cracks racing across the ice bridge',
  ], audio: [
    ['ERZ', 'Unter dem Gletscher schlief das Uhrwerk der Weihnacht.'],
    ['LEVIN', 'Das sind keine Felsen. Das sind Zahnräder.'],
    ['LEVIN', 'Das Schloss! Der Schlüssel aus der Schachtel passt!'],
    ['MICHA', 'Ich bin der Kleinste. Ich gehe durch den Spalt!'],
    ['MAMA', 'Micha! Vorsichtig!'],
    ['MICHA', 'Ich hab den Hebel! Jetzt!'],
    ['JOEL', 'Eine Brücke. Aus Eis. Natürlich.'],
    ['TIMON', 'Ich sag es nur einmal: Ich hasse Höhen.'],
    ['PAPA', 'Hinter uns! Sie kommen!'],
    ['ELIAS', 'Die Brücke trägt nur, wenn ihr zusammenhaltet.'],
    ['LEVIN', 'Wir haben eine Minute. Höchstens.'],
    ['SFX', 'Eis bricht'],
  ], choice: { question: 'Die Brücke aus Eis bricht! Wie geht ihr hinüber?', options: [{ label: 'Alle zusammen, Hand in Hand', next: 'd4a' }, { label: 'Joel sichert, die anderen rennen', next: 'd4b' }] } },
  d4a: { shots: [
    'Wide shot from behind: a family of six and a young man crossing the ice bridge hand in hand in a single line',
    'Close-up: hands gripping hands, MICHA holding MAMA tightly',
    'Where their feet touch, the cracking ice heals and glows golden',
    'They reach the glowing door as the frost guardians stop at the edge of the bridge',
  ], audio: [['MAMA', 'Niemand lässt los. Niemand.'], ['MICHA', 'Das Eis wird ganz!'], ['ELIAS', 'Ihr habt es geschafft. Zusammen.']] },
  d4b: { shots: [
    'JOEL standing firmly at the start of the ice bridge, facing the frost guardians, holding up the glowing lantern',
    'TIMON, MICHA and LEVIN running across the cracking ice bridge',
    'Close-up: JOEL being pushed back by icy wind, holding his ground',
    'At the last moment LEVIN grabs JOEL by the arm and pulls him across as the bridge collapses behind them',
  ], audio: [['JOEL', 'Lauft! Ich halte sie auf!'], ['TIMON', 'Joel! Komm!'], ['LEVIN', 'Ich hab dich! Niemand bleibt zurück!']] },

  // ---------- Kapitel 5 ----------
  c05: { shots: [
    'A violent snowstorm on a mountain ridge at night, the clock tower glowing above',
    'Wide shot from behind: a family of six walking in a line through the storm, holding a rope',
    'Close-up: PAPA in front, holding up the golden pocket watch which now glows like a compass',
    'Close-up: ELIAS limping, his face in pain, MAMA supporting him',
    'Close-up: MAMA with snow in her hair, determined look',
    'Many ' + FROST + ' rising from the snow on both sides of the ridge',
    'JOEL and TIMON throwing snowballs filled with golden light at the frost guardians, they shatter into glitter',
    'Close-up: MICHA laughing triumphantly, cheeks red from the cold',
    'The storm parting, revealing a giant clock tower door covered in ice, with carved bells and stars',
    'Close-up: LEVIN pressing the pocket watch into a round recess in the door',
    'The ice on the tower door melting into streams of light, the door opening slowly',
    'Inside the clock tower: thousands of ticking gears and swinging pendulums, golden light',
    'Inside the clock tower: an old clockmaker with a white beard sitting with his back to the camera at a workbench',
    'Close-up: UHRMACHER turning around slowly, his eyes tired and sad behind brass spectacles',
    'Inside the clock tower: ELIAS freezing in the doorway, staring at the old man',
    'Close-up: UHRMACHER whispering, his hands trembling',
  ], audio: [
    ['ERZ', 'Dann brach der Sturm los.'],
    ['ELIAS', 'Mein Fuss … Geht ohne mich weiter.'],
    ['MAMA', 'Kommt nicht in Frage. Bei uns wird niemand zurückgelassen.'],
    ['PAPA', 'Die Uhr zeigt den Weg. Wie ein Kompass.'],
    ['JOEL', 'Sie sind überall!'],
    ['TIMON', 'Dann zeigen wir ihnen mal eine Schneeballschlacht.'],
    ['MICHA', 'Treffer! Sie zerplatzen wie Glitzer!'],
    ['LEVIN', 'Die Tür! Die Uhr ist der Schlüssel!'],
    ['ERZ', 'Und die Tür, die seit fünfundzwanzig Jahren verschlossen war, öffnete sich.'],
    ['ELIAS', 'Vater.'],
    ['UHRMACHER', 'Elias? … Mein Junge. Du bist … du bist gar nicht älter geworden.'],
    ['UHRMACHER', 'Wer seid ihr? Niemand sollte sich hier bewegen können.'],
  ], choice: { question: 'Der Uhrmacher steht vor euch. Was sagt ihr ihm?', options: [{ label: 'Die Wahrheit über Elias', next: 'd5a' }, { label: 'Ihm das alte Foto zeigen', next: 'd5b' }] } },
  d5a: { shots: [
    'Inside the clock tower: MAMA speaking gently to UHRMACHER, golden light from the gears',
    'Close-up: UHRMACHER listening, a tear running into his white beard',
    'Inside the clock tower: ELIAS and UHRMACHER looking at each other across the workshop',
    'Close-up: UHRMACHER taking off his spectacles, his hands shaking',
  ], audio: [['MAMA', 'Ihr Sohn ist mit der Zeit gefangen. Er wartet seit fünfundzwanzig Jahren auf Sie.'], ['UHRMACHER', 'Ich wollte nur, dass Weihnachten nie vorbei geht.'], ['ELIAS', 'Aber ich wollte nur dich, Papa.']] },
  d5b: { shots: [
    'Inside the clock tower: PAPA handing the old photograph to UHRMACHER',
    'Close-up of the photograph in old hands: in the background a smiling woman with dark curly hair',
    'Close-up: UHRMACHER touching the face of the woman in the photo with one finger',
    'Inside the clock tower: UHRMACHER looking up from the photo, his face full of grief and love',
  ], audio: [['PAPA', 'Das lag in der Schachtel. Von 2001.'], ['UHRMACHER', 'Das ist sie … Anna. Meine Anna. Am letzten Abend.'], ['UHRMACHER', 'Ich wollte diesen Moment festhalten. Für immer.']] },

  // ---------- Kapitel 6 ----------
  c06: { shots: [
    'Inside the clock tower: the giant clock mechanism starting to shake, dust and snow falling from the gears',
    'Close-up: UHRMACHER at his workbench, an old music box clock with a dancing couple inside',
    'Inside the clock tower: MAMA and PAPA holding hands, listening',
    'Close-up: the music box clock showing a tiny couple frozen in a dance',
    'Inside the clock tower: cracks of blue light spreading across the huge clock face',
    'Outside: ' + FROST + ' gathering around the clock tower in the storm, hundreds of them',
    'Inside the clock tower: JOEL pulling MICHA back from a falling gear',
    'Close-up: TIMON for once completely serious, looking at the clockmaker',
    'Inside the clock tower: LEVIN pointing at two glowing levers in the heart of the machine',
    'Close-up: a golden lever marked with a star and a silver lever marked with a snowflake',
    'Inside the clock tower: ELIAS taking his father by the hand',
    'Close-up: UHRMACHER closing his eyes, a smile appearing for the first time',
    'Wide shot of the giant clock face from inside, the hands trembling at 23:59',
    'Close-up: the pocket watch in PAPA hand ticking once',
    'Inside the clock tower: MAMA and MICHA embracing, MICHA scared',
    'Wide shot from behind: a family of six standing in front of the giant clock heart, golden light on them',
  ], audio: [
    ['ERZ', 'Das Herz der Uhr begann zu beben.'],
    ['UHRMACHER', 'Im Jahr 2001 habe ich meine Frau verloren. An Weihnachten.'],
    ['UHRMACHER', 'Ich habe die Zeit angehalten, damit dieser Abend nie endet. Und dabei habe ich meinen Sohn eingesperrt.'],
    ['PAPA', 'Trauer ist Liebe, die nicht weiss, wohin.'],
    ['ELIAS', 'Die Frostwächter … das ist seine Trauer!'],
    ['JOEL', 'Pass auf, Micha!'],
    ['TIMON', 'Ich mach jetzt mal keinen Witz. Das ist zu wichtig.'],
    ['LEVIN', 'Zwei Hebel. Der Stern lässt die Zeit frei. Die Schneeflocke dreht die Uhr gemeinsam weiter.'],
    ['UHRMACHER', 'Ich kann es nicht allein. Ich konnte es nie allein.'],
    ['MICHA', 'Ich hab ein bisschen Angst.'],
    ['MAMA', 'Was auch passiert – ich bin so stolz auf euch.'],
    ['ERZ', 'Eine Sekunde vor Mitternacht. Die letzte Entscheidung.'],
  ], choice: { question: 'Die letzte Entscheidung: Was macht ihr mit der Zeit?', options: [{ label: 'Die Zeit freilassen (Stern)', next: 'e11a' }, { label: 'Die Uhr gemeinsam weiterdrehen (Schneeflocke)', next: 'e11b' }] } },

  // ---------- Enden ----------
  e11a: { shots: [
    'Close-up: many hands together pulling the golden star lever',
    'The giant clock face bursting into golden light, the hands moving to 24:00',
    'Outside: the frost guardians dissolving into millions of glittering snowflakes in the wind',
    'A snowy village street at night: villagers suddenly moving again, laughing, a snowball hitting a man who laughs',
    'The Christmas market waking up: the mulled wine splashes into the cup, carol singers start singing',
    'Church bells swinging in the bell tower, snow falling again',
    'Inside the clock tower: ELIAS hugging UHRMACHER tightly',
    'Close-up: UHRMACHER smiling with tears, looking up at the falling snow through the open tower roof',
    'Wide shot from behind: a family of six walking home down the mountain path towards the glowing village',
    'The cosy chalet again, all windows glowing, fireworks of light above the mountains',
  ], audio: [
    ['ERZ', 'Die Familie liess die Zeit frei.'],
    ['SFX', 'Glocken'],
    ['MICHA', 'Es schneit wieder!'],
    ['UHRMACHER', 'Liebe hält man nicht fest. Man schenkt sie weiter.'],
    ['PAPA', 'Und wisst ihr, was das Schönste ist? Wir haben keine Minute verpasst.'],
    ['ERZ', 'Frohe Weihnachten.'],
  ] },
  e12a: { shots: [
    'Inside the cosy living room: the Christmas tree glowing, plates and glasses on the table',
    'Inside: TIMON sitting on the sofa with a cheeky grin',
    'Inside: MAMA, PAPA and JOEL laughing and pointing at TIMON',
    'Close-up: the wall clock ticking at 00:01',
    'Outside: the chalet in the snow, camera slowly pulling away into the night sky full of stars',
  ], audio: [['TIMON', 'Und? Wer macht jetzt den Abwasch?'], ['ALLE', 'Timon!']] },
  e11b: { shots: [
    'Close-up: many hands together with the old clockmaker hands pulling the silver snowflake lever',
    'The giant clock gears turning again slowly, warm golden light flowing through them',
    'Inside the clock tower: a vision appears in the light, a smiling woman with dark curly hair dancing with the young clockmaker',
    'Close-up: UHRMACHER watching the vision, smiling peacefully',
    'Inside the clock tower: ELIAS and UHRMACHER turning the big clock hand together with the family',
    'Outside: the frost guardians kneeling in the snow and melting into light',
    'Villagers waking up and looking up at the clock tower which now glows warm gold',
    'Close-up: the giant clock hand reaching 12, bells ringing over the mountains',
    'Wide shot from behind: a family of six, a young man and an old clockmaker standing on the tower balcony watching the snow',
    'The snowy mountain village at midnight, warm lights everywhere, camera rising into the stars',
  ], audio: [
    ['ERZ', 'Gemeinsam drehten sie die Zeiger weiter.'],
    ['UHRMACHER', 'Die Uhr war nie ein Gefängnis. Sie war ein Geschenk. Zeit, die man miteinander teilt.'],
    ['SFX', 'Glocken'],
    ['LEVIN', 'Mitternacht. Wir haben es geschafft.'],
    ['ERZ', 'Mitternacht. Und Frieden.'],
  ] },
  e12b: { shots: [
    'Inside the cosy living room: the Christmas tree glowing at night',
    'Inside: MICHA discovering a small package under the tree with a golden ribbon',
    'Close-up: inside the package a tiny golden pocket watch, ticking, with a note: Danke – Elias',
    'Inside: MAMA reading the note and smiling with tears',
    'Outside: the chalet in the snow, camera slowly rising into the starry sky',
  ], audio: [['MICHA', 'Da ist noch ein Päckli unter dem Baum!'], ['MAMA', 'Danke, Elias.']] },
};

// Kapitel und Szenenbeschreibungen für die App
const NODES = {
  c01: [1, 'Ein normaler Heiligabend', 'Familie Nigg feiert im Chalet. Um 23:58 geht das Licht aus, es klopft dreimal. Vor der Tür: eine alte Schachtel. Dann bleiben alle Uhren stehen – und draussen ist das ganze Dorf erstarrt.'],
  d1a: [1, 'Das erstarrte Dorf', 'Zwischen erstarrten Menschen und schwebendem Glühwein bewegt sich plötzlich jemand.'],
  d1b: [1, 'Die Lichter im Wald', 'Schwebende Lichter führen zu einer alten Kapelle – dort wartet jemand.'],
  c02: [2, 'Der Junge, der nicht erstarrt', 'Elias erzählt vom Uhrturm, der die Weihnacht angehalten hat. Dann tauchen die Frostwächter auf.'],
  d2a: [2, 'Im Glockenturm', 'Versteckt zwischen den Glocken entdecken sie die Schwäche der Frostwächter.'],
  d2b: [2, 'Die Schlittenflucht', 'Mit alten Schlitten rasen sie durch das Dorf – knapp an den Frostwächtern vorbei.'],
  c03: [3, 'Der Zug durch die Zeit', 'Ein Geisterzug mit einer stummen Schaffnerin fährt durch vergangene Weihnachten – bis ins Jahr 2001.'],
  d3a: [3, 'Weihnachten 2001', 'Im Dorf von 2001 sucht Elias seine Mutter – und findet sie im Fenster des Uhrenladens.'],
  d3b: [3, 'Bis ans Ende der Strecke', 'Durch einen Tunnel aus Eis rast der Zug direkt bis vor den Gletscher.'],
  c04: [4, 'Die Eishöhle', 'Unter dem Gletscher liegt das Uhrwerk der Weihnacht. Micha öffnet das Tor – dann bricht die Eisbrücke.'],
  d4a: [4, 'Hand in Hand', 'Zusammen geht die Familie über die Brücke – und das Eis heilt unter ihren Füssen.'],
  d4b: [4, 'Joel hält sie auf', 'Joel stellt sich den Frostwächtern entgegen, bis Levin ihn im letzten Moment rettet.'],
  c05: [5, 'Der Sturm am Uhrturm', 'Durch den Schneesturm kämpfen sie sich zum Turm. Drinnen wartet der Uhrmacher – Elias’ Vater.'],
  d5a: [5, 'Die Wahrheit', 'Mama erzählt dem Uhrmacher, was mit seinem Sohn geschehen ist.'],
  d5b: [5, 'Das Foto von 2001', 'Auf dem alten Foto erkennt der Uhrmacher seine Frau Anna.'],
  c06: [6, 'Das Herz der Uhr', 'Die Maschine bebt. Zwei Hebel – und eine Sekunde bis Mitternacht.'],
  e11a: [7, 'Das Weihnachtswunder – Ende A', 'Die Zeit ist frei. Das Dorf erwacht, die Glocken läuten.'],
  e12a: [8, 'Abspann und geheime Schlussszene', 'Zurück im Chalet um 00:01.'],
  e11b: [7, 'Das Weihnachtswunder – Ende B', 'Gemeinsam drehen sie die Uhr weiter – und der Uhrmacher findet Frieden.'],
  e12b: [8, 'Abspann und geheime Schlussszene', 'Ein letztes Päckli unter dem Baum.'],
};
const NEXT = { d1a: 'c02', d1b: 'c02', d2a: 'c03', d2b: 'c03', d3a: 'c04', d3b: 'c04', d4a: 'c05', d4b: 'c05', d5a: 'c06', d5b: 'c06', e11a: 'e12a', e11b: 'e12b' };
const AUDIO = {};
// Echte Video-Hintergründe für den Fernseher (ohne Personen), Datei: media/bg/<typ>.mp4
export const BACKGROUNDS = {
  missions: 'Close-up of a dark antique wooden desk by candlelight, six sealed cream envelopes with red wax seals, slowly flickering candle, snow falling outside a frosted window, slow dolly in',
  netflix: 'Cosy dark home cinema corner in a wooden chalet, a big bowl of popcorn on a blanket, warm fairy lights, flickering screen glow on the wall, slow push in',
  apero: 'Two crystal champagne glasses on a wooden table, rising golden bubbles, Christmas tree lights blurred into golden bokeh behind, slow orbit',
  fondue: 'Crackling fireplace in an old Swiss wooden chalet, close on the logs and flames, glowing embers, warm orange light dancing on stone, slow push in',
  songs: 'Old brass bells and red ornaments hanging on a real Christmas tree, candles glowing, snow falling outside a dark window, slow camera drift',
  book: 'An old open leather-bound book on a wooden table by candlelight, pages gently moving, warm golden light, dust in the air, slow push in',
  prayer: 'A single white candle flame in darkness, gentle flicker, soft warm glow, slow push in, very calm',
  dessert: 'Christmas cookies, a slice of cake and steaming hot chocolate on a wooden table, candles and fairy light bokeh, slow orbit',
  gameshow: 'Empty glamorous TV game show stage at night, golden spotlights sweeping through light haze, glossy black floor reflecting lights, slow crane move',
  escape: 'Interior of an old mountain hut at night, wooden walls, an oil lantern flickering, old clock, dusty shelves, slow mysterious dolly',
  reveal: 'Six sealed envelopes on red velvet under a single golden spotlight, gold dust floating in the light beam, slow push in',
  gifts: 'A real decorated Christmas tree with many wrapped presents underneath, twinkling warm lights, snow falling outside the window, slow push in',
  review: 'Warm living room at night, a crackling fireplace and a Christmas tree with soft bokeh lights, slow camera drift',
};

const DUR = { c: 112, d: 30, e11: 70, e12: 30 };
const durOf = (id) => (id.startsWith('e12') ? DUR.e12 : id.startsWith('e11') ? DUR.e11 : id.startsWith('c') ? DUR.c : DUR.d);

if (process.argv[1].endsWith('film-plan.mjs')) {
  const sp = 'public/story.json';
  const st = JSON.parse(fs.readFileSync(sp, 'utf8'));
  st.chapters = ['Ein normaler Heiligabend', 'Der Junge, der nicht erstarrt', 'Der Zug durch die Zeit', 'Die Eishöhle', 'Der Sturm am Uhrturm', 'Das Herz der Uhr', 'Das Weihnachtswunder', 'Abspann und geheime Schlussszene'];
  st.start = 'c01'; st.nodes = {};
  const out = { style: STYLE, cast: CAST, hintergruende: BACKGROUNDS, regeln: ['Erfundene Darsteller, keine echten Familienfotos', 'Statisten (Dorfbewohner, Reisende, Frostwächter) reden nie', 'Nie Platzhalter als fertigen Film ausgeben'], szenen: {} };
  for (const [id, d] of Object.entries(S)) {
    const [chapter, title, synopsis] = NODES[id];
    const n = { chapter, title, video: `film/${id}.mp4`, subtitles: `film/${id}.vtt`, duration: durOf(id), synopsis };
    if (d.choice) n.choice = d.choice; else if (NEXT[id]) n.next = NEXT[id]; else n.end = true;
    st.nodes[id] = n;
    out.szenen[id] = { titel: title, dauer: n.duration, audio: d.audio, shots: d.shots.map((p, i) => ({ id: `${id}_${String(i + 1).padStart(2, '0')}`, prompt: p, status: 'offen', dienst: '' })) };
  }
  st.note = 'Fassung 2: 6 grosse Entscheidungen, jede Route ca. 15 Minuten (6 Hauptszenen à 112 s, 5 Entscheidungsszenen à 30 s, Ende 70 s + Abspann 30 s). Dateien unter media/film/.';
  fs.writeFileSync(sp, JSON.stringify(st, null, 2));
  fs.writeFileSync('FILM_SHOTS.json', JSON.stringify(out, null, 1));
  const n = Object.values(out.szenen).reduce((a, s) => a + s.shots.length, 0);
  console.log('Shots', n, 'Route A s', 'c01 d1a c02 d2a c03 d3a c04 d4a c05 d5a c06 e11a e12a'.split(' ').reduce((a, k) => a + st.nodes[k].duration, 0));
}
