# CVset für Android: Umsetzungsplan

Stand: 28.12.2026. **Freigegeben am 27.12.2026** mit Tectonic, GPL-3.0-or-later und zunächst 9 Vorlagen, 3, 5 und 9 sind inzwischen neu gebaut. Alle Schritte (1 bis 11 und 2b) sind abgeschlossen. Seit dem 28.12.2026 hat die App ein neues Aussehen (Abschnitt 14). Offen ist, was in [docs/release.md](docs/release.md) steht: vor allem die Veröffentlichung.

## 0. Das Wichtigste zuerst

Ich habe die bekannten Punkte nicht nur nachgelesen. Beide Compiler habe ich auf einem Linux-Rechner gebaut und mit allen 12 Vorlagen und einem erfundenen Lebenslauf getestet. Das war der Stand vor Schritt 1, seitdem laufen die Tests auch auf Android-Emulatoren.

| | LaTeX Mobile 0.1.0-alpha.2 (Wahl 1) | Tectonic 0.17.0 (Plan B) |
|---|---|---|
| Vorlagen kompiliert | **0 von 12** | **12 von 12** |
| Mit zusätzlichen Umbauten | 4 von 12 (3, 5, 8, 11), dann ohne klickbare Links | nicht nötig |
| Lizenz des fertigen Programms | überwiegend MIT und ähnlich | **enthält GPL-2.0-or-later-Code** |

In beiden Tests waren die bekannten Korrekturen schon drin: T1 bei 1, 3, 5, 7 und 9 entfernt, dazu `px` und `expansion` bei 9. Mit Tectonic war der Text in 11 Vorlagen vollständig. Bei Vorlage 9 fehlen noch Umlaute (Abschnitt 1).

Daraus folgen drei Entscheidungen, die ich von dir brauche:

1. **Compiler:** Ich empfehle, direkt mit Tectonic zu starten. Das Kriterium für den Wechsel auf Plan B ist schon erfüllt (Abschnitt 4).
2. **Lizenz der App:** Mit Tectonic muss die App unter der GPL stehen und ihr Quellcode offen sein. Ist das für dich ausgeschlossen, bleibt nur ein eigener Umbau von LaTeX Mobile.
3. **Vorlagen 3, 5 und 9:** Ihre Lizenzen verbieten oder gefährden eine kommerzielle Nutzung. Ich empfehle, sie erst nach einem Neubau des Layouts auszuliefern (Abschnitt 9).

## 1. Prüfung der bekannten Punkte

Testaufbau: Ubuntu 24.04, TeX Live 2023, 4 Kerne. Alle Zeiten sind PC-Zeiten und sagen nichts über das Handy aus.

| Aussage | Ergebnis |
|---|---|
| Alle 12 Vorlagen laufen am PC | Bestätigt, 0,6 bis 2 s pro PDF |
| 2, 4, 6, 8, 10, 11, 12 nutzen XeLaTeX, 1, 3, 5, 7, 9 pdfLaTeX | Bestätigt |
| ß wird unter XeLaTeX mit T1 zu „SS“ | Bestätigt bei 1, 3, 5 und 7, dazu fehlen je 6 Zeichen. Ohne die T1-Zeile stimmt der Text |
| Vorlage 9: `px` und `expansion` | Bestätigt, **aber unvollständig**: Auch danach fehlen Umlaute und ß im Namen („Jrg Grmann-Wei“), weil dort die Schrift `OT1/phv` fest eingestellt ist. Lösung: TeX Gyre Heros, die Vorlage 11 schon mitbringt |
| Eigenes Paket mit rund 7 MB | Bestätigt: 4,1 MB TeX-Dateien (263 Stück) plus 3,5 MB Vorlagendateien, komprimiert |
| Die fertigen LaTeX-Mobile-Pakete reichen nicht | Bestätigt: Selbst in `full` fehlen u. a. hyperref, geometry, enumitem und microtype |
| LaTeX Mobile ist keine Sandbox | Bestätigt, steht so in der README. Für Tectonic nehme ich dasselbe an |

**Neu gefunden:**

* **LaTeX Mobile** hat einen eigenen PDF-Erzeuger. Er bricht bei allem ab, was er nicht kennt: Links und Metadaten von hyperref, Schriften mit `Path=fonts/`, Schriftfarben (Vorlage 4), Glyphen ohne direkte Unicode-Zuordnung (10 und 12) und fast alle klassischen TeX-Schriften.
* **Startzeit:** LaTeX braucht ein vorberechnetes „Format“ (33 MB, komprimiert 9,4 MB). LaTeX Mobile berechnet es bei **jedem** PDF neu. Tectonic kann es speichern: am PC 5 bis 7 s beim ersten Mal, danach 0,4 bis 2 s.
* **Arbeitsspeicher:** Tectonic braucht am PC rund 200 MB, beim Erzeugen des Formats rund 240 MB.
* **Papierformat:** Vorlagen 2 bis 9 erzeugen **US Letter statt A4**, auch in der Web-App.
* **Fest eingebautes Englisch:** „Present“, „GPA“, „Degree in“ und die Standardüberschriften stehen direkt im Vorlagencode. Deutsche Texte werden außerdem nach englischen Regeln getrennt.
* **Lücken in sanitize** (mit Tectonic getestet, seit Schritt 3 behoben):
  * Eine Leerzeile in einem Stichpunkt bricht Vorlage 2 und 7 ab.
  * Steuerzeichen brechen alle 12 ab.
  * JSON mit falschen Typen, z. B. Text statt Liste, löst einen JavaScript-Fehler aus.
  * Emojis und nicht unterstützte Schriften verschwinden ohne Meldung.
* **TeXslate** steht unter GPL-3.0 und braucht die INTERNET-Berechtigung. Ich übernehme daraus keinen Code.

## 2. Stack

| | Capacitor + React + Kotlin-Plugin | React Native | Reines Kotlin (Compose) |
|---|---|---|---|
| Vorlagen und sanitize wiederverwenden | direkt | direkt | nur neu geschrieben oder über eine JS-Engine |
| React-Wissen und Formularlogik aus cvset | weitgehend | teilweise, neue UI-Bausteine | nein |
| Playwright-Tests der Oberfläche | ja | nur über Umwege | nein |
| Anbindung des Compilers | kleines Plugin | natives Modul, ähnlich | am einfachsten |
| Natives Gefühl | gut, mit Sorgfalt | sehr gut | am besten |
| Größtes Risiko | alte WebViews | häufige Framework-Updates | zweite Codebasis neben cvset |

**Empfehlung: Capacitor** mit React, Vite und TypeScript strict. Entscheidend sind die wiederverwendbaren Vorlagen und die schnellen Playwright-Tests. Die Rechenarbeit liegt ohnehin im nativen Compiler. Oberfläche, Schriften und Vorlagen liegen in der App, es wird keine Webseite geladen.

* **Versionen:** Capacitor 9.x, `minSdk 28`, `targetSdk 36`. Gebaut wird für `arm64-v8a` und `x86_64`. 32-Bit-Geräte bleiben im MVP außen vor.
* **Alte WebViews:** Emulator-Images für API 28 bringen vermutlich eine sehr alte WebView mit. Schritt 1 liest die Version aus und legt daraus das Build-Ziel von Vite und eine Mindestversion mit klarer Meldung fest.

**INTERNET-Berechtigung:** Laut Quellcode liefert Capacitor die App-Dateien innerhalb der App aus, ohne Netzwerkverbindung. Die Vorlage von Capacitor trägt die Berechtigung trotzdem ein. Wir entfernen sie im Release-Manifest. Schritt 1 belegt im Emulator, dass die App so läuft. Danach prüft die CI bei jedem Build, dass sie nicht zurückkommt.

## 3. Recherche und MVP

Die Angaben zu den Apps stammen aus Suchauszügen, weil der Play Store hier gesperrt ist. Aufwand (S/M/L) und Nutzen sind meine Einschätzung.

Untersucht wurden 13 Apps, darunter [Intelligent CV](https://play.google.com/store/apps/details?id=icv.resume.curriculumvitae) (50 Mio.+), [mpapps](https://play.google.com/store/apps/details?id=com.mpapps.cvapp) (5 Mio.+), [23apps](https://play.google.com/store/apps/details?id=com.documentfactory.resume) (5 Mio.+), [Desygner](https://play.google.com/store/apps/details?id=com.desygner.resumes), [Gulooloo](https://play.google.com/store/apps/details?id=resumebuilder.cvmaker.resumemaker.resumetemplate), [Trusted PDF Tools](https://play.google.com/store/apps/details?id=com.resume.builder.cv.maker.create.resume), [Kickresume](https://play.google.com/store/apps/details?id=com.kickresume), [ResumeIT](https://play.google.com/store/apps/details?id=com.pixsterstudio.resumebuilder), [wikit](https://play.google.com/store/apps/details?id=nl.wikit.cvmaken) und [Lebenslauf pro](https://play.google.com/store/apps/details?id=app.lebenslauf.cv).

**Häufigste Beschwerden:** Bezahlschranke erst beim Download, Abos mit schwerer Kündigung, Wasserzeichen, Werbung, gesperrte Vorlagen, Datenverlust nach Deinstallation.

| Feature | Welche Apps | Aufwand | Nutzen |
|---|---|---|---|
| PDF ohne Wasserzeichen | Desygner, mpapps. Bei 23apps und wikit kostenpflichtig | S, sobald der Compiler läuft | hoch |
| Speichern und Teilen | fast alle | S | hoch |
| Vorlage wechseln ohne Neueingabe | alle mit Vorlagen | S bis M | hoch |
| Offline, ohne Login | Intelligent CV, Trusted PDF Tools | L (Compiler) | hoch |
| Mehrere Lebensläufe | nur bei kleineren Apps belegt | M | hoch |
| Import und Export der Daten | mpapps (Drive), ResumeIT (PDF/DOCX) | S bis M | hoch |
| PDF-Vorschau auf Knopfdruck | – | M | hoch |
| Live-Vorschau beim Tippen | Gulooloo | L | mittel |
| Abschnitte umsortieren | Intelligent CV, mpapps | S, Logik kommt aus cvset | mittel bis hoch |
| Deutsch und Englisch | mpapps (40+ Sprachen) | S bis M | hoch |
| Foto | Intelligent CV, mpapps | M bis L | mittel, in Deutschland eher hoch |
| Farben und Schriften | Intelligent CV, mpapps | M | mittel |
| Anschreiben | Intelligent CV, 23apps, Kickresume, ResumeIT, Lebenslauf pro | M bis L | mittel bis hoch |
| Zeugnisse anhängen | Lebenslauf pro | M | mittel |
| KI-Texte | mpapps, Kickresume, ResumeIT | L | mittel, widerspricht „keine Daten verlassen das Gerät“ |
| ATS-Check | Kickresume | L | niedrig bis mittel |
| LinkedIn-Import | Kickresume | L | niedrig bis mittel |
| Cloud-Sync | mpapps | L | niedrig |

### MVP: 5 Funktionen

1. **Lebensläufe bearbeiten und verwalten:** anlegen, duplizieren, löschen, Abschnitte umsortieren. Grund: eine Fassung pro Bewerbung.
2. **Vorlage wählen und wechseln** ohne neue Eingabe. Grund: Gesperrte Vorlagen sind eine häufige Beschwerde.
3. **PDF offline auf dem Gerät erzeugen und ansehen.** Grund: Das ist der Kern der App und ihr Unterschied zur Konkurrenz.
4. **PDF speichern und teilen**, ohne Wasserzeichen, Werbung oder Login. Grund: Hier setzen die häufigsten Beschwerden an.
5. **JSON importieren und exportieren.** Grund: Schutz vor Datenverlust ohne Cloud und Austausch mit der Web-App.

Oberfläche auf Deutsch und Englisch, Tablet-Layout und Lizenzseite sind Grundanforderungen und zählen nicht als eigene Funktion.

**Später:** Foto (zuerst), Farben und Schriften, Anschreiben, Zeugnisse anhängen, Sprachen, Zertifikate und Ehrenamt als eigene Abschnitte, Live-Vorschau auf Tablets. **Nicht geplant:** KI, LinkedIn-Import, Cloud, ATS-Punktzahl.

## 4. Compiler und Wechselkriterien

### Empfehlung

**Tectonic direkt einbinden.** LaTeX Mobile würde ich nur als MIT-Vorlage für die Android-Build-Skripte nutzen. Diese setzen auch schon die 16-KB-Ausrichtung.

**Kriterium für LaTeX Mobile → Plan B:** Eine Vorlage braucht Änderungen am PDF-Erzeuger von LaTeX Mobile. Das trifft schon wegen der Links auf alle 12 zu, das Kriterium ist also **erfüllt**.

**Falls du die GPL ausschließt**, wird aus LaTeX Mobile ein eigener Fork. Nötig wären: Links und PDF-Metadaten, Schriftpfade, Schriftfarben, Glyphen ohne Unicode-Zuordnung, ein gespeichertes Format und Ersatz für die klassischen Schriften in Vorlage 5, 7 und 9. Der Aufwand ist groß, und die Pflege bliebe dauerhaft bei uns.

### Prüfung nach Schritt 1

| Messwert | Weiter mit Tectonic | Wechsel prüfen |
|---|---|---|
| Android-Build in GitHub Actions | läuft für beide Architekturen | nach 10 ernsthaften Build-Versuchen keine lauffähige Bibliothek |
| PDF im Emulator auf API 28, 31, 36 | Vorlage 10 korrekt, Text vollständig | auf einer Version nicht lösbar |
| Zeit pro PDF auf dem S10+ (Format vorhanden) | bis 5 s gut, bis 10 s mit Fortschrittsanzeige vertretbar | über 10 s |
| Erster Start auf dem S10+ | bis 30 s, einmalig | über 60 s, und ein mitgeliefertes Format hilft nicht |
| Spitzenspeicher des Compiler-Prozesses | bis 400 MB | über 600 MB |
| Stabilität | 50 PDFs nacheinander ohne Absturz | wiederholte Abstürze ohne Lösung |
| 16-KB-Seiten | alle nativen Bibliotheken bestehen | nicht lösbar |

**Ergebnis vom 27.12.2026** ([CI-Lauf](https://github.com/PavithV/resumeApp/actions/runs/52138451808), Commit `a080eda`, Vorlage 10):

| Messwert | API 28 | API 31 | API 36 | API 36, 16 KB | S10+ |
|---|---|---|---|---|---|
| PDF, Median aus 50 | 0,9 s | 1,3 s | 1,1 s | 1,0 s | offen |
| PDF, langsamstes | 1,2 s | 2,4 s | 2,8 s | 2,1 s | offen |
| Erster Start: Entpacken | 0,6 s | 1,5 s | 0,5 s | 2,9 s | offen |
| Zum Vergleich: Format auf dem Gerät erzeugen | 6,3 s | 10,5 s | 15,6 s | 10,4 s | offen |
| Spitzenspeicher des Compilers | 172 MB | 175 MB | 175 MB | 176 MB | offen |
| Text, Umlaute, A4, Schriften | ok | ok | ok | ok | offen |

* Die Emulatoren laufen mit `x86_64`. Das `arm64`-Programm ist gebaut und geprüft, startet aber erst auf dem S10+ zum ersten Mal.
* **Entscheidung:** Die Messung auf dem S10+ entfällt auf Wunsch des Nutzers, es bleibt bei Tectonic. Der Nutzer hat die App am 28.12.2026 auf seinem Handy getestet, sie lief gut. Zeiten sind dabei nicht gemessen worden.
* Das am PC erzeugte Format läuft auf Android und wird mitgeliefert.
* Die älteste WebView ist Chrome 69 (API 28). Sie ist das Build-Ziel, `tsc` lehnt im App-Code neuere JavaScript-Funktionen ab.
* Maestro erkennt den Knopf in der WebView auf allen Versionen. UI Automator ist nicht nötig.
* Für Schritt 2: Vorlage 10 schreibt in den kopierbaren Text statt „-“ das Zeichen U+2011, auch in der Web-App. Das kann beim Kopieren von E-Mail-Adressen und beim Auslesen durch Bewerbungssoftware stören.

### Ergebnis von Schritt 2

Stand 27.12.2026 ([CI-Lauf](https://github.com/PavithV/resumeApp/actions/runs/52143539608), Commit `9c6f47e`): 9 Vorlagen × 4 erfundene Lebensläufe (3 deutsch, 1 englisch). Die PDFs aus allen Emulatoren stimmen in Text und Bild mit denen vom PC überein.

| Messwert | API 28 | API 31 | API 36 | API 36, 16 KB |
|---|---|---|---|---|
| PDFs korrekt | 36 von 36 | 36 von 36 | 36 von 36 | 36 von 36 |
| PDF, Median aller Vorlagen | 1,0 s | 1,6 s | 1,4 s | 1,3 s |
| Vorlage 2 (die langsamste), Median | 1,9 s | 2,7 s | 3,3 s | 2,1 s |
| PDF, langsamstes | 2,7 s | 4,0 s | 5,3 s | 4,1 s |
| Spitzenspeicher des Compilers | 187 MB | 190 MB | 190 MB | 191 MB |

Das TeX-Paket hat jetzt 189 Dateien und 12,1 MB samt Format, dazu kommen die Vorlagendateien.

* **U+2011 statt „-“:** Tectonic liest die Zeichentabelle der Schrift rückwärts, und der letzte passende Code gewinnt. Dasselbe passierte mit Ligaturen („Eﬀizienz“). Das Rust-Programm korrigiert jetzt die Texttabellen im fertigen PDF (`native/src/readable.rs`).
* **Fehler aus Schritt 1:** Im TeX-Paket fehlte `tex-text.tec`. Deshalb blieben `--` und gerade Anführungszeichen unverändert stehen, auch bei Vorlage 10. Behoben.
* **Vorlage 6:** Der alten Montserrat fehlten u. a. Ć und Ş, in der alten Crimson Text SemiBold war „ unsichtbar. Beide sind durch die aktuellen Versionen ersetzt.
* **Vorlage 7:** Der Link zur Webseite war `http://https://…`, und die PDF-Eigenschaften waren englisch. Behoben.
* **Vorlage 2, 4, 7 und 8:** Lange Namen, Listen und Adressen liefen übereinander oder aus der Seite. Behoben.
* **ß in Großschrift** wird in den Vorlagen 4, 6, 11 und 12 zu „SS“. Schriften ohne ẞ (1, 4, 7, 8 und der Text von 6) drucken stattdessen „SS“.
* **Für Schritt 3 gefunden:** `~` in Adressen macht den Link kaputt, Adressen ohne `https://` werden kein Web-Link.

### Ergebnis von Schritt 3

Stand 27.12.2026 ([CI-Lauf](https://github.com/PavithV/resumeApp/actions/runs/52153871564), Commit `e99091f`): 9 Vorlagen × 6 erfundene Lebensläufe (5 deutsch, 1 englisch), dazu pro Vorlage ein Dokument, in dem jedes Feld alle erlaubten Zeichen enthält. Das sind 63 Fälle. Die PDFs aus allen Emulatoren stimmen in Text und Bild mit denen vom PC überein.

| Messwert | API 28 | API 31 | API 36 | API 36, 16 KB |
|---|---|---|---|---|
| PDFs korrekt | 63 von 63 | 63 von 63 | 63 von 63 | 63 von 63 |
| PDF, Median aller Vorlagen | 1,0 s | 0,8 s | 0,8 s | 0,8 s |
| Vorlage 2 (die langsamste), Median | 1,8 s | 1,4 s | 1,8 s | 1,3 s |
| PDF, langsamstes | 2,6 s | 2,0 s | 2,1 s | 3,6 s |
| Spitzenspeicher des Compilers | 189 MB | 193 MB | 193 MB | 193 MB |

* **Prüfung beim Lesen** (`parse.ts`): Falsche Typen, kaputtes JSON und zu lange Texte ergeben einen Fehlercode mit den betroffenen Feldern. Zahlen werden zu Text, `null` gilt als leer, unbekannte Felder bleiben erhalten.
* **Grenzen** (`fields.ts`): 500 Zeichen pro Zeile, 5.000 pro Stichpunkt oder Beschreibung, 2.000 pro Link, 200 pro Telefonnummer, 100.000 insgesamt, 2 MB pro Datei.
* **Zeichen** (`characters.ts`): `getTemplateData` meldet unter `unsupported`, was die Vorlage nicht drucken kann, mit Feld. Vorlage 2 druckt Kyrillisch und Griechisch nur in aufrechtem Text, also nicht in Orten, Daten und Kontaktzeile.
* **Links:** Ziel und sichtbarer Text werden getrennt erzeugt. Text, der keine Adresse ist („auf Anfrage“), wird kein Link. E-Mail-Adressen sind jetzt in allen Vorlagen anklickbar.
* **Zusätzlich gefunden und behoben:** Beginnt ein Text mit `[` oder `*`, brachen mehrere Vorlagen ab. Überschriften mit weniger als drei Buchstaben („IT“) brachen Vorlage 2 ab. Sehr lange Wörter, Kontakte und Namen von Kenntnissen liefen aus der Seite. In Vorlage 4 standen Kenntnisse tiefer als ihr Name.
* **Belastungstest:** 378 Dokumente aus Zufallstext, verteilt auf alle Vorlagen, kompilieren ohne Abbruch und ohne fehlendes Zeichen.
* **Absturz des Compilers:** Steht in einem Wort ein Buchstabe, der in keinem Trennmuster vorkommt, etwa das vietnamesische „ạ“, liest XeTeX hinter dem Ende seiner Trenntabelle. Auf dem Emulator mit 16-KB-Seiten stürzte der Compiler dabei ab. Ein zusätzliches Muster (`tex/src/widehyph.tex`) macht die Tabelle groß genug. `scripts/check-hyphenation.sh` prüft das in der CI mit valgrind.
* **Absturz der App:** Die Oberfläche läuft in einem eigenen Prozess, den Android bei Speichermangel beendet. Bisher schloss sich dann die ganze App. Jetzt lädt sie die Oberfläche neu (`MainActivity.kt`). Ungespeicherte Eingaben gehen dabei verloren, seit Schritt 4 höchstens die der letzten halben Sekunde.
* **Oberfläche dazu:** Meldungen und Zähler gibt es seit Schritt 5. Die Sperre bei leerem Lebenslauf kam mit Schritt 6, die Importmeldungen mit Schritt 8.

### Ergebnis von Schritt 4

Stand 27.12.2026 ([CI-Lauf](https://github.com/PavithV/resumeApp/actions/runs/52161312069), Commit `82f9c0b`): Alle Tests sind auf allen vier Emulatoren grün. Die 63 PDFs je Emulator stimmen in Text und Bild mit denen vom PC überein.

| Messwert | API 28 | API 31 | API 36 | API 36, 16 KB |
|---|---|---|---|---|
| PDFs korrekt | 63 von 63 | 63 von 63 | 63 von 63 | 63 von 63 |
| PDF, Median aller Vorlagen | 1,3 s | 1,4 s | 1,1 s | 1,0 s |
| Vorlage 2 (die langsamste), Median | 2,3 s | 1,7 s | 1,8 s | 1,7 s |
| PDF, langsamstes | 3,6 s | 3,4 s | 4,4 s | 3,3 s |
| Spitzenspeicher des Compilers | 189 MB | 193 MB | 193 MB | 193 MB |

Am Compiler hat sich nichts geändert, die Unterschiede zu Schritt 3 liegen vermutlich an den CI-Rechnern.

* **Oberfläche:** Liste (zuletzt geändert zuerst), anlegen, umbenennen, Sprache des PDFs wählen, duplizieren, löschen mit Rückfrage. Die Zurück-Taste führt zur Liste und schließt den Dialog.
* **Speichern:** Jede Änderung ist spätestens nach 0,5 s in der Datei, auch wenn jemand ohne Pause tippt, und sofort, wenn die App in den Hintergrund geht. Schlägt es fehl, bleibt die Eingabe erhalten, und die App nennt den Grund und bietet einen neuen Versuch an. Wird durch Löschen Platz frei, versucht sie es von selbst noch einmal.
* **Neustart im Emulator:** Maestro beendet die App zweimal und findet danach alles wieder. Ein Instrumentierungstest schaltet die Zeitgeber der Seite ab und zeigt, dass allein der Wechsel in den Hintergrund speichert.
* **Beschädigte Dateien** und Dateien einer neueren App-Version stehen als „Nicht lesbarer Lebenslauf“ in der Liste. Die App löscht sie nie von selbst. Lässt sich der Ordner nicht lesen, zeigt sie eine Meldung statt einer leeren Liste.
* **Eigene Dateien** prüft die App nur auf Typen, nicht auf Längen. Ein zu langer Text sperrt so niemanden aus seinem Lebenslauf aus.
* **Zusätzlich gefunden und behoben:** Geleerte Felder kamen im PDF zurück, wenn die Datei zusätzlich `url` oder `city` enthielt. `normalizeResume` läuft jetzt nur noch beim Einlesen fremder Dateien.
* **Tastatur:** Auf kleinen Bildschirmen verdeckte sie die Anzeige „Gespeichert“. Die Anzeige steht jetzt oben neben „Zurück“, ein Playwright-Test mit 320 × 380 Pixeln prüft das.

### Ergebnis von Schritt 5

Stand 27.12.2026 ([CI-Lauf](https://github.com/PavithV/resumeApp/actions/runs/52172759673), Commit `b5a288d`): Alle Tests sind auf allen vier Emulatoren grün. Die 63 PDFs je Emulator stimmen in Text und Bild mit denen vom PC überein.

| Messwert | API 28 | API 31 | API 36 | API 36, 16 KB |
|---|---|---|---|---|
| PDFs korrekt | 63 von 63 | 63 von 63 | 63 von 63 | 63 von 63 |
| PDF, Median aller Vorlagen | 1,0 s | 1,3 s | 1,2 s | 0,8 s |
| Vorlage 2 (die langsamste), Median | 2,0 s | 2,2 s | 2,1 s | 1,5 s |
| PDF, langsamstes | 3,1 s | 5,0 s | 5,7 s | 3,7 s |
| Spitzenspeicher des Compilers | 189 MB | 193 MB | 192 MB | 193 MB |

Am Compiler hat sich nichts geändert.

* **Editor:** Alle Abschnitte lassen sich ausfüllen, Einträge und Abschnitte mit Pfeilen umsortieren. Gelöschtes lässt sich zurückholen, solange der Bildschirm offen ist. Handys zeigen Übersicht oder Abschnitt, Tablets beides nebeneinander.
* **Hinweise:** Der Editor nennt Zeichen, die die gewählte Vorlage nicht drucken kann, und zeigt kurz vor der Längengrenze einen Zähler. Er schneidet nie Text ab. Die Prüfung eines Lebenslaufs mit 99.000 Zeichen dauert am PC 28 ms.
* **Sprache:** Die Oberfläche folgt dem Gerät (Deutsch oder sonst Englisch), das PDF hat eine eigene Sprache.
* **Neustart im Emulator:** Maestro füllt zwei Abschnitte aus, beendet die App und findet danach denselben Eintrag offen. `scripts/emulator-test.sh` prüft zusätzlich die gespeicherte Datei.
* **Gefunden und behoben, Zurück-Taste:** `WebView.goBack` überspringt nach einem Neustart Bildschirme. `MainActivity` nutzt jetzt `history.back()`.
* **Gefunden und behoben, Fokus:** Auf dem Tablet nahm die Überschrift dem Eingabefeld den Fokus weg, wenn sich ein Abschnitt öffnete.
* **Gefunden und behoben, verlorener Tipp:** In WebView 91 (API 31) blieb ein Tipp auf einen halb sichtbaren Knopf ohne Wirkung, weil der Browser ihn beim Fokussieren mitten im Tipp wegscrollte. Knöpfe bekommen beim Tippen jetzt keinen Fokus mehr, dadurch bleibt auch die Tastatur offen. Ein Mitschnitt der Ereignisse im Emulator zeigt vorher und nachher.

### Ergebnis der Schritte 6 bis 11 und 2b

Stand 28.12.2026 ([CI-Lauf](https://github.com/PavithV/resumeApp/actions/runs/52262641623), Commit `1b79f9c`): Alle Tests sind auf allen vier Emulatoren grün, zum ersten Mal auch auf API 31. Es sind jetzt 84 PDFs je Emulator, weil die Vorlagen 3, 5 und 9 dazugekommen sind.

| Messwert | API 28 | API 31 | API 36 | API 36, 16 KB |
|---|---|---|---|---|
| PDFs korrekt | 84 von 84 | 84 von 84 | 84 von 84 | 84 von 84 |
| PDF, Median aller Vorlagen | 0,8 s | 0,9 s | 0,9 s | 0,9 s |
| Vorlage 2 (die langsamste), Median | 1,5 s | 1,6 s | 1,6 s | 1,8 s |
| PDF, langsamstes | 2,7 s | 2,6 s | 2,5 s | 2,9 s |
| Spitzenspeicher des Compilers | 188 MB | 193 MB | 193 MB | 193 MB |

* **Ganzer Ablauf im Emulator:** PDF erstellen, Vorlage wechseln, neu erstellen, teilen und speichern. Die gespeicherte Datei ist auf allen vier Emulatoren Byte für Byte das PDF der App.
* **API 31:** Was dort bis dahin rot war und warum, steht in Abschnitt 14.
* **In den Screenshots gefunden und behoben, Statusleiste:** Uhrzeit und Akku waren fast schwarz auf Dunkelgrau, weil Capacitor ein dunkles Theme setzt. Die Leiste ist jetzt weiß mit dunklen Symbolen, auch im Dunkelmodus. Zwei Tests in `MainActivityTest` prüfen das.
* Der eine Abbruch des Compilers (SIGABRT) in jedem `logcat.txt` ist gewollt: `CompilerTroubleTest` löst ihn aus.

Werte zwischen den Spalten der ersten Tabelle lege ich dir mit einer Empfehlung vor. Emulator-Zeiten sind nur ein Trend, über die Geschwindigkeit entscheidet dein S10+.

**Wechselreihenfolge:** Tectonic → Fork von LaTeX Mobile, falls das Problem im PDF-Teil liegt → Typst. Bei Typst müssten alle Vorlagen neu geschrieben werden, deshalb frage ich dich vorher.

### Ergebnis des neuen Aussehens

Stand 28.12.2026 ([CI-Lauf](https://github.com/PavithV/resumeApp/actions/runs/52354976462), Commit `4cccf5c`): Alle Tests sind auf allen vier Emulatoren grün. Am Compiler und an den Vorlagen hat sich nichts geändert.

| Messwert | API 28 | API 31 | API 36 | API 36, 16 KB |
|---|---|---|---|---|
| PDFs korrekt | 84 von 84 | 84 von 84 | 84 von 84 | 84 von 84 |
| PDF, Median aller Vorlagen | 0,8 s | 0,9 s | 1,0 s | 1,2 s |
| Vorlage 2 (die langsamste), Median | 1,6 s | 1,7 s | 2,0 s | 2,2 s |
| PDF, langsamstes | 2,8 s | 3,0 s | 3,6 s | 2,9 s |
| Spitzenspeicher des Compilers | 189 MB | 193 MB | 193 MB | 193 MB |

* 263 Vitest- und 128 Playwright-Tests. Neu sind Tests für Sortieren samt Fokus, für die feste Leiste bei 320 × 380 Pixeln und gegen waagerechtes Scrollen bei 320 Pixeln und doppelter Schrift auf allen Bildschirmen.
* Was die Emulatoren aufgedeckt haben, steht in Abschnitt 14.

## 5. Architektur

```
Oberfläche (React)
   │  Lebenslauf (JSON)
Kern (TypeScript aus cvset): prüfen → sanitize → Vorlage → LaTeX-Text
   │  Schnittstelle „Compiler“
   ├── Fake-Compiler (Vitest, Playwright)
   └── Kotlin-Plugin → eigener Kindprozess → Rust-Programm mit Tectonic
                                                  └── TeX-Dateien und Format
```

| Ordner | Inhalt |
|---|---|
| `src/core/` | Vorlagen, sanitize, Abschnittsreihenfolge und Typen aus cvset, mit Herkunft und Commit (`05790ca`) |
| `src/storage/` | Lebensläufe verwalten und speichern |
| `src/features/`, `src/i18n/` | Bildschirme und Texte (DE/EN) |
| `android/` | App und Compiler-Plugin (Kotlin) |
| `native/` | dünne Rust-Schicht um Tectonic, Build-Skripte |
| `tex/` | Skript und Prüfsummenliste für das TeX-Paket |
| `e2e/`, `maestro/`, `testdata/` | Tests und erfundene Lebensläufe |

**Schnittstelle „Compiler“**

| Aufruf | Zweck |
|---|---|
| Vorbereiten | TeX-Dateien entpacken, Format anlegen, Fortschritt melden |
| Kompilieren | LaTeX-Text und Vorlagendateien rein, PDF-Datei, Seitenzahl, Dauer und Warnungen raus |
| Abbrechen | laufenden Auftrag beenden |

Fehler kommen als feste Codes zurück: `not_ready`, `cancelled`, `timeout`, `out_of_space`, `out_of_memory`, `latex_error`, `crashed`. Die Oberfläche kennt nur diese Codes und nie Tectonic selbst.

**Wichtige Entscheidungen**

* **Eigener Prozess für den Compiler:** Der Compiler ist ein eigenständiges Programm in der App, das für jedes PDF neu startet. Das ersetzt den zuerst geplanten Android-Dienst mit JNI: weniger Code, kein alter Zustand aus dem letzten Lauf, und auf dem PC wird genau dasselbe Programm getestet. Tectonic lässt sich mitten im Lauf nicht sauber anhalten. Abbrechen und Zeitlimit (60 s) beenden deshalb diesen Prozess. Ein nativer Absturz reißt so weder die Oberfläche noch die Eingaben mit.
* **Kein Netz im Compiler:** Tectonic wird ohne Download-Funktion gebaut, Shell-Escape bleibt aus. Fehlt eine TeX-Datei, gibt es einen Fehler.
* **TeX-Paket:** Ein Skript kompiliert alle Vorlagen, sammelt die benutzten Dateien und schreibt eine Liste mit Prüfsummen und Lizenzen. Quelle ist TeX Live aus einer festgeschriebenen Ubuntu-Version. Damit wird `data1.fullyjustified.net` nicht gebraucht.
* **Format:** Zuerst testen wir, ob ein am PC erzeugtes Format auf dem Handy läuft. Das kostet rund 9 MB, spart aber die Wartezeit beim ersten Start. Sonst entsteht es dort einmalig.
* **Vorschau:** Androids `PdfRenderer` erzeugt die Seiten als Bilder. Eine weitere Bibliothek ist nicht nötig.
* **Vorlagen anpassen:** Nur in der App-Kopie, cvset bleibt unverändert. Betroffen sind T1 und Schriften (1, 3, 5, 7, 9), A4 (2 bis 9), Beschriftungen und Silbentrennung nach Lebenslaufsprache (alle).

## 6. Datenmodell und Speicherung

* **Grundlage:** Der Typ `FormValues` aus cvset, also JSON Resume plus `headings`, `sections` und `selectedTemplate`. So bleiben Dateien zwischen App und Web-App austauschbar.
* **Hülle pro Lebenslauf:** Titel, Sprache des Lebenslaufs, Erstell- und Änderungsdatum, Schemaversion. Die interne ID ist der Dateiname. Die Sprache des PDFs ist unabhängig von der Sprache der Oberfläche.
* **Speicherort:** Eine JSON-Datei pro Lebenslauf im privaten App-Speicher. Geschrieben wird erst in eine temporäre Datei, dann umbenannt. So bleibt bei einem Absturz die letzte gute Fassung erhalten. Eine Datenbank ist für diese Menge unnötig, und WebView-Speicher ist nicht verlässlich genug.
* **Automatisch speichern:** spätestens 0,5 s nach einer Eingabe und beim Wechsel in den Hintergrund.
* **Import:** Systemdialog → Größe prüfen (höchstens 2 MB) → JSON lesen → gegen ein Schema prüfen → `normalizeResume` → **immer als neuen Lebenslauf** speichern. Unbekannte JSON-Resume-Felder bleiben erhalten und werden wieder exportiert. Die App nennt, was sie nicht im PDF zeigt.
* **Export:** JSON Resume mit den CVset-Feldern, über Speicherdialog oder Teilen.
* **sanitize** läuft nicht beim Speichern, sondern immer direkt vor dem Erzeugen des LaTeX-Texts. Kein Weg führt daran vorbei, ein Test sichert das ab.
* **Android-Backup:** Cloud-Backup und Geräteübertragung sind ausgeschaltet, damit „keine Daten verlassen das Gerät“ stimmt. Die App weist auf den JSON-Export als Sicherung hin.

## 7. Edge Cases

| Fall | Verhalten |
|---|---|
| Umlaute, ß | Müssen in allen Vorlagen erscheinen. In Kapitälchen und Großschrift ist „SS“ für ß korrekt |
| LaTeX-Sonderzeichen | `sanitize` maskiert sie. Links bekommen eine eigene Behandlung, weil dort sonst Zeichen wie `~` falsch im Ziel landen. Erlaubt sind nur `http`, `https`, `mailto` und `tel` |
| Leere Felder, leerer Lebenslauf | Leere Einträge und Abschnitte entfallen. Ganz ohne Inhalt bleibt „PDF erstellen“ gesperrt, mit Hinweis |
| Leerzeilen und Steuerzeichen | Neuer Schritt vor sanitize: Leerzeilen werden zu Zeilenumbrüchen, Steuer- und Richtungszeichen werden entfernt |
| Sehr lange Texte | Großzügige Grenzen pro Feld und insgesamt, mit Zähler. Lange Wörter und Links dürfen umbrechen. Vorlage 3 schneidet lange Kontaktzeilen heute ab und wird korrigiert |
| Mehrere Seiten | Erlaubt, die Seitenzahl steht an der Vorschau. Getestet mit 50 Stationen: 5 bis 7 Seiten ohne Fehler |
| Emojis, nicht unterstützte Schriften | Prüfung vor dem Erzeugen mit Angabe von Feld und Zeichen. Der Nutzer kann ändern oder ohne diese Zeichen fortfahren. Nichts verschwindet stillschweigend |
| Kaputtes oder fremdes JSON | Klare Meldung, vorhandene Daten bleiben unberührt |
| Abbruch beim Erstellen | Knopf beendet den Compiler-Prozess. Das alte PDF bleibt, bis das neue vollständig ist |
| Doppeltes Tippen | Es läuft immer nur ein Auftrag |
| Wenig Speicherplatz | Prüfung vor Entpacken und Erstellen. Die Meldung nennt den nötigen Platz. Reste werden beim nächsten Start gelöscht |
| Wenig Arbeitsspeicher | Wird der Compiler-Prozess beendet, bleibt die App offen und bietet einen neuen Versuch an |
| App im Hintergrund | Eingaben sind gespeichert. Ein laufender Auftrag darf fertig werden. Beendet Android ihn, bietet die App einen neuen Versuch an |
| Drehen, Prozessneustart | Eingabe, Bildschirm und Vorlage bleiben erhalten |
| Erster Start | Einrichtung läuft im Hintergrund, Eingeben geht sofort. Eine unterbrochene Einrichtung wird erkannt und wiederholt |
| App-Update | Neues TeX-Paket bekommt einen neuen Ordner, der alte wird gelöscht |
| Compilerfehler | Verständliche Meldung („Diese Vorlage konnte nicht erstellt werden“) mit den Aktionen andere Vorlage und erneut versuchen. Technische Details sind aufklappbar und nur auf Wunsch teilbar, mit Hinweis auf persönliche Daten |

## 8. Teststrategie und Qualität

| Ebene | Werkzeug | Prüft |
|---|---|---|
| Logik | Vitest | Vorlagen, sanitize, Import, Datenmodell, Migration. Die bestehenden cvset-Tests werden übernommen. Zufallseingaben prüfen, dass kein unmaskiertes Zeichen durchkommt |
| Oberfläche | Playwright mit Fake-Compiler | Smartphone- und Tablet-Viewport, DE/EN, Fehlercodes, Barrierefreiheit |
| Compiler auf dem Host | Tectonic unter Linux in der CI | 12 Vorlagen × Testdaten. Findet Fehler schnell und ohne Emulator |
| Kotlin | JUnit, Robolectric nur wo nötig | Plugin, Fehlercodes, Dateien |
| Compiler auf Android | Instrumentierungstest (AndroidX Test) | alle 12 Vorlagen, Abbruch, 50 Läufe nacheinander, Zeit und Speicher |
| Ganzer Ablauf | Maestro | installieren, ausfüllen, PDF erzeugen, speichern, teilen |

**Warum Maestro:** Der Ablauf verlässt die App für Speicher- und Teilen-Dialog. Espresso ist auf die eigene App ausgelegt und bräuchte dafür zusätzlich UI Automator. Maestro steuert die Oberfläche wie ein Nutzer, die Abläufe sind kurz und lesbar. Risiko: Inhalte in WebViews erkennt es nicht immer zuverlässig. Das prüfen wir früh in Schritt 1. Ausweg ist UI Automator. Alle Bedienelemente bekommen dafür eindeutige Beschriftungen.

**Emulator in GitHub Actions:** `android-emulator-runner` auf `ubuntu-latest` mit KVM.

* API 28, 31 und 36, jeweils `x86_64`.
* Zusätzlich ein Image mit 16-KB-Seiten.
* API 37 ist nicht dabei, geplant war es als Vorschau.

**PDF-Prüfung:** Die PDFs werden vom Emulator geholt und auf dem CI-Rechner mit Poppler ausgelesen. Geprüft werden Umlaute, ß, €, Sonderzeichen, Anführungszeichen, Seitenzahl, A4, eingebettete Schriften, Links und „Missing character“ im LaTeX-Protokoll. Die Erwartung kommt aus den Testdaten. Ausnahmen wie Großschrift stehen ausdrücklich pro Vorlage fest.

**Artefakte:** Screenshots, logcat, PDFs und Messwerte werden hochgeladen. Ich lade sie nach jedem Lauf herunter, sehe sie an und schreibe das Ergebnis kurz auf.

**Testdaten:** nur erfundene Personen, `example.org` und Fantasienummern.

**Dein S10+:** nur für die Zeitmessung nach Schritt 1 und den letzten Check, per USB mit adb und mobile-mcp. Das geht nur an deinem Rechner, nicht aus dieser Cloud-Sitzung.

| Befehl | Inhalt |
|---|---|
| `npm run check` | tsc, eslint, prettier, vitest, playwright |
| `npm run check:android` | ktlint, detekt, Android Lint, Kotlin-Unit-Tests |
| CI | beide Befehle, Host-Vorlagentest, Emulator-Tests, 16-KB-Prüfung, Prüfung auf INTERNET-Berechtigung, Lizenzliste vollständig |

## 9. Lizenzen

Das ist eine technische Einschätzung und keine Rechtsberatung.

### Compiler

* Der PDF-Teil von Tectonic (`tectonic_pdf_io`) gibt „MIT“ an. 147 seiner C-Dateien tragen aber einen Kopf mit **GPL-2.0-or-later** (dvipdfmx). LaTeX Mobile hat genau diesen Teil deshalb ersetzt.
* **Folge:** Eine App mit Tectonic sollte unter **GPL-3.0-or-later** veröffentlicht werden, mit dem genauen Quellcode zu jeder Version. Ein eigener Prozess ändert daran voraussichtlich nichts. Verkaufen wäre erlaubt, andere dürften die App aber ebenfalls weitergeben. Der MIT-Hinweis von Saad Quadri bleibt.
* XeTeX enthält TECkit. Davon nutzen wir die LGPL-Variante, weil die CPL nicht zur GPL passt.
* ICU, HarfBuzz, FreeType, Graphite2, libpng, fontconfig und alle Rust-Pakete kommen automatisch in die Lizenzliste.

### Vorlagen

| Nr. | Herkunft | Lizenz | Bewertung |
|---|---|---|---|
| 1 Small Caps | resumake.io, Saad Quadri | MIT | nutzbar. Der LaTeX-Block „Definitions for resume“ stammte aus einer älteren Vorlage ohne auffindbare Lizenz, vermutlich vom Rensselaer Polytechnic Institute. Er war fast ganz ungenutzt und ist durch eine eigene Überschrift ersetzt |
| 2 Awesome-CV | Claud D. Park | Klasse LPPL 1.3c, Kopf der Vorlage nennt CC BY-SA 4.0 | nutzbar mit Nennung und Kennzeichnung der Änderungen |
| 3 Boxed Headings | Boedicker, Grant, Johnston, Clark | **CC BY-NC-SA 2.5** laut Dateikopf | **nicht kommerziell**, nicht mit GPL vereinbar. Ein neueres MIT in Clarks Repo löst die ältere Herkunft nicht |
| 4 Deedy | Debarghya Das | Apache 2.0 | nutzbar mit Hinweis auf Änderungen |
| 5 Res | Michael DeCorte | eigene Lizenz: **keine Kopien zum Weiterverkauf** | nicht mit GPL vereinbar. `helvetica.sty` darf nicht verändert unter gleichem Namen verteilt werden |
| 6 Centered Caps | Ratul Saha | MIT, steht auf der [Overleaf-Seite](https://www.overleaf.com/latex/templates/minimal-resume/pbmdkzjfvjkw) mit Verweis auf sein Repository vom 26.9.2016 | nutzbar. Das Repository selbst ist nicht mehr erreichbar |
| 7 moderncv | Xavier Danaux | LPPL 1.3c | nutzbar, Änderungen kennzeichnen |
| 8 McDowell CV | Daniil Belyakov | MIT | nutzbar |
| 9 Ruled Sections | Frits Wenneker | **CC BY-NC-SA** laut LaTeXTemplates (nur Suchauszug) | wie 3 |
| 10, 11, 12 | JSON Resume Themes | MIT | nutzbar |

**Empfehlung für 3, 5 und 9:** Die alten Dateien werden nicht ausgeliefert. Ich baue ähnliche Layouts neu auf Basis von `singleColumn.ts`, ohne fremden Code zu übernehmen. Das ist mit Schritt 2b geschehen.

Diese drei Vorlagen stecken auch in cvset. Dort ändere ich nichts, du solltest sie aber separat prüfen.

### Schriften und LaTeX-Pakete

* **Schriften:** Source Sans Pro, Source Serif 4, Raleway, Crimson Text, Montserrat, Libre Baskerville, Libre Franklin, FontAwesome 4.4 und MarVoSym stehen unter der OFL. Roboto steht unter Apache 2.0, Latin Modern und TeX Gyre Heros unter der GUST-Lizenz. Die Oberfläche nutzt Geist, ebenfalls OFL. In cvset fehlen Lizenztexte für die Schriften von Vorlage 2, 4 und 6. In der App liegen sie neben den Schriften, ein Test prüft das.
* **Nimbus Sans** (GPL mit Ausnahme) aus Vorlage 9 entfällt durch TeX Gyre Heros.
* **LaTeX-Pakete:** überwiegend LPPL. Das Paket-Skript hält für jede Datei Quelle und Lizenz fest. Ohne geklärte Lizenz schlägt die CI fehl. Seit dem 28.12.2026 ist jeder Eintrag an der Quelle geprüft, die Belege stehen als `evidence` in `tex/licenses.json`. `texglyphlist.txt` (lcdf-typetools) steht unter GPL **nur Version 2** und passt nicht zur GPL-3.0 der App. Eine leere Datei (`tex/src/texglyphlist.txt`) ersetzt sie. In den PDFs ändert das nur den kopierbaren Text von drei Zeichen aus dem privaten Unicode-Bereich, sie kommen jetzt so heraus wie eingegeben. Ein Test verbietet unpassende und unbestätigte Lizenzen. Trennmuster kommen nur für Deutsch und Englisch mit.

**Lizenzseite in der App:** offline, mit MIT-Hinweis von Saad Quadri, jeder Vorlage einzeln, Schriften, LaTeX-Paketen, Compiler, npm- und Gradle-Paketen und einem Verweis auf den Quellcode.

## 10. Play-Store-Vorgaben

„Gelesen“ heißt: offizielle Seite direkt geöffnet. „Auszug“ heißt: `support.google.com` war hier gesperrt, bitte vor dem Einreichen prüfen.

| Thema | Vorgabe | Quelle |
|---|---|---|
| Ziel-API | Seit 31.8.2026 mindestens **API 36**. API 37 erwarte ich ab August 2027 | [Gelesen](https://developer.android.com/google/play/requirements/target-sdk) |
| App Bundle | Pflicht für neue Apps. Wir planen deutlich unter 200 MB | [Gelesen](https://developer.android.com/guide/app-bundle) |
| 64 Bit | Pflicht | [Gelesen](https://developer.android.com/google/play/requirements/64-bit) |
| 16-KB-Seiten | Pflicht für Apps mit Ziel-API 35+. Updates ohne Unterstützung sind ab 1.2.2027 gesperrt. Wir erfüllen es ab Schritt 1 | [Gelesen](https://developer.android.com/guide/practices/page-sizes) |
| Speicherverbrauch | Neue Grenzwerte ab 15.2.2027, deshalb die Messung in Schritt 1 | [Gelesen](https://developer.android.com/distribute/play-policies) |
| Layout | Ab Ziel 36 immer randlos, neue Zurück-Geste. Große Bildschirme ignorieren Ausrichtungssperren | [Gelesen](https://developer.android.com/about/versions/16/behavior-changes-16) |
| Signierung | Play App Signing, du behältst den Upload-Schlüssel | [Gelesen](https://developer.android.com/studio/publish/app-signing) |
| Entwickler-Verifizierung | Weltweit ab Januar 2027 | [Gelesen](https://developer.android.com/blog/posts/android-developer-verification-2027) |
| Datensicherheitsformular | Pflicht auch ohne Datenerhebung. Voraussichtlich „keine Daten erhoben oder geteilt“ | [Auszug](https://support.google.com/googleplay/android-developer/answer/10787469) |
| Datenschutzerklärung | Pflicht, als öffentliche Webseite **und** in der App. Kein PDF | [Auszug](https://support.google.com/googleplay/android-developer/answer/10144311) |
| Geschlossener Test | Private Konten, die nach dem 13.11.2023 erstellt wurden: mindestens 12 Tester, 14 Tage am Stück angemeldet. Danach Produktionszugriff beantragen, Prüfung meist bis 7 Tage | [Auszug](https://support.google.com/googleplay/android-developer/answer/14151465) |
| Händlerstatus (EU) | Angabe ist Pflicht. Bei Werbung oder Verkäufen werden Adresse und Telefon wahrscheinlich öffentlich | [Auszug](https://support.google.com/googleplay/android-developer/answer/17594752) |

## 11. Umsetzungsreihenfolge

Jeder Schritt läuft auf einem eigenen Branch und gilt erst als fertig, wenn `npm run check`, `npm run check:android` und die Emulator-Tests in der CI grün sind.

| Stand | Schritt | Ergebnis | Nachweis |
|---|---|---|---|
| [x] | **1a** Compiler bauen | Prüfbefehle und CI-Gerüst, Rust-Bibliothek für beide Architekturen, erstes TeX-Paket | 16-KB-Prüfung, Vorlage 10 auf dem Host |
| [x] | **1b** Minimale App | Ein Knopf, eine Vorlage (10), PDF und Zeit. Ohne INTERNET-Berechtigung | Emulator API 28, 31, 36: PDF-Text, Zeit, Speicher. Maestro findet den Knopf in der WebView |
| [x] | **1c** Entscheidung | Messung auf deinem S10+, Vergleich mit Abschnitt 4 | **Stopp: Bericht an dich, weiter nach deiner Freigabe** |
| [x] | **2** Vorlagen | Alle freigegebenen Vorlagen mit A4, Umlauten und Silbentrennung | Host- und Emulator-Matrix mit Textprüfung |
| [x] | **3** Eingaben absichern | Schema, Zeichenprüfung, Links, Lücken aus Abschnitt 1 | erst Tests, die die Fehler zeigen, dann die Korrektur |
| [x] | **4** Lebensläufe verwalten | Liste, Anlegen, Duplizieren, Löschen, sicheres Speichern | Vitest, Neustart im Emulator |
| [x] | **5** Editor | Alle Abschnitte, Umsortieren, DE/EN, Smartphone und Tablet | Playwright in beiden Viewports |
| [x] | **6** Vorlagenwahl und Vorschau | Auswahl mit Bildern, PDF ansehen, Fortschritt, Abbrechen | Playwright, Maestro |
| [x] | **7** Speichern und Teilen | Systemdialoge | Maestro: gespeicherte Datei wird geprüft |
| [x] | **8** Import und Export | JSON-Austausch mit cvset | kaputte und fremde Dateien, Hin- und Rückweg |
| [x] | **9** Robustheit | Erster Start, wenig Speicher, Hintergrund, Absturz des Compilers, Fehlertexte | gezielte Emulator-Tests |
| [x] | **2b** Vorlagen 3, 5 und 9 | Neubau auf Basis von `singleColumn.ts`, ohne fremden Code | wie Schritt 2, Bilder der Vorlagen |
| [x] | **10** Lizenzen und Datenschutz | Lizenzseite, Datenschutztext, Barrierefreiheit | CI prüft Vollständigkeit |
| [x] | **11** Release vorbereiten | App Bundle, Store-Texte, Screenshots, Checkliste | letzter Check auf dem S10+. Schlüssel, Upload und Play Console übernimmst du |

[x] heißt: Der Schritt ist in der CI grün. Den letzten Check auf einem echten Gerät aus Schritt 11 hat der Nutzer am 28.12.2026 gemacht. Schritt 2b kommt nach Schritt 9, weil Lizenzseite (10) und Store-Bilder (11) alle Vorlagen brauchen.

**Arbeitsregeln**

* Kleine Commits mit Autor und Committer des ersten Commits, ohne Co-Authored-By und ohne Erwähnung von Claude.
* Bei jedem Bug erst ein Test, der ihn zeigt, dann der Fix. Wiederkehrende Fehlermuster werden zu Lint-Regeln. Tests werden nie abgeschwächt, übersprungen oder gelöscht, nur damit sie grün werden.
* Keine echten Lebensläufe, Schlüssel oder Passwörter im Repo. `.gitignore` und ein Secret-Scan in der CI sichern das ab.
* Was hier nicht baut (z. B. das Android-SDK), baut GitHub Actions. Lässt sich eine Workflow-Datei nicht pushen, bekommst du sie mit Zielpfad.

## 12. Risiken

| Risiko | Einschätzung | Gegenmaßnahme |
|---|---|---|
| Tectonic baut oder läuft nicht auf Android | mittel, TeXslate zeigt aber, dass es geht | Schritt 1 zuerst, klare Wechselkriterien |
| Zu langsam auf älteren Geräten | mittel, noch nicht gemessen | S10+-Messung, mitgeliefertes Format |
| GPL passt nicht zu deinen Plänen | deine Entscheidung | jetzt klären, nicht später |
| Lizenzen der Vorlagen | hoch bei 3, 5 und 9 | Neubau vor Veröffentlichung |
| Alte WebViews auf API 28 | mittel | Schritt 1 misst die Version |
| Maestro und WebView | mittel | UI Automator als Ausweg |
| Emulator-Tests sind langsam oder wackelig | mittel | schnelle Host-Tests zuerst, Wiederholungen werden sichtbar gemeldet |
| Zu wenige Tester | mittel | früh 15 bis 20 Personen ansprechen |

## 13. Offene Fragen an dich

**Vor dem Start nötig:**

1. **Compiler und GPL:** Darf die App unter GPL-3.0-or-later mit offenem Quellcode stehen, damit wir direkt mit Tectonic starten? *Empfehlung: ja.*
2. **Vorlagen 3, 5 und 9:** Neu bauen und zunächst mit 9 Vorlagen starten? *Empfehlung: ja.*

**Bis Schritt 2:**

3. **A4:** Sollen in der App alle Vorlagen A4 nutzen? *Ohne Antwort: ja.*

**Vor der Veröffentlichung:**

4. Bleibt die App kostenlos und ohne Werbung? Davon hängen Händlerstatus und öffentliche Adresse ab.
5. Welche Paket-ID soll die App bekommen? Sie lässt sich nach der Veröffentlichung nicht mehr ändern. *Entschieden am 28.12.2026: `de.pavith.cvset`. `namespace` und Kotlin-Pakete bleiben `org.example.cvset`.*
6. Hast du schon ein Play-Entwicklerkonto, und wurde es nach dem 13.11.2023 erstellt? Falls ja: Woher kommen die 12 Tester?
7. Wo soll die Datenschutzerklärung stehen, z. B. auf deiner CVset-Webseite?

## 14. Entscheidungen und Annahmen seit Schritt 6

Schritte 6 bis 11 sind auf Wunsch des Nutzers auf dem gemeinsamen Branch `feature/mvp` entstanden, ohne Veröffentlichung. Am 28.12.2026 hat der Nutzer den Merge auf `main` erlaubt, sobald alle Tests grün sind. Was der Nutzer anders haben möchte, lässt sich hier nachlesen und ändern.

**Schritt 6**

* Vorlagenwahl und PDF sind eigene Bildschirme direkt unter der Übersicht eines Lebenslaufs. Zwischen beiden wechselt man direkt, „Zurück“ führt immer zur Übersicht.
* Das PDF entsteht nur auf Knopfdruck. Nach einem Neustart zeigt die App wieder den Knopf und startet nicht von selbst. So kann ein Lebenslauf, an dem der Speicher scheitert, die App nicht in eine Endlosschleife bringen.
* Es gibt immer nur das zuletzt erstellte PDF, im Cache der App. Jede Änderung am Lebenslauf macht es ungültig, ein unveränderter wird nicht noch einmal erstellt.
* Der Fortschritt ist ein Balken ohne Prozentangabe, weil LaTeX seinen Fortschritt nicht kennt.
* Kann die Vorlage Zeichen nicht drucken, fragt die App vorher und nennt jedes Feld. Von dort führt ein Knopf zum Feld.
* Statt Zwei-Finger-Zoom gibt es „Vergrößern“ (doppelte Breite, seitlich verschiebbar).
* Die Bilder der Vorlagen zeigen erfundene Lebensläufe aus `testdata/sample/`, je nach Sprache des PDFs deutsch oder englisch. Nach Änderungen an Vorlagen: `npm run previews`.

**Schritt 6 auf API 31** (gelöst am 28.12.2026)

Drei Versuche am 27.12.2026 waren rot. Mit Erlaubnis des Nutzers folgte ein Vergleich auf dem Branch `chore/api-31-accessibility` (Lauf 52260799090, API 30, 31 und 33, nicht gemergt) und in Chromium 91 für Linux. Es sind zwei Fehler von WebView 91, die sich überlagert haben:

1. **Veralteter Text.** Ändert sich in einem Absatz, Listenpunkt oder `label` nur der Text, meldet WebView 91 weiter den alten. Bedienungshilfen lasen also „Creating the PDF …“, obwohl das PDF fertig war. Gezeigt hat das Maestro, TalkBack bekommt denselben Inhalt. Überschriften und Knöpfe sind nicht betroffen. Lösung: `ChangingText` ersetzt bei jeder Änderung das Element. Betroffen waren vier Stellen: der Status des PDFs, der Zeichenzähler, der Hinweis auf nicht druckbare Zeichen und die Hinweise in der Übersicht. `e2e/test.ts` lässt jetzt jeden Playwright-Test scheitern, der eine solche Stelle findet. Vor der Korrektur waren das 51 von 98.
2. **Leerer Bildschirm bei einem zweiten Bedienungshilfe-Dienst.** Verbindet sich ein neuer Dienst mit der schon laufenden App, meldet WebView 91 ihm nach dem nächsten Bildschirmwechsel eine leere Seite, auch ganz ohne PDF. Jeder Aufruf von `maestro test` ist ein solcher Dienst. Deshalb laufen `create-pdf`, `change-template` und `save-pdf` jetzt in einem einzigen Aufruf. Geprüft wird dasselbe wie vorher.

* **Bekannte Einschränkung:** Der zweite Fehler ist in der App nicht umgangen. Wer mit WebView 91 TalkBack aus- und wieder einschaltet, während CVset offen ist, muss die App vermutlich neu starten. Geprüft ist das nur mit Maestro, nicht mit TalkBack selbst. API 30 und 33 zeigen den Fehler nicht. Version 91 ist die des Emulators. Geräte mit Play Store haben meist eine neuere.
* Der frühere Hinweis, `store-version` sei auf API 31 grün, führte in die Irre: Der Ablauf prüfte den Text des Status gar nicht. Jetzt prüft er ihn.

**Schritt 8** (vorgezogen, weil er nicht von Schritt 6 abhängt)

* Import und Export laufen über die Systemdialoge von Android, ohne Berechtigung. „JSON teilen“ gehört dazu, weil Abschnitt 6 es für den Export vorsieht. Schritt 7 kann Speichern und Teilen für das PDF wiederverwenden.
* Der Import nimmt jede Datei im Dialog an, nicht nur solche mit dem Typ JSON. Viele Apps melden JSON-Dateien falsch, sie wären sonst ausgegraut.
* Titel ist der Dateiname. Die Sprache des PDFs steht beim Export in `meta.language`, weil cvset dafür kein Feld in der Datei hat. Fehlt sie, gilt die Sprache der App.
* Eine JSON-Datei ohne ein einziges Feld eines Lebenslaufs wird abgelehnt. Sonst entstünde aus jeder beliebigen JSON-Datei ein leerer Lebenslauf.
* Hat der Nutzer Webseite oder Adresse geleert, fehlen im Export auch `url` und `city`. Sonst würde der Import die Felder wieder füllen.
* Ein Lebenslauf mit zu langen Texten lässt sich exportieren, aber nicht importieren. Die App weist beim Export darauf hin.
* Beendet Android die App, während der Dialog zum Speichern offen ist, wird die Datei trotzdem geschrieben. Beim Import muss der Nutzer die Datei dann noch einmal wählen.
* CI-Lauf 52182543121: Teilen, Speichern in „Downloads“ und erneutes Importieren laufen auf allen vier Emulatoren durch, auch auf API 31. Die gespeicherte Datei und beide Lebensläufe sind vollständig (`scripts/check-export.ts`). Rot sind nur die beiden Abläufe aus Schritt 6.

**Schritt 2b** (vorgezogen, weil er nicht von Schritt 6 abhängt)

* 3 „Boxed Headings“: Libre Franklin, Überschriften in einem hellen Kasten. 5 „Hanging Headings“: Source Sans Pro, Name und Überschriften stehen links vor dem Text. 9 „Ruled Masthead“: Crimson Text, Name und Kontakt zwischen zwei Linien. Übernommen ist nur die Idee des Aussehens, kein Code.
* 5 und 9 heißen anders als in cvset, weil es andere Vorlagen sind. Die Nummern bleiben, damit Dateien aus cvset die ähnlichste Vorlage bekommen.
* Es kommen keine neuen Schriften und LaTeX-Pakete dazu. Die Schriften liegen weiter in den Ordnern der Vorlagen 2, 6 und 12.
* Kyrillisch drucken jetzt 2, 3, 5, 10 und 12. Vorlage 9 druckt wie 1, 4, 6, 7 und 8 „SS“ statt ẞ.
* Unter Linux bestehen alle Testfälle mit allen zwölf Vorlagen, die Vorlagen 10 bis 12 haben sich nicht geändert.
* CI-Lauf 52185230947: Alle zwölf Vorlagen sind unter Linux und auf allen vier Emulatoren geprüft. `npm run check` war dort noch rot, weil ein Playwright-Test neun statt zwölf Vorlagen erwartete. Der Test ist angepasst.

**Schritt 10** (vorgezogen, weil er nicht von Schritt 6 abhängt)

* Die App hat neue Bildschirme: „Über die App“ mit Version, GPL-Hinweis und Quellcode, „Lizenzen“ und „Datenschutz“. Erreichbar sind sie unten in der Liste.
* `npm run licenses` schreibt `public/licenses.json` mit 397 Teilen und ihren Lizenztexten: App, Vorlagen, Schriften, Compiler, 277 Rust-Pakete, LaTeX-Pakete, Android-Bibliotheken und npm-Pakete. Rust-, npm- und TeX-Pakete findet das Skript selbst, der Rest steht in `licenses/parts.json`. Es ist eine technische Zusammenstellung, keine Rechtsberatung.
* Die CI schlägt fehl, wenn die Liste veraltet ist, eine Android-Bibliothek keinen Eintrag hat oder die Datei in der App fehlt.
* Die WebView meldet Abstürze und Nutzung sonst an Google. Das ist jetzt abgeschaltet (`MetricsOptOut`), sonst wäre der Datenschutztext falsch.
* `docs/privacy.de.md` und `privacy.en.md` entstehen aus den Texten der App. Name und Kontakt für die Webseite musst du ergänzen.
* Barrierefreiheit: `axe` prüft jeden Bildschirm auf Handy und Tablet, ein zweiter Test prüft doppelt so große Schrift. Gefunden und behoben: Das vergrößerte PDF ließ sich nicht mit der Tastatur verschieben.
* CI-Lauf 52190243310: Lizenzseite und Datenschutztext sind auf allen vier Emulatoren grün. Rot sind nur die beiden Abläufe aus Schritt 6.

**Schritt 7**

* „PDF speichern“ und „PDF teilen“ stehen auf dem Bildschirm des PDFs. Der Dateiname ist der Titel des Lebenslaufs. Gespeichert wird eine Kopie, ein neues PDF ändert sie nicht mehr.
* Der Emulator speichert nach „Downloads“ und vergleicht die Datei Byte für Byte mit dem PDF der App.
* CI-Lauf 52193129786: grün auf API 28, 36 und 36 mit 16-KB-Seiten. Auf API 31 kommt der Ablauf nicht bis zum Speichern, weil er auf Schritt 6 aufbaut.

**Schritt 9**

* Die LaTeX-Dateien werden beim Start im Hintergrund eingerichtet. Schlägt das fehl, nennt erst der nächste Versuch, ein PDF zu erstellen, den Grund.
* Ein neuer Auftrag beendet den alten, statt abgelehnt zu werden. Vorher konnte ein Auftrag, dessen Seite Android beendet hat, bis zu 60 Sekunden lang jedes neue PDF verhindern. Der Fehlercode `busy` ist entfallen.
* Android gibt Apps schon bei 500 MB freiem Platz keinen Speicher mehr reserviert. Die App prüft deshalb selbst nach und lehnt erst ab, wenn wirklich weniger als 80 MB frei sind.
* Volles Gerät: getestet beim Einrichten und beim Erstellen. Das letzte PDF bleibt erhalten, danach klappt es wieder.
* CI-Lauf 52200771456 meldete bei vollem Gerät einmal einen Absturz (API 36). Der Grund lag im Compiler-Programm: `println!` und `eprintln!` beenden es, wenn sich die Meldungen nicht mehr speichern lassen. Behoben mit einem Test gegen `/dev/full`, Clippy verbietet beide Befehle jetzt.
* Beendet Android den Compiler, meldet die App zu wenig Arbeitsspeicher, bei einem Absturz ein unerwartetes Problem. Danach klappt der nächste Versuch.
* Technische Details weisen darauf hin, dass sie Teile des Lebenslaufs enthalten können. Einen Knopf zum Teilen gibt es nicht, der Text lässt sich kopieren.

**Schritt 11**

* Die CI baut das App Bundle (unsigniert, Artefakt `store`) und daraus die App, die Google Play ausliefern würde. Der Ablauf `store-version` testet sie mit einem Wegwerf-Schlüssel, weil der gekürzte Code andere Fehler haben kann als die Testversion.
* `store/` enthält Texte und Bilder auf Deutsch und Englisch, ein Test prüft Längen und Größen. Die Bilder zeigen echte Bildschirme und ein echtes PDF mit erfundenen Daten.
* Alles, was nur du tun kannst, steht in `docs/release.md`: Schlüssel und Play Console. Icon und die Webseite für den Datenschutz (`https://pavith.runs-on.dev/app/privacy`) sind seit dem 28.12.2026 fertig.
* Die Version steht nur noch in `package.json`.

**CI-Lauf 52195904471** mit allen Schritten, noch vor der Lösung für API 31:

* Grün: `npm run check`, TeX-Test, beide Compiler, `check:android` mit App Bundle und die Emulatoren mit API 28, 36 und 36 mit 16-KB-Seiten. Alle 15 Instrumentierungstests laufen auch auf API 31 durch.
* Rot: nur API 31 mit `create-pdf`, `change-template` und dem darauf aufbauenden `save-pdf`.
* Ein PDF dauert auf den Emulatoren im Mittel 0,7 bis 1,1 s und braucht 173 bis 177 MB. Das sind Werte vom `x86_64`-Emulator, nicht von einem Handy.

**Nach dem Test auf dem Handy (28.12.2026)**

* Paket-ID `de.pavith.cvset`. Die Testversion davor (`org.example.cvset`) ist für Android eine andere App.
* Icon: „CV“ mit einem Haken als V, vom Nutzer aus sechs Vorschlägen gewählt. Farben wie auf der Website (`#14171D`, `#22D7A6`). `npm run store:images` liest Formen und Hintergrund aus den Android-Dateien.
* Lizenzen an den Quellen geprüft (Abschnitt 9). Vorlage 1 hat eine eigene Überschrift, alle 84 PDFs bestehen die Prüfung.
* CI: [Paket-ID](https://github.com/PavithV/resumeApp/actions/runs/52279323221) und [Lizenzen](https://github.com/PavithV/resumeApp/actions/runs/52280308687). Der letzte Stand läuft auf dem Branch `feat/app-icon`.
* CI-Lauf 52327448444 (nur README geändert) war auf API 31 rot: `saysWhenTheDeviceIsFull` erwartete einen Fehler, das PDF gelang aber. Der Compiler ist in Ordnung: Auf einem Laufwerk mit 0 bis 60 KB freiem Platz meldet er unter Linux entweder „voll“ oder liefert ein vollständiges PDF, schon ein freier Block von 4 KB kann reichen. Der Test hält das Gerät jetzt während des ganzen Laufs voll.

**Neues Aussehen** (28.12.2026, Branch `feat/modern-look`)

Gewünscht war ein schlichtes, modernes Aussehen im Stil von shadcn/ui, nur mit eigenem CSS. Funktionen, Daten und PDFs sind gleich geblieben, neu ist nur der Schalter „Sortieren“.

* Farben, Abstände, Radien und Schriftgrößen stehen als Variablen oben in `src/style.css`. `src/style.test.ts` meldet feste Werte und CSS, das Chrome 69 nicht kennt.
* Schrift: Geist aus dem npm-Paket `@fontsource-variable/geist` (OFL-1.1), sie liegt in der App. ä, ö, ü, ß, ẞ, € und polnische Buchstaben sind geprüft.
* „PDF erstellen“ steht unten fest, in der Übersicht und in der Vorlagenwahl. Bei offener Tastatur, in niedrigen Fenstern und bei sehr großer Schrift steht die Leiste am Ende der Seite, damit mindestens 400 Pixel frei bleiben.
* Die Pfeile zum Umsortieren erscheinen erst nach „Sortieren“ und nur ab zwei Elementen. Der Fokus bleibt beim verschobenen Element.
* Auf dem Bildschirm des PDFs ist „PDF speichern“ der Hauptknopf. „Vorlage wechseln“ steht bei der Vorlage statt in der Kopfleiste.
* In der Liste sind „Duplizieren“ und „Löschen“ Icons mit den bisherigen Beschriftungen für Bedienungshilfen. Bei 320 Pixeln Breite stehen sie unter dem Titel.
* Die Icons für Duplizieren und Speichern waren nicht vorgegeben, sie sind im selben Stil gezeichnet.
* Eine Meldung wie „Gespeichert: …“ scrollt sich selbst ins Bild, sonst läge sie hinter der Leiste.
* Gefunden und behoben, waagerechtes Scrollen: Bei 320 Pixeln und doppelter Schrift ragten lange Wörter heraus. Die alten Tests merkten das nicht, weil `window.innerWidth` auf dem Handy mitwächst.
* Gefunden und behoben, Meldung für Bedienungshilfen: Auf API 36 fehlte „Saved: …“, weil die leere Meldung vorher mit `display: none` ausgeblendet war.
* Gefunden und behoben, fehlende Kopfleiste: Auf API 28 war die Kopfleiste der Übersicht oft schwarz oder leer, auf API 28 und 31 fehlten Ränder von Feldern und Knöpfen. Das alte Chromium verzeichnet sich, wenn der Grafikchip mehrere verschiedene Icons in eine Fläche malt. Ohne Icons oder ohne Grafikchip war alles richtig, auch ein zweiter Grafiktreiber zeigte die schwarze Leiste. Jedes Icon hat jetzt eine eigene Fläche. Gefunden durch Vergleiche auf dem Branch `chore/webview-drawing` (Läufe 52346989769, 52351960734 und 52353230562, nicht gemergt).
* Gefunden und behoben, Dialog: In alten WebViews war der Hintergrund nicht abgedunkelt. `::backdrop` bekommt Variablen von `:root` erst seit Chrome 122.
* Gefunden und behoben, Name eines Lebenslaufs: Chrome 69 hängt durch `::after` ein Leerzeichen an den Namen eines Knopfs.
