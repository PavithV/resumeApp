# CVset for Android

Lebenslauf eingeben, Vorlage wählen, PDF mit echtem LaTeX direkt auf dem Handy
erzeugen. Ohne Backend, ohne Login, ohne INTERNET-Berechtigung.

Stand: Zwölf Vorlagen in A4, auf Deutsch und Englisch. In der App lassen sich Lebensläufe
verwalten, vollständig ausfüllen, als JSON-Datei importieren, exportieren und teilen. Aus
jedem entsteht ein PDF, das die App anzeigt. Es fehlen noch: das PDF speichern und teilen,
Lizenzseite, Datenschutztext und die Vorbereitung für den Play Store. Unter Android 12
(API 31) schlagen zwei Tests fehl, siehe [PLAN.md](PLAN.md), Abschnitt 14.

## Aufbau

| Ordner                          | Inhalt                                          |
| ------------------------------- | ----------------------------------------------- |
| `src/core/`                     | Vorlagen und `sanitize` aus cvset               |
| `src/compiler/`                 | Schnittstelle zum Compiler und Ersatz für Tests |
| `src/storage/`                  | Lebensläufe verwalten und speichern             |
| `src/exchange/`                 | Dateien öffnen, speichern und teilen            |
| `src/features/`                 | Bildschirme und Editor                          |
| `src/i18n/`                     | Texte der Oberfläche auf Deutsch und Englisch   |
| `native/`                       | Compiler: ein kleines Rust-Programm um Tectonic |
| `tex/`                          | Skript und Prüfsummen für die LaTeX-Dateien     |
| `android/`                      | App und Kotlin-Plugins                          |
| `e2e/`, `maestro/`, `testdata/` | Tests und erfundene Lebensläufe                 |

## Befehle

Voraussetzung ist Node 24. Den Android-Build übernimmt GitHub Actions
(`.github/workflows/ci.yml`), die fertigen APKs liegen dort als Artefakt `apk`.

| Befehl                                      | Zweck                                            |
| ------------------------------------------- | ------------------------------------------------ |
| `npm run dev`                               | Oberfläche im Browser, mit ersetztem Compiler    |
| `npm run check`                             | TypeScript, ESLint, Prettier, Vitest, Playwright |
| `npm run check:android`                     | ktlint, detekt, Android Lint, Kotlin-Tests       |
| `scripts/emulator-test.sh <APKs> <Ausgabe>` | Tests auf Gerät oder Emulator                    |

## Lizenz

GPL-3.0-or-later, siehe [LICENSE](LICENSE). Der PDF-Teil von Tectonic enthält
Code unter GPL-2.0-or-later. Vorlagen und `sanitize` stammen aus resumake.io von
Saad Quadri (MIT, siehe [src/core/LICENSE-MIT](src/core/LICENSE-MIT)).
