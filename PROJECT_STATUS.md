# Projektstatus – CHRISTMAS EXPERIENCE 2026 (Stand 10.12.2026)

## Fertig und getestet
- Drei Ansichten: Fernseher, Regie (Admin mit Passwort), Smartphones (echte Echtzeit über den Laptop-Server, Freigabe jedes Handys durch den Admin)
- Ablauf ab 17:30, 14 Programmpunkte, Bescherung immer zuletzt, alles pausier- und überspringbar (ausser Bescherung). Jahresrückblick entfernt.
- **Spielshow (6 Spiele):** Familienquiz (Namen oder freie Antworten, eigene Fragen in der Regie), Weihnachtsmillionär (60 Fragen in 10 Stufen, 50:50, Familienjoker mit Abstimmung am Handy, Frage tauschen, Aussteigen, Sicherheitsstufen), Schätz-Challenge (42 Fragen, 150/100/50, gleiche Punkte bei Gleichstand), Tabu (80 Karten, Teams pro Runde neu ausgelost, 60 s, Begriff nie am TV, +25 je Teammitglied), Bibelquiz (50 Fragen mit Bibelstelle), 5-Sekunden-Challenge (60 Aufgaben, grosser Countdown, Rotation). Punkte manuell korrigierbar, Verlauf, Spieler-Modus (Admin spielt mit, Lösungen versteckt), Siegerehrung mit Ranglisten-Enthüllung, Podest, Pokal, Konfetti, druckbare Siegerurkunde (PDF über Druckdialog).
- **Escape-Room:** klickbare Berghütte, Inventar, Kombinieren, 8 verbundene Rätsel, 3 Hinweisstufen, Lösungsheft, Sackgassen-Test.
- **Missionen:** 60 Missionen in 5 Kategorien, 3 pro Person aus verschiedenen Kategorien, privat am Handy (eigenes Abhaken), Auflösung mit 3 Umschlägen pro Person, +100 pro bestätigter Mission.
- **Bescherung:** 3D-Glücksrad mit Ticken, jede Person genau einmal, Rückgängig, manuelle Wahl, Ansage pro Person, danach «Frohe Weihnachten, Familie Nigg.» und Kaminmodus.
- **Moderator:** pro Anlass Text und Sprachaufnahme (ElevenLabs-MP3) hochladbar, Sprechtempo, abschaltbar, schweigt bei Essen/Gebet/Liedern/Film. Ohne Aufnahme spricht die Computerstimme.
- **Ton:** getrennte Regler für Musik, Stimmen, Effekte, Atmosphäre (Kaminknistern), Filmton.
- **Weihnachts-Readiness-Check** mit Prozentanzeige.
- Sicherheit: Admin-Passwort (scrypt/PBKDF2), Geräte-Freigabe, 6-stellige PIN mit Sperre, CSP, kein Tracking, keine Werbung, Daten löschbar.

## Neu (10.12.)
- Stimmen: 130 Filmsätze + 22 Moderator-Ansagen mit ElevenLabs (media/film-raw/voice, media/voice/mod), automatisch verwendet
- Glücksrad in 3D-Optik mit 9 Feldern (6 Personen + Die Jungs, Die Eltern, Ganze Familie)
- Spielshow im Premium-Look, Countdown-Ring, 3D-Podest
- Echte Video-Hintergründe für den Fernseher (media/bg, werden auf dem Mac erzeugt)
- Bildschirme bleiben wach, Spickzettel zum Drucken
- Entscheid: kein Supabase – Handys verbinden sich über den Laptop im WLAN

## Fehlt noch (braucht Material)
| Was | Von wem |
|---|---|
| 4 Instrumental-Aufnahmen der Lieder + Zeitmarken | Nutzer schickt Aufnahmen, Zeitmarken setzen wir im Tab «Lieder & Timecodes» |
| Eigene Hintergrundmusik (MP3) | Nutzer lädt in der Musikbibliothek hoch |
| Film «CHRISTMAS: 23:59» – 32 Szenen | KI-Video-Dienste im Browser (Nutzer meldet sich an). Bis die Szenen da sind, zeigt die App ehrlich «Szene fehlt». |
| Familienquiz-Fragen persönlich anpassen, Lösungen der 2 eigenen Schätzfragen | Nutzer, heimlich in der Regie |
| Titel des Weihnachtsbuchs | Nutzer, sobald bekannt |
