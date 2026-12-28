# CVset für Android

Android-App: Lebenslauf eingeben, Vorlage wählen, PDF mit echtem LaTeX offline auf dem Handy erzeugen. Ziel ist der Play Store. Mit dem Nutzer Deutsch sprechen. Code, Kommentare und Commits sind Englisch.

**Zuerst [PLAN.md](PLAN.md) lesen.** Dort stehen Architektur, Edge Cases, Lizenzen, Schritte (Abschnitt 11) und Messwerte (Abschnitt 4).

## Stand

- Alle Schritte aus PLAN.md (1 bis 11 und 2b) sind fertig und in der CI grün. Der aktuelle Stand liegt auf `main`.
- Plan freigegeben: Tectonic, App unter GPL-3.0-or-later, alle zwölf Vorlagen.
- Schritt 1 ist fertig: eine App mit einem Knopf und Vorlage 10, in der CI grün auf API 28, 31, 36 und 36 mit 16-KB-Seiten.
- Der Nutzer will keine Messung auf dem S10+. Er hat die App am 28.12.2026 auf seinem Handy getestet, sie lief gut. Zeiten auf einem Gerät mit `arm64` sind nicht gemessen, die Emulatoren sind `x86_64`.
- Schritt 2 ist fertig: Vorlagen 1, 2, 4, 6, 7, 8, 10, 11 und 12 in A4, auf Deutsch und Englisch. 3, 5 und 9 sind neu gebaut (Schritt 2b, `singleColumn.ts`), ohne den alten Code.
- Schritt 3 ist fertig: Eingaben werden geprüft, bereinigt und maskiert. Meldungen beim Import gibt es seit Schritt 8.
- Schritt 4 ist fertig: Liste, Anlegen, Umbenennen, Duplizieren, Löschen und laufendes Speichern in Dateien.
- Schritt 5 ist fertig: Editor für alle Abschnitte mit Umsortieren, Oberfläche auf Deutsch und Englisch, Handy und Tablet. Nach einem Neustart öffnet die App den letzten Bildschirm.
- Schritte 6 bis 11 sind fertig: Vorlagenwahl und PDF-Ansicht, Speichern und Teilen, Import und Export, Robustheit, Lizenzen und Datenschutz, App Bundle und Store-Material. Entscheidungen dazu stehen in PLAN.md, Abschnitt 14.
- Bekannte Einschränkung unter Android 12 mit WebView 91: Verbindet sich eine Bedienungshilfe neu, während die App offen ist, bekommt sie nach dem nächsten Bildschirmwechsel eine leere Seite, bis die App neu startet. Ein Fehler von WebView 91, PLAN.md, Abschnitt 14.
- Lizenzen sind am 28.12.2026 an den Quellen geprüft, PLAN.md, Abschnitt 9.
- Icon („CV“ mit Haken) und Datenschutzseite (`https://pavith.runs-on.dev/app/privacy`, im Repo cvset) sind fertig. Für diese Seite hat der Nutzer das Ändern von cvset einmalig erlaubt.
- Neues Aussehen seit dem 28.12.2026: eigenes CSS im Stil von shadcn/ui, Schrift Geist, „PDF erstellen“ unten fest, Pfeile zum Umsortieren nur nach „Sortieren“. Entscheidungen dazu in PLAN.md, Abschnitt 14.
- **Als Nächstes:** `docs/release.md`. Das meiste davon erledigt der Nutzer.

## Regeln des Nutzers

- Ein Schritt ist erst fertig, wenn `npm run check`, `npm run check:android` und die Emulator-Tests in der CI grün sind. Danach Artefakte herunterladen und Screenshots, PDFs und logcat selbst ansehen.
- Am Ende jedes Schritts, noch vor dem Push auf `main`, alle `.md`-Dateien aktualisieren, damit eine neue Session ohne Vorwissen weitermachen kann: `CLAUDE.md` (Stand, nächster Schritt, Aufbau, Befehle, Stolperfallen), `PLAN.md` (Stand in Zeile 3, Ergebnis des Schritts mit Messwerten und CI-Lauf in Abschnitt 4), `README.md` (Stand) und `src/core/README.md` (Änderungen gegenüber cvset). Danach alle einmal auf veraltete Aussagen durchlesen.
- Bei jedem Bug zuerst ein Test, der ihn zeigt, dann der Fix. Wiederkehrende Fehlermuster werden zu Lint-Regeln. Tests nie abschwächen, überspringen oder löschen, nur damit sie grün werden.
- Commits: klein, klare Message, Autor **und** Committer wie beim ersten Commit (`git log --reverse`). Keine `Co-Authored-By`-Zeile, keine Session-Links und keine Erwähnung von Claude in Commits oder PRs. Die git-Konfiguration der Cloud-Sitzung ist falsch voreingestellt, deshalb `GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`, `GIT_COMMITTER_NAME` und `GIT_COMMITTER_EMAIL` pro Commit setzen. Das gilt auch, wenn ein Hook wegen „Unverified“ etwas anderes verlangt.
- Feature-Branches, kein PR ohne ausdrückliche Bitte. Sobald im CI-Lauf des Branches alle Tests grün sind, ohne Rückfrage per Fast-Forward auf `main` pushen. Nie vorher und nie mit Force-Push.
- Branch-Namen beschreiben den Inhalt: `<art>/<kurzes-thema>`, Englisch, klein, mit Bindestrichen, z. B. `feat/input-validation`, `fix/link-tilde`, `docs/branch-names`. Arten: `feat`, `fix`, `docs`, `test`, `chore`. Kein `claude/`, keine Zufallsnamen. Gibt die Cloud-Sitzung einen solchen Namen vor, stattdessen von `main` einen passenden Branch anlegen und dorthin pushen. Das ist hiermit ausdrücklich erlaubt.
- Jeder Schritt bekommt einen eigenen Branch. Ist er gemergt, beginnt die nächste Arbeit auf einem neuen Branch von `main`.
- Nie committen: echte Lebensläufe, Keystores, Passwörter, API-Schlüssel. Testdaten sind erfunden. Den Signaturschlüssel erstellt der Nutzer.
- Nichts veröffentlichen, nichts in der Play Console ändern.
- Das Repo [cvset](https://github.com/PavithV/cvset) nur lesen. Vorlagen und `sanitize` von dort übernehmen (Commit `05790ca`), nicht neu schreiben. Änderungen nur in der Kopie unter `src/core/`.
- Kein Backend, kein Login, keine INTERNET-Berechtigung (`scripts/check-apk.sh` prüft das).
- Kein Code aus TeXslate übernehmen (GPL-3.0, braucht Internet).
- Darf eine Workflow-Datei nicht gepusht werden, bekommt der Nutzer sie mit Zielpfad.

## Aufbau

- `src/core/`: Vorlagen, `sanitize` und Typen aus cvset. Weg einer Eingabe: `parse.ts` (`parseResume` für fremde Dateien, `readResume` für eigene) → `getTemplateData` → `sanitize` (`clean.ts` bereinigt und meldet nicht druckbare Zeichen, `escape.ts` maskiert) → Vorlage. `fields.ts` beschreibt jedes Feld. Ein neues Feld gehört zuerst dorthin, sonst kommt es nicht im PDF an.
- `src/storage/`: `library.ts` hält alle Lebensläufe im Speicher und schreibt Änderungen selbst weg. Die Oberfläche ändert Lebensläufe nur über diese Klasse (`change`) und speichert nie selbst. `document.ts` beschreibt eine Datei (Titel, Sprache, Daten, `schemaVersion`, Lebenslauf). `storage.ts` ist die Schnittstelle zu den Dateien, `native.ts` ruft `StoragePlugin.kt` auf, `fake.ts` nimmt im Browser `localStorage`.
- `src/features/`: Bildschirme. `route.ts` legt den offenen Bildschirm in der Adresse ab, damit die Zurück-Taste und der Neustart funktionieren. Ein neuer Bildschirm oder Dialog gehört dort hinein, jeder Teil der Adresse ist eine Stufe tiefer. Bildschirme öffnen nur mit `navigate`, sonst stimmt der Verlauf nicht.
- `src/features/editor/`: `form.ts` listet die Eingaben pro Abschnitt, die Art des Felds kommt aus `fields.ts`. Ein neues Feld gehört in beide Dateien und in die Texte, ein Test und `tsc` melden, was fehlt. `edit.ts` ändert den Lebenslauf über Pfade wie `work.0.name`. Handy oder Tablet entscheidet nur `style.css`.
- `src/style.css`: das ganze Aussehen. Farben, Abstände, Radien und Schriftgrößen stehen nur oben als Variablen. Bausteine: Karte `.card`, Zeilen `.rows`, Meldung `.problem`, zwei nebeneinander `.pair`. Ein `button` ohne Klasse ist der Nebenknopf, dazu `.primary`, `.danger`, `.text` (ohne Rand) und `.bare` (nur Icon). `src/style.test.ts` meldet feste Werte und alles, was Chrome 69 nicht kennt. Keine UI-Bibliothek, kein Tailwind, kein Icon-Paket.
- `src/features/TopBar.tsx` ist die Kopfleiste jedes Bildschirms, `ListItem.tsx` eine Zeile, die etwas öffnet, `Icon.tsx` enthält alle Icons als SVG-Pfade.
- `src/features/CreatePdf.tsx` ist die Leiste mit „PDF erstellen“. `useBottomBar.ts` entscheidet, ob sie unten fest steht: nicht bei offener Tastatur, in niedrigen Fenstern oder wenn sie zu hoch wird.
- `src/features/keyboard.ts` setzt `data-keyboard` am `html`, sobald jemand mit der Tastatur bedient. Nur dann zeigen Knöpfe und Links einen Rahmen, weil Chrome 69 `:focus-visible` nicht kennt.
- `src/features/ChangingText.tsx`: für jeden Text in einem Absatz, Listenpunkt oder `label`, der sich ändert, während er zu sehen ist. Sonst melden Bedienungshilfen in WebView 91 den alten Text.
- `e2e/test.ts`: `test` für alle Playwright-Tests, ESLint verbietet dort das von `@playwright/test`. Es meldet Stellen, an denen `ChangingText` fehlt.
- `src/i18n/`: alle Texte der Oberfläche, `de.ts` gibt die Form vor. Die Sprache kommt vom Gerät (Deutsch oder sonst Englisch) und ist unabhängig von der Sprache des PDFs. ESLint verbietet feste Texte in `.tsx`-Dateien.
- `src/exchange/`: Dateien außerhalb der App über die Systemdialoge (öffnen, speichern, teilen), `native.ts` ruft `ExchangePlugin.kt` auf. Den Inhalt der Dateien schreibt und liest `src/storage/transfer.ts`.
- `src/features/licenses.ts` beschreibt `public/licenses.json`. Die Datei schreibt `scripts/licenses.ts`, von Hand gepflegt wird nur `licenses/parts.json`.
- `store/`: Texte und Bilder für den Play Store. `docs/release.md` ist die Checkliste, `docs/privacy.*.md` entsteht aus `src/i18n/`.
- `src/compiler/pdf-maker.ts`: hält das zuletzt erstellte PDF und den laufenden Auftrag. Die Bildschirme starten und beenden ein PDF nur darüber.
- `src/compiler/compiler.ts`: Schnittstelle und Fehlercodes. Die Oberfläche kennt nur diese Datei. `native.ts` ruft das Kotlin-Plugin auf, `fake.ts` ersetzt es im Dev-Server und in Playwright.
- `native/`: Rust-Programm `cvset-tex` um Tectonic. Es liegt als `libcvsettex.so` in der App und startet für jedes PDF als neuer Prozess, weil TeX globalen Zustand behält. Die Exit-Codes in `compile.rs` und `TexRunner.kt` müssen übereinstimmen.
- `tex/`: `pack.py` baut `tex.zip` (LaTeX-Dateien und fertiges Format) aus festgeschriebenen Ubuntu-Paketen. `files.json` enthält die Prüfsummen, `licenses.json` die Lizenzen. Eine Datei ohne Lizenzeintrag bricht den Build ab.
- `testdata/resumes/de/` und `en/` × alle Vorlagen = Testfälle. Weicht das PDF gewollt von der Eingabe ab, steht das Erwartete in `testdata/expected/`. Dazu kommt pro Vorlage `every-character`, jedes Feld mit allen erlaubten Zeichen (`scripts/cases.ts`), auf Linux und im Emulator kompiliert und mit Poppler geprüft.

## Befehle

Capacitor braucht Node 24, in der Cloud-Sitzung: `export PATH=/opt/node24/bin:$PATH`. `npm run check` braucht vorher `npm ci`.

Compiler und TeX-Paket lokal bauen (Ubuntu):

```bash
apt-get install -y poppler-utils valgrind libfontconfig-dev libfreetype-dev libgraphite2-dev libicu-dev libpng-dev
(cd native && cargo build --release)
python3 tex/pack.py download
python3 tex/pack.py build --program native/target/release/cvset-tex
```

Nach Änderungen an Vorlagen, die neue LaTeX-Dateien brauchen, vor `build`:

```bash
python3 tex/pack.py collect --program native/target/release/cvset-tex
```

Nach Änderungen am Aussehen einer Vorlage die Bilder für die Vorlagenwahl neu erzeugen (`public/previews/`):

```bash
npm run previews -- native/target/release/cvset-tex build/tex/pack/bundle build/tex/pack/formats
```

Nach Änderungen an Paketen (npm, Rust, Gradle, TeX) die Lizenzliste neu schreiben, nach Änderungen am Datenschutztext `docs/`:

```bash
npm run licenses
npx vitest run scripts/privacy.test.ts -u
```

Nach Änderungen an Icon oder Oberfläche die Store-Bilder neu erzeugen:

```bash
npm run store:images -- native/target/release/cvset-tex build/tex/pack/bundle build/tex/pack/formats
```

Alle Fälle kompilieren und prüfen:

```bash
npm run cases:render
npm run cases:compile -- native/target/release/cvset-tex build/tex/pack/bundle build/tex/pack/formats build/host
npm run cases:check -- build/host
```

**Android baut nur in der CI**, weil `dl.google.com` in der Cloud-Sitzung gesperrt ist. ktlint und detekt gibt es auf Maven Central (`ktlint-cli-…-all.jar`, `detekt-cli-…-all.jar`), sie laufen auch lokal. Von `gh run` geht nur `gh run list -b <branch>`, der Rest über REST. Ein Lauf dauert rund 18 Minuten:

```bash
gh api 'repos/PavithV/resumeApp/actions/runs?per_page=3'
gh api repos/PavithV/resumeApp/actions/jobs/JOB_ID/logs
gh api repos/PavithV/resumeApp/actions/artifacts/ARTIFACT_ID/zip > artifact.zip
```

Ein neuer Push bricht den laufenden CI-Lauf desselben Branches ab.

## Stolperfallen

- Älteste WebView ist Chrome 69 (API 28). `src/tsconfig.json` erlaubt deshalb nur ES2018, zu neue Funktionen sind Compilerfehler.
- `tsc` erkennt zu neue Browserfunktionen und CSS nicht. In Chrome 69 fehlen zum Beispiel `crypto.randomUUID`, `structuredClone`, `dateStyle` und `gap` in Flex-Layouts.
- Auf kleinen Bildschirmen lässt die Tastatur nur etwa 320 × 380 Pixel frei. Was beim Tippen sichtbar sein muss, gehört nach oben.
- Knöpfe bekommen beim Tippen keinen Fokus (`keepFocus` in `src/App.tsx`). Sonst schließt sich die Tastatur, und WebView 91 (API 31) scrollt einen halb sichtbaren Knopf mitten im Tipp weg, der Klick geht verloren. Deshalb auch keine anderen antippbaren Elemente als `button` verwenden, ohne sie dort einzutragen.
- Breite nie mit `window.innerWidth` vergleichen: Ragt etwas heraus, wächst der Wert auf dem Handy mit, und der Test merkt nichts. `documentElement.clientWidth` nehmen, ESLint prüft das in `e2e/`.
- Meldungen (`role="status"`) nie mit `display: none` ausblenden, solange sie leer sind: Auf API 36 erfahren Bedienungshilfen sonst nichts vom neuen Text. `src/style.test.ts` prüft das.
- Jedes Icon bekommt mit `will-change: transform` seine eigene Zeichenfläche. Ohne das verlieren WebView 69 und 91 Ränder und auf API 28 die ganze Kopfleiste, sobald mehrere verschiedene Icons zu sehen sind. Kein Test außer den Screenshots der Emulatoren zeigt das.
- Chrome vor 122 gibt CSS-Variablen von `:root` nicht an `::backdrop` weiter, deshalb stehen sie an beiden.
- Kein `::before` oder `::after` an Knöpfen: Chrome 69 hängt dem Namen ein Leerzeichen an, und Maestro findet ihn nicht mehr.
- Für Fehler in Chrome 69 hilft Chromium 69 für Linux (Snapshot 576753). Zeichenfehler zeigt es nicht, dafür braucht es den Emulator: auf einem `chore/`-Branch über die DevTools der WebView CSS-Varianten einspielen und Screenshots vergleichen.
- Maestro: `scrollUntilVisible` stimmt nicht bei offener Tastatur oder in WebView 69. Dort gilt ein Knopf weit unterhalb des Bildschirms als ein Pixel hoch und sichtbar. Stattdessen `swipe` oberhalb der Tastatur, siehe `maestro/edit-resume.yaml`.
- Maestro: Nach „Zurück“ ist ein Bildschirm noch so weit gescrollt wie vorher. Auf etwas warten, das dort zu sehen ist, nicht auf die Überschrift.
- Maestro: Liegt ein Knopf nach dem Scrollen unter der festen Leiste, gilt er als sichtbar, und das Tippen trifft „Zurück“. Vorher nach oben wischen, siehe `maestro/store-version.yaml`.
- Maestro: Jeder Aufruf von `maestro test` ist eine neue Bedienungshilfe. Verbindet sie sich mit der schon offenen App, meldet WebView 91 nach dem nächsten Bildschirmwechsel eine leere Seite. Abläufe, die aufeinander aufbauen, deshalb mit `runFlow` in einem Aufruf ausführen oder die App vorher neu starten.
- Ob ein Fehler an dem liegt, was WebView den Bedienungshilfen meldet, zeigt der Vergleich von Screenshot und `adb shell uiautomator dump`. Für WebView 91 hilft auch Chromium 91 für Linux (Snapshot 870763) mit `--enable-logging --vmodule=render_accessibility_impl=1`: Was dort nach einer Änderung nicht gemeldet wird, bleibt auf Android veraltet.
- In Instrumentierungstests startet `startActivitySync` nur eine Activity, die es noch nicht gibt. Ist sie schon offen, wartet es vergeblich.
- Tests mit vollem Gerät müssen den Speicher während des ganzen Laufs voll halten (`whileFull` in `CompilerTroubleTest.kt`): Gibt Android zwischendurch nur 4 KB frei, gelingt das PDF.
- Der Compiler läuft in einer Warteschlange (`JobQueue.kt`): Ein neuer Auftrag beendet den alten.
- Der Dev-Server ersetzt auch die Dialoge: `?exchange=cancel` oder `?exchange=<Fehlercode>`, `?fail=…` für den Compiler, `?storage=…` für den Speicher.
- Argumente eines Plugin-Aufrufs, der einen Dialog öffnet, müssen klein sein: Capacitor gibt sie Android zum Aufbewahren, zu lange beenden die App. Deshalb legt `stage` den Text vorher ab.
- Einen Fehler, der nur im Emulator auftritt, nicht am PC erraten: Auf einem eigenen `chore/`-Branch `console.log` einbauen, Capacitor schreibt es in `logcat.txt` der Artefakte.
- Capacitor behandelt die Zurück-Taste nicht, das macht `MainActivity` mit `history.back()`. `WebView.goBack` wäre falsch: Chrome überspringt dabei Bildschirme, die ohne Berührung geöffnet wurden, zum Beispiel nach einem Neustart.
- Die Emulatoren laufen auf Englisch, deshalb stehen in `maestro/` und `MainActivityTest.kt` englische Texte. Playwright läuft auf Deutsch, `e2e/language.spec.ts` auch auf Englisch.
- `maxLength` nicht für Felder des Lebenslaufs verwenden: Es schneidet eingefügten Text stillschweigend ab. Der Editor zeigt stattdessen einen Zähler.
- `normalizeResume` läuft nur beim Einlesen fremder Dateien. Ein zweites Mal würde es geleerte Felder wieder füllen.
- Vite startet pro Projekt nur einmal. Läuft noch ein Dev-Server, scheitert Playwright mit „Found another Vite dev process“.
- `||` bei Texten in `src/core` ist Absicht: Eine leere Überschrift soll den Standard bekommen.
- TypeScript bleibt bei 6.0, solange typescript-eslint 7 nicht unterstützt. Playwright bleibt bei 1.63, passend zum vorinstallierten Browser.
- `tex/src/widehyph.tex` nicht entfernen: Ohne dieses Trennmuster liest XeTeX bei seltenen Buchstaben fremden Speicher und stürzt manchmal ab. Prüfen: `scripts/check-hyphenation.sh native/target/release/cvset-tex build/tex/pack/bundle build/tex/pack/formats` (braucht valgrind).
- Android kann den Prozess der WebView jederzeit beenden. `MainActivity` lädt die Seite dann neu, ihr Zustand ist weg. Eingaben deshalb nie nur in React halten, sondern sofort an `Library.change` geben.
- Im Rust-Programm nur über `native/src/messages.rs` ausgeben: `println!` und `eprintln!` stürzen ab, wenn das Gerät voll ist.
- `native/src/readable.rs` korrigiert den kopierbaren Text im fertigen PDF („-“ statt U+2011, „ff“ statt Ligatur). `\XeTeXgenerateactualtext` ist keine Alternative, es schreibt in Tectonic falsche Zeichen.
- Wo eine Vorlage Buchstaben absichtlich ändert (Großschrift, Kapitälchen, SS statt ẞ), steht das pro Feld in `EXCEPTIONS` in `scripts/pdf-text.ts`. Alles andere muss genau wie eingegeben im PDF stehen.
- `tex/src/texglyphlist.txt` ist absichtlich leer: Die Datei aus TeX Live steht unter GPL nur Version 2 und passt nicht zur App. Neue Einträge in `tex/licenses.json` brauchen bei nicht genannter Lizenz einen Beleg (`evidence`).
- Neue Schriftdateien einmal als Zeichentabelle ansehen: Die Textprüfung merkt nicht, wenn ein Zeichen leer oder kaputt gezeichnet ist.
- Beschriftungen gehören in `src/core/templates/language.ts`. Links kommen fertig aus `sanitize`, Vorlagen setzen sie nur ein.
- Druckt eine Vorlage ein Feld in anderer Schrift oder in Großbuchstaben, muss das in `src/core/templates/characters.ts` stehen. Nach dem Tausch einer Schrift: `npm run characters`.
- Die Oberfläche ist immer hell, auch im Dunkelmodus. `styles.xml` ersetzt deshalb das dunkle Theme von Capacitor, und `SystemBars` in `capacitor.config.ts` legt dunkle Symbole fest. Beides gehört zusammen.
- `minSdk 28`, `targetSdk 36`. Die Paket-ID ist `de.pavith.cvset` und nach der ersten Veröffentlichung nicht mehr änderbar. `namespace` und Kotlin-Pakete heißen weiter `org.example.cvset`, das sieht kein Nutzer.
