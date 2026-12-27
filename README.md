# CVset for Android

Lebenslauf eingeben, Vorlage wählen, PDF mit echtem LaTeX direkt auf dem Handy
erzeugen. Ohne Backend, ohne Login, ohne INTERNET-Berechtigung.

Stand: Schritt 5 aus [PLAN.md](PLAN.md). Neun Vorlagen sind fertig, in A4 und auf
Deutsch und Englisch, und Eingaben werden geprüft und bereinigt. In der App lassen sich
Lebensläufe verwalten und vollständig ausfüllen, auf Handy und Tablet, mit deutscher und
englischer Oberfläche. Sie werden laufend auf dem Gerät gespeichert. Vorlagenwahl und
Vorschau fehlen noch: Ein Knopf zum Testen macht aus einem erfundenen Lebenslauf und
Vorlage 10 ein PDF und misst die Zeit.

## Aufbau

| Ordner                          | Inhalt                                          |
| ------------------------------- | ----------------------------------------------- |
| `src/core/`                     | Vorlagen und `sanitize` aus cvset               |
| `src/compiler/`                 | Schnittstelle zum Compiler und Ersatz für Tests |
| `src/storage/`                  | Lebensläufe verwalten und speichern             |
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
