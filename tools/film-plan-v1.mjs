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
};
const FAM = 'the family of six (MAMA, PAPA, JOEL, LEVIN, TIMON, MICHA)';

// Pro Szene: Shots (je 5 s), Ton/Stimmen (Erzähler = ERZ)
const S = {
  c01: { shots: [
    'Wide establishing shot slowly pushing in on a cosy wooden chalet in deep snow, every window glowing, snow falling',
    'Inside by the decorated Christmas tree with candles and presents: MAMA and PAPA laughing together on the sofa, camera drifting past the tree',
    'Close-up: MICHA and TIMON tearing gold wrapping paper, laughing',
    'MAMA and PAPA toasting with glasses, warm smiles, candlelight on their faces',
    'The tree lights and candles flicker violently, faces turn upward in surprise',
    'Total blackout, only the faces lit by a few candles, everyone frozen in silence',
    'Outside: close-up of boots crunching in fresh snow on the path to the front door, no face visible',
    'Close-up of a gloved hand knocking three times on an old wooden front door',
    'Inside in candlelight: JOEL, LEVIN and TIMON slowly turning their heads toward the door, tense silence',
  ], audio: [
    ['ERZ', 'Heiligabend. Familie Nigg. Alles ist genau so, wie es jedes Jahr ist.'],
    ['MICHA', 'Das ist das beste Geschenk überhaupt!'],
    ['PAPA', 'Frohe Weihnachten, ihr alle.'],
    ['ERZ', 'Bis um 23 Uhr 58 die Lichter ausgingen.'],
    ['SFX', 'Dreimal Klopfen'],
    ['MAMA', 'Wer klopft denn um diese Zeit?'],
  ] },
  d1a: { shots: [
    'PAPA opening the front door with a candle, cold wind and snow blowing in, nobody there',
    'Footprints in fresh snow leading away from the door and suddenly ending after a few metres',
    'Close-up: an old wooden box tied with gold ribbon on the doormat, snow settling on it',
  ], audio: [['PAPA', 'Da ist niemand.'], ['JOEL', 'Und die Spuren hören einfach auf …']] },
  d1b: { shots: [
    'JOEL and LEVIN wiping the fogged window with their sleeves, faces close to the glass',
    'View through the frosty window: a tall figure in a long coat placing a box in front of the door',
    'Same window view: the figure is suddenly gone, only falling snow; LEVIN steps back in shock',
  ], audio: [['LEVIN', 'Da draussen steht jemand!'], ['JOEL', 'Weg. Einfach weg.']] },
  c02: { shots: [
    'By candlelight at the table: PAPA untying the gold ribbon of an old wooden box, MAMA and MICHA leaning in',
    'Close-up: inside the box a golden pocket watch, an old iron key and a faded photograph',
    'Close-up of the photograph dated 2001 showing a family of six in a snowy village square',
    'MAMA holding the photo, her face turning pale, the others leaning in',
    'Extreme close-up of the family in the photo: they look exactly like today',
    'A wall clock in the living room, its hands jumping to 23:59 and stopping',
    'The kitchen clock and a phone screen also showing 23:59, frozen',
    'The pocket watch on the table, its second hand standing still',
    'Wide shot from behind: dark silhouettes of a family standing silent in a dark room, faces not visible, snow outside the window hanging motionless',
  ], audio: [
    ['ERZ', 'In der Schachtel: eine goldene Taschenuhr, ein Schlüssel – und ein Foto.'],
    ['MAMA', 'Das ist von 2001. Aber … das sind wir. Genau so wie heute.'],
    ['TIMON', 'Das ist unmöglich.'],
    ['ERZ', 'Und in diesem Moment blieben alle Uhren stehen.'],
    ['MICHA', 'Dreiundzwanzig Uhr neunundfünfzig.'],
  ] },
  d2a: { shots: [
    'TIMON turning the iron key in his hands, an engraving catching the light',
    'Extreme close-up of the engraving: «Kapelle am Berg – 1. Glocke»',
    'The key glowing faintly golden in TIMON\'s palm, frost forming around it',
  ], audio: [['TIMON', 'Kapelle am Berg. Erste Glocke.'], ['PAPA', 'Er ist eiskalt … und leuchtet.']] },
  d2b: { shots: [
    'MICHA studying the photo closely by candlelight',
    'Close-up of the photo background: an unknown boy with a long grey scarf among the villagers',
    'MICHA turning the photo, handwriting on the back: «Für die, die die Zeit retten werden.»',
  ], audio: [['MICHA', 'Wer ist der Junge da hinten?'], ['MICHA', 'Für die, die die Zeit retten werden.']] },
  c03: { shots: [
    'Wide shot from behind: a family in winter coats stepping out of a chalet onto the snowy street, faces not visible',
    'Empty village street, no people, no cars, snowflakes hanging motionless in the air',
    'Close-up: LEVIN touching a snowflake that floats frozen in mid-air',
    'Christmas lights on the houses pulsing slowly like a heartbeat',
    'Parked car with snow frozen mid-fall above it, perfectly still',
    'MAMA and PAPA exchanging a worried look, breath visible in the cold',
    'Wide shot from above: the family as small figures in the silent glowing village',
    'JOEL holding the pocket watch, it shows 23:59',
    'The family walking slowly toward the village centre, camera following behind',
  ], audio: [
    ['ERZ', 'Draussen war das Dorf verstummt. Kein Mensch. Kein Auto. Nur Stille.'],
    ['LEVIN', 'Der Schnee … er fällt nicht mehr.'],
    ['MAMA', 'Die Lichter. Hört ihr das? Wie ein Herzschlag.'],
    ['PAPA', 'Wir bleiben zusammen. Egal, was passiert.'],
  ] },
  d3a: { shots: [
    'Village square: a long set table with steaming food, chairs empty',
    'Church tower clock showing 23:59',
    'A huge dark shadow sliding across the house facades, the family ducking',
  ], audio: [['JOEL', 'Das Essen ist noch warm.'], ['MICHA', 'Da! Habt ihr das gesehen?']] },
  d3b: { shots: [
    'Snowy park with a frozen pond, golden lights floating above it',
    'Inside the floating lights: faint images of past Christmas evenings',
    'MAMA reaching toward a light, tears in her eyes, recognising a memory',
  ], audio: [['MAMA', 'Das sind Erinnerungen. Unsere … und fremde.']] },
  c04: { shots: [
    'Thick fog in a snowy lane, a silhouette slowly emerging',
    'ELIAS stepping out of the fog, grey scarf, gentle face',
    'The family stopping, PAPA instinctively stepping in front of the others',
    'MICHA holding up the photograph next to ELIAS: it is the same boy',
    'Close-up ELIAS, relieved smile: "You came. Finally."',
    'TIMON whispering to JOEL, both staring at ELIAS',
    'ELIAS pointing down the valley toward an old railway station',
    'The family looking at each other, deciding',
    'The family following ELIAS into the fog',
  ], audio: [
    ['ERZ', 'Aus dem Nebel trat ein junger Mann.'],
    ['MICHA', 'Das ist er. Der Junge vom Foto.'],
    ['ELIAS', 'Ihr seid gekommen. Endlich.'],
    ['PAPA', 'Wer bist du?'],
    ['ELIAS', 'Elias. Bitte, folgt mir zum alten Bahnhof. Uns bleibt nur eine Minute.'],
  ] },
  d4a: { shots: [
    'ELIAS and the family walking side by side, ELIAS talking softly',
    'LEVIN pulling off his burgundy beanie and handing it to ELIAS',
    'ELIAS putting the beanie on and smiling for the first time',
  ], audio: [['ELIAS', 'Mein Vater ist Uhrmacher. Er ist seit einer Ewigkeit verschwunden.'], ['LEVIN', 'Hier. Dir ist doch kalt.']] },
  d4b: { shots: [
    'The family following at a distance, hiding behind a lamp post',
    'ELIAS stopping in front of a shop window full of clocks',
    'ELIAS\'s reflection in the glass, quietly crying',
  ], audio: [['MAMA', 'Er weint.']] },
  c05: { shots: [
    'Snowed-in old mountain railway station at night, one lamp',
    'The family and ELIAS stepping onto the empty platform',
    'A distant whistle; everyone turning their heads',
    'A glowing old steam train arriving out of the snow, steam billowing',
    'The locomotive cab is empty, no driver',
    'Departure board flipping to «Bergkapelle – Abfahrt 23:59»',
    'Carriage doors opening by themselves with warm light inside',
    'JOEL and PAPA looking at each other',
    'Wide shot: the family in front of the glowing train',
  ], audio: [
    ['ERZ', 'Der alte Bahnhof war seit Jahren verlassen.'],
    ['SFX', 'Pfiff'],
    ['TIMON', 'Da ist kein Lokführer.'],
    ['ELIAS', 'Bergkapelle. Abfahrt 23 Uhr 59.'],
    ['PAPA', 'Also … steigen wir ein?'],
  ] },
  d5a: { shots: [
    'Inside an old train compartment, the family sitting, windows showing scenes of 2001 instead of landscape',
    'Train racing through the snowy night, sparks under the wheels',
    'Brakes screeching, train stopping at a dark intermediate station',
  ], audio: [['MICHA', 'Die Fenster zeigen 2001!'], ['SFX', 'Bremsen kreischen']] },
  d5b: { shots: [
    'The family struggling over snowy tracks toward a signal box',
    'PAPA finding an old lantern on a hook',
    'The lantern lighting itself, golden flame, PAPA amazed',
  ], audio: [['PAPA', 'Die brennt von selbst.']] },
  c06: { shots: [
    'Old station waiting room, frost spreading across the window glass',
    'A gigantic shadow gliding across the walls',
    'The family pressing together, MAMA holding MICHA',
    'Close-up: the pocket watch in JOEL\'s hand ticking loudly',
    'The shadow stretching toward them, lamps going out one by one',
    'ELIAS whispering: "It is time itself."',
    'Icicles forming on the ceiling in seconds',
    'PAPA pointing to two exits',
    'JOEL looking down at the ticking watch, determined',
  ], audio: [
    ['ERZ', 'Im Wartesaal gefror das Glas.'],
    ['ELIAS', 'Das ist der Schatten. Die Zeit selbst will uns aufhalten.'],
    ['JOEL', 'Die Uhr tickt wieder!'],
    ['PAPA', 'Wir müssen hier raus.'],
  ] },
  d6a: { shots: [
    'Chase along the platform, sparks flying, the family running',
    'Icicles shattering behind them',
    'The family jumping off the platform into the snowy forest',
  ], audio: [['PAPA', 'Lauft!']] },
  d6b: { shots: [
    'The family crouching behind wooden benches, holding their breath',
    'MICHA with closed eyes whispering a prayer',
    'The shadow passing by, flinching as if blinded by a soft light',
  ], audio: [['MICHA', 'Lieber Gott, bitte beschütze uns.']] },
  c07: { shots: [
    'Violent blizzard on a mountain path, near-zero visibility',
    'The family pushing forward against the wind, scarves flapping',
    'ELIAS slipping and falling in the snow, clutching his foot',
    'MAMA kneeling next to ELIAS',
    'Far above, the faint warm light of a mountain chapel through the storm',
    'JOEL pointing up at the light',
    'PAPA raising the lantern',
    'The family looking at each other in the storm',
    'Wide shot: tiny figures in the blizzard below the glowing chapel',
  ], audio: [
    ['ERZ', 'Dann brach der Sturm los.'],
    ['ELIAS', 'Mein Fuss … geht ohne mich weiter.'],
    ['MAMA', 'Kommt nicht in Frage.'],
    ['JOEL', 'Da oben! Die Kapelle!'],
  ] },
  d7a: { shots: [
    'All six supporting ELIAS, step by step uphill',
    'With each step the storm visibly weakening',
    'The snowfall turning gentle around the group',
  ], audio: [['ERZ', 'Mit jedem gemeinsamen Schritt wurde der Sturm schwächer.']] },
  d7b: { shots: [
    'PAPA and JOEL carrying ELIAS between them',
    'MAMA, LEVIN, TIMON and MICHA breaking a path with the lantern, calling out',
    'The two groups meeting again in front of the chapel door',
  ], audio: [['TIMON', 'Hier entlang!'], ['MAMA', 'Wir sind da!']] },
  c08: { shots: [
    'Chapel door opening, golden light spilling out',
    'A gigantic machine of brass gears and glass filling the chapel',
    'The family walking in, awed, gears reflecting in their eyes',
    'The UHRMACHER standing in front of the machine, back turned',
    'The UHRMACHER turning around, tired eyes behind round spectacles',
    'ELIAS and the UHRMACHER looking at each other',
    'Close-up: an old photo of a smiling woman pinned to the machine',
    'The UHRMACHER touching the photo gently',
    'Wide shot of the chapel, family facing the old man',
  ], audio: [
    ['ERZ', 'In der Kapelle wartete der verschwundene Uhrmacher.'],
    ['ELIAS', 'Vater.'],
    ['UHRMACHER', 'Zweitausendeins habe ich meine Frau verloren.'],
    ['UHRMACHER', 'Ich wollte unseren letzten glücklichen Weihnachtsabend festhalten. Für immer.'],
  ] },
  d8a: { shots: [
    'UHRMACHER speaking with tears in his eyes',
    'UHRMACHER holding up the same 2001 photo',
    'MAMA and PAPA looking at the photo, understanding',
  ], audio: [['UHRMACHER', 'Ich wollte die Liebe festhalten – und habe meinen Sohn darin eingesperrt.'], ['UHRMACHER', 'Ihr wart damals zufällig hier zu Gast.']] },
  d8b: { shots: [
    'ELIAS stepping forward, guilty look',
    'ELIAS speaking to the family',
    'The family looking at each other, nodding',
  ], audio: [['ELIAS', 'Ich habe euch die Schachtel geschickt.'], ['ELIAS', 'Nur eine Familie, die wirklich zusammenhält, kann die Maschine stoppen.']] },
  c09: { shots: [
    'The machine starting to shake, gears grinding, sparks',
    'The shadow returning, filling the chapel ceiling',
    'The UHRMACHER sinking to his knees',
    'ELIAS: "The shadow is his grief."',
    'Through the roof window: a golden star on the chapel roof',
    'Close-up: the empty slot at the heart of the machine, shaped like a pocket watch',
    'JOEL holding the pocket watch',
    'PAPA looking up at the star',
    'The family in a circle, deciding',
  ], audio: [
    ['ERZ', 'Die Maschine begann zu beben.'],
    ['ELIAS', 'Der Schatten … das ist seine Trauer.'],
    ['PAPA', 'Der Stern auf dem Dach …'],
    ['JOEL', '… oder die Uhr im Herzen der Maschine.'],
  ] },
  d9a: { shots: [
    'TIMON, MICHA and PAPA climbing onto the snowy chapel roof',
    'TIMON touching the golden star',
    'The star blazing, flooding the whole valley with warm gold',
  ], audio: [['TIMON', 'Jetzt!']] },
  d9b: { shots: [
    'JOEL placing the pocket watch into the machine',
    'All gears stopping at once',
    'The gears starting to glow and turn backwards',
  ], audio: [['JOEL', 'Bitte funktioniere.']] },
  c10: { shots: [
    'Pocket watch close-up: 23:59 and 59 seconds',
    'Golden lights of memories floating through the chapel',
    'Inside the lights: the UHRMACHER and his wife at Christmas',
    'ELIAS looking at the family',
    'Close-up ELIAS: "You have to decide."',
    'The family joining hands',
    'Slow circle shot around the family in the golden light',
    'Final close-up: MAMA\'s eyes reflecting the lights',
    'Freeze: the watch hand trembling right before midnight',
  ], audio: [
    ['ERZ', 'Eine Sekunde vor Mitternacht.'],
    ['ELIAS', 'Ihr müsst entscheiden.'],
  ] },
  e11a: { shots: [
    'The family opening their hands, golden lights rising',
    'The lights rising above the valley',
    'Church bells swinging, ringing',
    'Pocket watch jumping to 00:00',
    'The village waking up: people in windows, snow falling again',
    'The UHRMACHER embracing ELIAS',
    'UHRMACHER: "Love is not held. It is passed on."',
    'Wide shot: bright Christmas star above the chapel',
  ], audio: [
    ['ERZ', 'Die Familie liess die Lichter frei.'],
    ['SFX', 'Glocken'],
    ['UHRMACHER', 'Liebe hält man nicht fest. Man schenkt sie weiter.'],
    ['ERZ', 'Frohe Weihnachten.'],
  ] },
  e12a: { shots: [
    'Credits background: snowy valley at dawn',
    'Credits background: chapel with star',
    'Home again: living room, the family coming back in',
    'Close-up of the 2001 photo on the table',
    'In the photo ELIAS is now standing laughing in the middle of the family',
  ], audio: [['ERZ', 'Abspann.']] },
  e11b: { shots: [
    'The family laying their hands together on the pocket watch',
    'Gently turning the hands forward together',
    'The machine falling silent',
    'The shadow transforming into warm light',
    'The UHRMACHER understanding, tears and a smile',
    'UHRMACHER and ELIAS together, peaceful',
    'Midnight: bells ringing over the valley',
    'Wide shot: peaceful snowy village, star above',
  ], audio: [
    ['ERZ', 'Gemeinsam drehten sie die Zeiger weiter.'],
    ['UHRMACHER', 'Die Uhr war nie ein Gefängnis. Sie war ein Geschenk – Zeit, die man miteinander teilt.'],
    ['SFX', 'Glocken'],
    ['ERZ', 'Mitternacht. Frieden.'],
  ] },
  e12b: { shots: [
    'Credits background: snowy valley at dawn',
    'Credits background: chapel and calm sky',
    'Home: Christmas tree, a small package underneath',
    'Hands opening the package: the golden pocket watch ticking',
    'Close-up engraving: «Danke. Elias.»',
  ], audio: [['ERZ', 'Abspann.']] },
};


// Dialoge passend zu den Charakteren (FILM_CHARACTERS.json) – ersetzt die alten Zeilen
const AUDIO = {
  c01: [
    ['ERZ', 'Vierundzwanzigster Dezember. Ein Chalet in den Bergen. Familie Nigg. Ein Abend wie jedes Jahr …'],
    ['ERZ', '… dachten sie.'],
    ['MICHA', 'Jaaa! Das ist das beste Geschenk überhaupt! Timon, schau!'],
    ['TIMON', 'Krass. Du hast Socken bekommen. Herzliche Gratulation.'],
    ['PAPA', 'Wisst ihr, warum der Weihnachtsbaum nie krank wird? Er hat immer Nadeln dabei.'],
    ['MAMA', 'Schatz. Jedes Jahr. Jedes. Jahr.'],
    ['SFX', 'Licht flackert, Stromausfall'],
    ['ERZ', 'Um dreiundzwanzig Uhr achtundfünfzig ging das Licht aus.'],
    ['SFX', 'Dreimal Klopfen'],
    ['JOEL', 'Bleibt hinter mir.'],
  ],
  d1a: [['PAPA', 'Hallo? … Da ist niemand.'], ['JOEL', 'Die Spuren hören einfach auf. Als wäre er weggeflogen.'], ['MICHA', 'Da liegt was! Ein Paket!']],
  d1b: [['LEVIN', 'Da! Da draussen steht jemand!'], ['JOEL', 'Wo? … Weg. Einfach weg.'], ['TIMON', 'Okay. Ich schlaf heute nicht.']],
  c02: [
    ['ERZ', 'Die Schachtel war alt. Älter, als sie hätte sein dürfen.'],
    ['LEVIN', 'Eine Taschenuhr, ein Schlüssel … und ein Foto.'],
    ['MAMA', 'Das ist von 2001. Aber … das sind wir. Genau so wie heute.'],
    ['TIMON', 'Mami, du siehst darauf jünger aus als jetzt. Nicht böse gemeint.'],
    ['MAMA', 'Danke, Timon. Du hast ab sofort Abwaschdienst. Nicht böse gemeint.'],
    ['ERZ', 'Und in diesem Moment … blieben alle Uhren stehen.'],
    ['MICHA', 'Das Handy auch! Dreiundzwanzig Uhr neunundfünfzig!'],
    ['PAPA', 'Ganz ruhig. Wir finden heraus, was hier los ist. Zusammen.'],
  ],
  d2a: [['TIMON', 'Da ist was eingraviert. Kapelle am Berg. Erste Glocke.'], ['PAPA', 'Der Schlüssel ist eiskalt … und er leuchtet.'], ['LEVIN', 'Das ist ein Hinweis. Jemand will, dass wir dorthin gehen.']],
  d2b: [['MICHA', 'Wartet! Wer ist der Junge da hinten mit dem Schal?'], ['MICHA', 'Und hinten steht was: Für die, die die Zeit retten werden.'], ['TIMON', 'Super. Kein Druck oder so.']],
  c03: [
    ['ERZ', 'Draussen war das Dorf verstummt. Kein Mensch. Kein Auto. Kein Laut.'],
    ['LEVIN', 'Der Schnee … er fällt nicht mehr. Er hängt einfach in der Luft.'],
    ['MICHA', 'Das ist wie ein Spiel auf Pause!'],
    ['JOEL', 'Nur dass wir keinen Controller haben.'],
    ['MAMA', 'Hört ihr das? Die Lichter … wie ein Herzschlag.'],
    ['PAPA', 'Wir bleiben zusammen. Egal, was passiert. Verstanden?'],
    ['ALLE', 'Verstanden.'],
  ],
  d3a: [['JOEL', 'Das Essen ist noch warm. Wo sind alle hin?'], ['TIMON', 'Wenn niemand mehr da ist … darf ich dann das Dessert?'], ['MICHA', 'Da! Habt ihr das gesehen? Ein Schatten!']],
  d3b: [['MAMA', 'Das sind Erinnerungen. Unsere … und fremde.'], ['PAPA', 'Schau. Das ist Michas erstes Weihnachten.'], ['MAMA', 'Er hat den ganzen Abend nur das Papier gegessen.']],
  c04: [
    ['ERZ', 'Aus dem Nebel trat ein junger Mann.'],
    ['JOEL', 'Stopp. Keinen Schritt weiter.'],
    ['MICHA', 'Das ist er! Der Junge vom Foto!'],
    ['ELIAS', 'Ihr seid gekommen. Endlich.'],
    ['PAPA', 'Wer bist du?'],
    ['ELIAS', 'Elias. Ich warte seit fünfundzwanzig Jahren auf euch.'],
    ['TIMON', 'Fünfundzwanzig Jahre? Für das siehst du aber frisch aus.'],
    ['ELIAS', 'Bitte. Folgt mir zum alten Bahnhof. Uns bleibt nur eine Minute.'],
    ['LEVIN', 'Eine Minute, die nie vorbeigeht. Gehen wir.'],
  ],
  d4a: [['ELIAS', 'Mein Vater ist Uhrmacher. Er ist seit einer Ewigkeit verschwunden.'], ['LEVIN', 'Hier. Nimm meine Mütze. Dir ist doch kalt.'], ['ELIAS', '… Danke. Das hat lange niemand mehr für mich getan.']],
  d4b: [['MICHA', 'Pssst! Er bleibt stehen.'], ['MAMA', 'Er weint.'], ['PAPA', 'Manchmal braucht man nicht Worte. Nur jemanden, der bleibt.']],
  c05: [
    ['ERZ', 'Der alte Bahnhof war seit Jahren verlassen.'],
    ['SFX', 'Pfiff aus der Ferne'],
    ['MICHA', 'Ein Zug! Ein echter Dampfzug!'],
    ['TIMON', 'Da ist kein Lokführer. Genau. Kein. Lokführer.'],
    ['ELIAS', 'Bergkapelle. Abfahrt dreiundzwanzig Uhr neunundfünfzig.'],
    ['JOEL', 'Wenn das eine Falle ist, gehe ich zuerst.'],
    ['PAPA', 'Also … steigen wir ein? Ich hoffe, die nehmen Halbtax.'],
  ],
  d5a: [['MICHA', 'Die Fenster zeigen 2001! Da sind wir!'], ['LEVIN', 'Der Zug fährt nicht durch die Berge. Er fährt durch die Zeit.'], ['SFX', 'Bremsen kreischen']],
  d5b: [['PAPA', 'Da hängt eine Laterne.'], ['PAPA', 'Sie … brennt von selbst.'], ['MAMA', 'Dann nehmen wir sie mit. Licht können wir brauchen.']],
  c06: [
    ['ERZ', 'Im Wartesaal gefror das Glas. Und dann kam er.'],
    ['MAMA', 'Micha, zu mir. Sofort.'],
    ['ELIAS', 'Das ist der Schatten. Die Zeit selbst will uns aufhalten.'],
    ['JOEL', 'Die Uhr tickt wieder! Hört ihr das?'],
    ['LEVIN', 'Zwei Ausgänge. Links das Gleis, rechts der Wald. Wir haben Sekunden.'],
    ['PAPA', 'Wir müssen hier raus. Jetzt.'],
  ],
  d6a: [['PAPA', 'Lauft! Lauft!'], ['JOEL', 'Timon, Hand! Ich lass dich nicht los!'], ['TIMON', 'Ich hasse Sport. Ich hasse Sport!']],
  d6b: [['MICHA', 'Lieber Gott, bitte beschütze uns.'], ['SFX', 'Der Schatten zieht vorbei'], ['MAMA', 'Er ist weg. Du warst so mutig, Micha.']],
  c07: [
    ['ERZ', 'Dann brach der Sturm los.'],
    ['ELIAS', 'Mein Fuss … Geht ohne mich weiter.'],
    ['MAMA', 'Kommt nicht in Frage. Bei uns wird niemand zurückgelassen.'],
    ['JOEL', 'Da oben! Die Kapelle!'],
    ['LEVIN', 'Papi, die Laterne nach vorne. Wir gehen in einer Reihe, jeder hält den vor sich.'],
    ['PAPA', 'Gute Idee. Alle zusammen. Los.'],
  ],
  d7a: [['ERZ', 'Und mit jedem gemeinsamen Schritt … wurde der Sturm schwächer.'], ['MICHA', 'Es wird leiser! Es funktioniert!']],
  d7b: [['TIMON', 'Hier entlang! Ich seh die Tür!'], ['MAMA', 'Wir sind da. Wir sind alle da.']],
  c08: [
    ['ERZ', 'In der Kapelle wartete der verschwundene Uhrmacher.'],
    ['LEVIN', 'Wahnsinn. Die ganze Maschine … jedes Zahnrad ist eine Sekunde.'],
    ['ELIAS', 'Vater.'],
    ['UHRMACHER', 'Elias? … Mein Junge.'],
    ['UHRMACHER', 'Zweitausendeins habe ich meine Frau verloren.'],
    ['UHRMACHER', 'Ich wollte unseren letzten glücklichen Weihnachtsabend festhalten. Für immer.'],
  ],
  d8a: [['UHRMACHER', 'Ich wollte die Liebe festhalten … und habe meinen Sohn darin eingesperrt.'], ['UHRMACHER', 'Ihr wart damals zufällig hier zu Gast.'], ['PAPA', 'Trauer ist nur Liebe, die nicht weiss, wohin.']],
  d8b: [['ELIAS', 'Ich habe euch die Schachtel geschickt.'], ['ELIAS', 'Nur eine Familie, die wirklich zusammenhält, kann die Maschine stoppen.'], ['TIMON', 'Dann hast du Glück. Wir streiten zwar viel … aber wir halten zusammen.']],
  c09: [
    ['ERZ', 'Die Maschine begann zu beben.'],
    ['ELIAS', 'Der Schatten … das ist seine Trauer!'],
    ['JOEL', 'Alle zurück! Ich halte ihn auf!'],
    ['LEVIN', 'Zwei Wege. Der Stern auf dem Dach – oder die Uhr im Herzen der Maschine.'],
    ['PAPA', 'Was sagt ihr?'],
    ['MAMA', 'Wir entscheiden gemeinsam. Wie immer.'],
  ],
  d9a: [['MICHA', 'Ich klettere am schnellsten!'], ['PAPA', 'Langsam, Micha! Ich bin direkt hinter dir.'], ['TIMON', 'Jetzt!']],
  d9b: [['LEVIN', 'Sie passt genau. Joel, du musst sie reindrücken.'], ['JOEL', 'Bitte funktioniere. Nur dieses eine Mal.']],
  c10: [
    ['ERZ', 'Eine Sekunde vor Mitternacht.'],
    ['UHRMACHER', 'Das ist sie. Meine Frau. Unser letzter Abend.'],
    ['ELIAS', 'Ihr müsst entscheiden.'],
    ['MICHA', 'Ich hab ein bisschen Angst.'],
    ['JOEL', 'Ich bin da, Kleiner. Wir alle sind da.'],
    ['MAMA', 'Was auch passiert – ich bin so stolz auf euch.'],
  ],
  e11a: [
    ['ERZ', 'Die Familie liess die Lichter frei.'],
    ['SFX', 'Glocken'],
    ['MICHA', 'Es schneit wieder!'],
    ['UHRMACHER', 'Liebe hält man nicht fest. Man schenkt sie weiter.'],
    ['PAPA', 'Und wisst ihr, was das Schönste ist? Wir haben keine Minute verpasst.'],
    ['ERZ', 'Frohe Weihnachten.'],
  ],
  e12a: [['TIMON', 'Und? Wer macht jetzt den Abwasch?'], ['ALLE', 'Timon!']],
  e11b: [
    ['ERZ', 'Gemeinsam drehten sie die Zeiger weiter.'],
    ['UHRMACHER', 'Die Uhr war nie ein Gefängnis. Sie war ein Geschenk. Zeit, die man miteinander teilt.'],
    ['SFX', 'Glocken'],
    ['LEVIN', 'Mitternacht. Wir haben es geschafft.'],
    ['ERZ', 'Mitternacht. Und Frieden.'],
  ],
  e12b: [['MICHA', 'Da ist noch ein Päckli unter dem Baum!'], ['MAMA', 'Danke, Elias.']],
};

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

const DUR = { c: 65, d: 20, e11: 60, e12: 40 };
const durOf = (id) => (id.startsWith('e12') ? DUR.e12 : id.startsWith('e11') ? DUR.e11 : id.startsWith('c') ? DUR.c : DUR.d);

if (process.argv[1].endsWith('film-plan.mjs')) {
  const sp = 'public/story.json';
  const st = JSON.parse(fs.readFileSync(sp, 'utf8'));
  const out = { style: STYLE, cast: CAST, hintergruende: BACKGROUNDS, regeln: ['Erfundene Darsteller, keine echten Familienfotos', 'Je Shot ca. 6–7 s (Dienste liefern 5–10 s), Bild-zu-Video mit Startbild', 'Nie Platzhalter als fertigen Film ausgeben'], szenen: {} };
  for (const [id, n] of Object.entries(st.nodes)) {
    const d = S[id]; if (!d) throw new Error('fehlt ' + id);
    n.duration = durOf(id);
    out.szenen[id] = { titel: n.title, dauer: n.duration, audio: AUDIO[id] || d.audio, shots: d.shots.map((p, i) => ({ id: `${id}_${String(i + 1).padStart(2, '0')}`, prompt: p, status: 'offen', dienst: '' })) };
  }
  st.note = 'Gekürzte Fassung: jede Route ca. 15½ Minuten (10 Hauptszenen à 65 s, 9 Entscheidungen à 20 s, Ende 60 s + Abspann 40 s). Dateien unter media/film/. Fehlende Videos werden im Vorbereitungsmodus rot markiert.';
  fs.writeFileSync(sp, JSON.stringify(st, null, 2));
  fs.writeFileSync('FILM_SHOTS.json', JSON.stringify(out, null, 1));
  const n = Object.values(out.szenen).reduce((a, s) => a + s.shots.length, 0);
  console.log('Shots', n, 'Route A s', [...'c01 d1a c02 d2a c03 d3a c04 d4a c05 d5a c06 d6a c07 d7a c08 d8a c09 d9a c10 e11a e12a'.split(' ')].reduce((a, k) => a + st.nodes[k].duration, 0));
}
