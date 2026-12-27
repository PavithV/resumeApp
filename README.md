# CVset for Android

Lebenslauf eingeben, Vorlage wählen, PDF mit echtem LaTeX direkt auf dem Handy
erzeugen. Ohne Backend, ohne Login, ohne INTERNET-Berechtigung.

Stand: Schritt 3 aus [PLAN.md](PLAN.md). Neun Vorlagen sind fertig, in A4 und auf
Deutsch und Englisch, und Eingaben werden geprüft und bereinigt. Die App selbst hat
noch einen einzigen Knopf, der aus einem erfundenen Lebenslauf und Vorlage 10 ein PDF
macht und die Zeit misst.

## Aufbau

| Ordner                          | Inhalt                                          |
| ------------------------------- | ----------------------------------------------- |
| `src/core/`                     | Vorlagen und `sanitize` aus cvset               |
| `src/compiler/`                 | Schnittstelle zum Compiler und Ersatz für Tests |
| `native/`                       | Compiler: ein kleines Rust-Programm um Tectonic |
| `tex/`                          | Skript und Prüfsummen für die LaTeX-Dateien     |
| `android/`                      | App und Kotlin-Plugin                           |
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
