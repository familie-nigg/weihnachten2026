# Christmas Experience 2026 – Familie Nigg

Web-App (PWA) für den Weihnachtsabend am 24.12.2026 mit **TV-Ansicht**, **Regie am Laptop** und **Handys per QR-Code**.
Läuft lokal im WLAN, auch ohne Internet. Es braucht keine Installation von Paketen, nur Node.js.

## 0. Als GitHub-Webseite

Die App ist als GitHub-Webseite veröffentlicht: **https://familie-nigg.github.io/weihnachten2026/**

Beim ersten Mal muss die Webseite einmal eingeschaltet werden: Repository → **Settings → Pages → Source: «GitHub Actions»**. Danach wird sie nach jeder Änderung automatisch aktualisiert.

Beim ersten Öffnen legst du dein **Admin-Passwort** fest (mind. 8 Zeichen). Danach fragt die Regie in jedem neuen Tab danach. Das Passwort ist nur als Hash in deinem Browser gespeichert.

Auf der GitHub-Webseite läuft die App im **Ein-Geräte-Modus**:
- TV und Regie laufen im selben Browser (z. B. Laptop am TV, Regie in einem zweiten Fenster).
- **Handys können sich dort nicht verbinden**, weil GitHub nur Dateien ausliefert und keinen Server betreibt. Die Spiele gibst du als Gastgeber in der Regie für alle ein.
- Hochgeladene Musik, Fotos und Videos bleiben **nur in deinem Browser** und kommen nie ins Internet.

Für Handys mit QR-Code startest du den Server auf dem Laptop (Abschnitt 1).

## 1. Starten (mit Handys)

1. Node.js 18 oder neuer installieren (https://nodejs.org, LTS).
2. Den Ordner entpacken und starten:
   - **Mac:** Doppelklick auf `start.command` (beim ersten Mal: Rechtsklick → Öffnen).
   - **Windows:** Doppelklick auf `start.bat`.
   - **Terminal:** `node server.mjs`
3. Im Terminal stehen danach die Adressen:
   - `http://localhost:8080/#/host` öffnet die **Regie**. Beim ersten Mal legst du dort dein **Admin-Passwort** fest. Das geht nur direkt am Laptop. Danach kommt **nur mit diesem Passwort** jemand in die Regie, auch am Laptop selbst. Die Regie auf deinem Handy: `http://<IP>:8080/#/host` öffnen und mit dem Passwort anmelden.
   - **TV-Link** ist für den Fernseher, z. B. einen Laptop am TV über HDMI oder den Browser eines Smart-TV. Er zeigt nur an und kann nichts steuern.
   - Passwort vergessen? Server stoppen und `node server.mjs --reset-admin` starten.
4. Auf dem TV den Bildschirm einmal antippen bzw. klicken. Erst dann erlaubt der Browser Ton und Vollbild. Danach ist auf dem TV nichts mehr zu bedienen.

Tastatur auf dem TV: `→` nächster Punkt · `P` Pause · `F` Vollbild · `H` Regie öffnen.

## 2. Handys verbinden

- Laptop und Handys müssen **im selben WLAN** sein.
- Den QR-Code scannen, der auf dem TV (Startbild und Missionen) und in der Regie unter «Beitreten» steht.
- Namen antippen. Es braucht kein Konto und keine Installation.
- Der Gastgeber muss jedes neue Handy in der Regie mit **«Zulassen»** freigeben. Vorher sieht das Handy nichts vom Abend und kann nichts eingeben.
- Der QR-Code enthält eine 6-stellige Raum-PIN. Fremde ohne PIN kommen nicht einmal bis zur Anfrage.
- Wenn ein Handy die Verbindung verliert, verbindet es sich selbst wieder. Antworten werden nur einmal gezählt.
- Funktioniert der QR-Code nicht, prüfe die Firewall: Port 8080 muss im privaten Netz erlaubt sein (Windows fragt beim ersten Start).

**Ohne Server:** Öffnest du die App nur in einem Browser, läuft sie im Ein-Geräte-Modus. TV und Regie sind dann zwei Fenster am gleichen Computer, die Handys entfallen. Die Spiele kann der Host stellvertretend bedienen.

## 3. Als App installieren (optional)

Im WLAN funktioniert alles über `http`. Damit sich die App auf dem Handy «installieren» lässt, braucht es HTTPS:

```
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -days 60 -keyout certs/key.pem -out certs/cert.pem -subj "/CN=weihnachten"
```

Danach läuft zusätzlich `https://<IP>:8443`. Das Zertifikat ist selbst signiert, deshalb muss man die Warnung im Browser einmal bestätigen.
Online-Betrieb: Wenn der Server unter einer HTTPS-Adresse erreichbar ist, trägst du diese in der Regie unter *Einstellungen → Öffentliche Adresse* ein. Der QR-Code zeigt dann diese Adresse.

## 4. Medien – was du selbst liefern musst

Alles lässt sich in der Regie hochladen. Alternativ legst du die Dateien direkt in `media/`. Unter **Regie → Vorbereitung** ist alles Fehlende rot markiert.

| Was | Wohin | Hinweis |
|---|---|---|
| Musik (5 Kategorien) | Regie → Musikbibliothek | nur eigene, lizenzierte Dateien (mp3/m4a). Spotify nur als Link |
| Lieder (O du fröhliche, Ihr Kinderlein kommet, Kommet ihr Hirten, Stille Nacht) | Regie → Lieder & Timecodes | Instrumental-Aufnahme hochladen, danach im **Timecode-Editor** jede Zeile antippen (Leertaste) |
| Kinofilm «CHRISTMAS: 23:59» | `media/film/<id>.mp4` (+ `<id>.vtt` Untertitel) | 29 Clips (c01–c10, d1a/d1b … d9a/d9b, e11a/e12a, e11b/e12b); Liste in Regie → Kinofilm 23:59; Struktur in `public/story.json` |
| Intro-Video (optional) | Regie → Inhalte → Intro | ohne Video läuft das programmierte Kino-Intro (ca. 90 s) |
| Moderator-Stimme | Regie → Inhalte → Moderator | eine MP3 pro Anlass (z. B. ElevenLabs) |
| Weihnachtsbuch | Regie → Inhalte → Buch | Seitenbilder/Texte (optional, ihr lest aus dem echten Buch) |

Fotos und Videos von Personen bitte nur mit deren Einverständnis verwenden.

## 5. Ehrliche Grenzen

- **Der interaktive Film ist nicht gedreht.** Player, Entscheidungen, beide Enden, Untertitel und der Import sind fertig und getestet. Die Videoclips selbst müsst ihr produzieren. Fehlende Szenen zeigt der TV als Texttafel mit Inhalt. Der Host kann weiterschalten, so bleibt die Geschichte trotzdem spielbar.
- **Es ist keine Musik dabei.** Glocken und die Intro-Musik werden lizenzfrei direkt im Browser erzeugt.
- **Netflix und Spotify** werden nur verlinkt, eine Steuerung findet nicht statt. Ob die 5 Filme in der Schweiz verfügbar sind, prüft ihr vorher. Die Links öffnen die Netflix-Suche.
- **Liedtexte** (gemeinfrei) sind fertig. Die Zeitmarken entstehen erst mit eurer Aufnahme. Ohne sie schaltet der Host die Zeilen von Hand weiter.
- **Schrift Cinzel:** Mit Internet wird sie automatisch geladen. Für den Offline-Betrieb `Cinzel.ttf` (Google Fonts, OFL) in `public/fonts/` legen. Montserrat ist bereits dabei.
- Spielshow, Escape-Room, Missions-Auflösung und Bescherung sind nach bestem Ermessen umgesetzt, weil die Vorgabe ab Abschnitt 16 abgeschnitten war. Inhalte (Fragen, Rätsel, Missionen) sind in der Regie unter *Inhalte* frei editierbar.

## 6. Sicherheit – so kommt nur eure Familie hinein

- **Freigabe durch den Gastgeber:** Jedes Handy braucht dein «Zulassen» in der Regie. Mit «Entfernen» wirfst du ein Gerät jederzeit hinaus.
- **6-stellige PIN** aus echtem Zufall. Nach 5 falschen Versuchen ist das Gerät gesperrt, zuerst für 1 Minute, danach jeweils doppelt so lange, höchstens für 60 Minuten. Mit «Neue PIN» werden alle alten QR-Codes ungültig.
- **Nur du bist Admin:** Die Regie ist mit deinem Admin-Passwort geschützt, auch am Laptop selbst. Das Passwort wird nur als scrypt-Hash gespeichert, nie im Klartext. Nach 5 falschen Passwörtern wird die Anmeldung für alle Geräte gesperrt, zuerst für 30 Sekunden, danach immer länger. «Passwort ändern» in den Einstellungen meldet alle anderen Admin-Geräte ab.
- **Schlüssel:** Nach der Anmeldung erhält nur dein Gerät einen geheimen Schlüssel (192 Bit). Der TV hat einen eigenen Schlüssel, der nur anzeigen und nichts steuern kann. Beides liegt in `data/secret.json` (nur für dich lesbar) und nie auf GitHub.
- **Ohne Schlüssel kein TV-Bild:** Fremde Geräte sehen nur die Beitrittsseite.
- **Schutz gegen fremde Webseiten:** Content-Security-Policy, keine Einbettung in fremde Seiten, und Anfragen von anderen Webseiten werden abgelehnt.
- **Uploads:** nur für den Gastgeber, nur Musik, Videos, Bilder und Untertitel, maximal 4 GB. Keine HTML- oder Skript-Dateien.
- **Private Daten:** Missionen und Antworten sieht jedes Handy nur für sich. Spielstand, Schlüssel und Medien landen nie auf GitHub (`.gitignore`).
- **Am sichersten** betreibst du den Server nur im eigenen WLAN (Standard). Das WLAN-Passwort ist dabei die erste Schutzschicht, deshalb kein Gäste-WLAN ohne Passwort verwenden. Gib den Server nicht über eine Portweiterleitung im Router ins Internet frei.
- **Online-Betrieb** nur hinter einem HTTPS-Proxy und mit `BEHIND_PROXY=1 node server.mjs`. Dann hat «localhost» keine Sonderrechte mehr.

## 7. Daten

- Der Fortschritt wird laufend in `data/state.json` gespeichert. Ein Absturz oder Neustart setzt dort fort.
- `data/secret.json` enthält den Host-Schlüssel. Diese Datei nicht weitergeben.
- Unter Regie → Einstellungen gibt es Export, Import und Zurücksetzen.
- Den Ablauf ohne Familie kannst du im **Testmodus** durchspielen.

## 8. Weitere Dokumente
- `PROJECT_STATUS.md` – was fertig ist und was noch fehlt
- `ESCAPE_ROOM_SOLUTIONS.md` – Lösungsheft (nur Gastgeber!)
- `MEDIA_GUIDE.md`, `TEST_CHECKLIST.md`, `ARCHITECTURE.md`
- `QUESTIONS.json`, `MISSIONS.json`, `FILM_MANIFEST.json`

## Am 24. über die GitHub-Webseite (ohne Laptop-Server)
1. Am Laptop die Webseite öffnen → **Regie** (Admin-Passwort). Die Regie ist jetzt der «Server»: Solange dieser Tab offen ist, laufen Handys und TV.
2. **Vorbereitung → «Medienordner wählen»** → Ordner `weihnachten2026/media` wählen. Film, Stimmen und Hintergründe bleiben privat in diesem Browser.
3. **TV-Fenster öffnen** und per HDMI auf den Fernseher ziehen (Vollbild).
4. Handys scannen den **QR-Code** (Regie oder TV) und werden in der Regie mit «Zulassen» freigegeben.
- Verbindung: Supabase Realtime (Projekt grizzlys-live, nur ein geheimer Kanal – keine Tabellen, keine Grizzlys-Daten). Jede Nachricht ist verschlüsselt (ECDH + AES-GCM); der QR-Code enthält den Fingerabdruck der Regie.
- Urkunde: Der Sieger tippt am Handy auf «Urkunde teilen / speichern».
