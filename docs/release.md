# Checkliste für die Veröffentlichung

Alles hier entscheidest oder erledigst du selbst. Nichts davon ist automatisiert, und kein
Schlüssel oder Passwort gehört ins Repository.

## 1. Vorher entscheiden

- [ ] **Paket-ID.** `org.example.cvset` ist ein Platzhalter und nach der ersten
      Veröffentlichung nicht mehr änderbar. Zu ändern sind `applicationId` in
      `android/app/build.gradle`, `appId` in `capacitor.config.ts`, `app=` in
      `scripts/emulator-test.sh` und `appId` in allen Dateien unter `maestro/`. Der `namespace`
      und die Kotlin-Pakete dürfen bleiben.
- [ ] **Icon.** Das Blatt mit Linien ist ein Platzhalter
      (`android/app/src/main/res/drawable/ic_launcher_foreground.xml`). Nach einer Änderung die
      Store-Bilder neu erzeugen, siehe unten.
- [ ] **Kosten und Werbung.** Texte und Datenschutzerklärung gehen von einer kostenlosen App
      ohne Werbung aus.

## 2. Noch offen in der App

- [ ] **Echtes Gerät:** Das Programm für `arm64` lief noch nie auf einem Gerät, die Emulatoren
      sind `x86_64`. Vor der Veröffentlichung einmal auf einem Handy ein PDF erstellen, speichern
      und teilen (Artefakt `apk` des CI-Laufs, Datei `app-debug.apk`).
- [ ] **TalkBack unter Android 12, falls ein Gerät da ist:** Mit der alten WebView 91 muss man die
      App vermutlich neu starten, wenn man TalkBack bei offener App einschaltet. Das ist ein Fehler
      der WebView, siehe PLAN.md, Abschnitt 14. Unter
      Android 11 und 13 trat er nicht auf.

## 3. Lizenzen bestätigen

Das ist eine technische Einschätzung und keine Rechtsberatung.

- [ ] Vorlage 1: ursprünglicher Autor ist nicht bekannt, die MIT-Lizenz stammt von resumake.io.
- [ ] Vorlage 6: MIT laut Overleaf, am Original prüfen.
- [ ] Einträge mit `confirm` in `tex/licenses.json`: Die Lizenz steht nicht in der Datei selbst.
- [ ] GPL: Zu jeder veröffentlichten Version den genauen Stand als Tag im öffentlichen
      Repository ablegen. Die App verweist dorthin.

## 4. Version und Bundle

- [ ] `version` in `package.json` setzen (die App zeigt sie an) und `versionCode` in
      `android/app/build.gradle` bei jedem Upload um eins erhöhen.
- [ ] Upload-Schlüssel erstellen und sicher aufbewahren, nicht im Repository:

```bash
keytool -genkeypair -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
```

- [ ] Artefakt `store` eines CI-Laufs herunterladen, in dem alle Prüfungen grün sind, und das
      Bundle unterschreiben:

```bash
jarsigner -keystore upload.jks -signedjar cvset.aab unsigned.aab upload
```

`store.apk` im selben Artefakt ist die App, die aus dem Bundle entsteht, mit einem
Wegwerf-Schlüssel. Die CI testet sie auf den Emulatoren. Sie ist nicht zum Verteilen gedacht.

## 5. Play Console

- [ ] Entwicklerkonto und Entwickler-Verifizierung, Play App Signing einschalten.
- [ ] Texte und Bilder aus `store/de-DE/` und `store/en-US/` eintragen: `title`, `short`, `full`,
      `icon`, `feature`, je vier Bilder für Handy und Tablet.
- [ ] Datenschutzerklärung als Webseite veröffentlichen (kein PDF). Vorlage:
      [privacy.de.md](privacy.de.md) und [privacy.en.md](privacy.en.md). **Es fehlen noch dein
      Name und eine Kontaktmöglichkeit.**
- [ ] Datensicherheit: keine Daten erhoben, keine Daten geteilt. Dass Nutzer selbst eine Datei
      teilen, zählt nach meinem Verständnis nicht dazu. Bitte beim Ausfüllen prüfen.
- [ ] Werbung: nein. Zugriff auf die App: ohne Anmeldung. Kategorie zum Beispiel „Büro“.
- [ ] Fragebogen zur Altersfreigabe, Zielgruppe und Händlerstatus (EU) ausfüllen.
- [ ] Private Konten, die nach dem 13.11.2023 erstellt wurden: geschlossener Test mit mindestens
      12 Personen über 14 Tage. Lieber 15 bis 20 einladen.

Die Vorgaben mit Quellen stehen in [PLAN.md](../PLAN.md), Abschnitt 10. Die Seiten von
`support.google.com` konnte ich nicht öffnen, bitte vor dem Einreichen prüfen.

## Store-Bilder neu erzeugen

Nach Änderungen an Icon, Oberfläche oder Vorlage 10. Compiler und TeX-Paket müssen lokal gebaut
sein, siehe CLAUDE.md.

```bash
npm run store:images -- native/target/release/cvset-tex build/tex/pack/bundle build/tex/pack/formats
```
