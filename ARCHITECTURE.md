# Architektur

- `server.mjs` – Node-Server ohne Abhängigkeiten: statische Dateien, Echtzeit über Server-Sent-Events (`/api/stream`) und `/api/action`, Uploads, Login, Geräte-Freigabe, Sicherheits-Header. Speichert `data/state.json` und `data/secret.json` (Rechte 600).
- `public/js/engine.js` – gemeinsamer Zustand und Reducer `apply()` (Server und Browser identisch) plus `viewFor()` (blendet Geheimes aus: Antworten, Lösungen, Tabu-Karten, fremde Missionen, PIN).
- `public/js/game.js` – Logik der 6 Spielshow-Spiele. `content.js` – alle Fragen und Missionen.
- `public/js/escape.js` – Escape-Room-Logik und Lösungsweg-Test. `tv-escape.js` – Hütte, Inventar, Nahansichten.
- `public/js/tv.js` + `tv-game.js`, `tv-extra.js` – Fernseher (Bühne, Spielshow, Umschläge, Glücksrad, Moderator).
- `public/js/host.js` – Regie. `phone.js` – Handy. `cert.js` – Siegerurkunde.
- `public/js/fx.js` – Canvas-Szenen (Schnee, Licht, Kamin …). `audio.js` – Musikplayer, Lautstärke-Kanäle, synthetische Effekte, Atmosphäre, Sprachausgabe.
- Einzelgerätemodus (GitHub-Webseite): gleicher Reducer in `localStorage`, Medien in IndexedDB, TV und Regie über BroadcastChannel.
