<div align="center">

<img src="store/de-DE/feature.png" alt="CVset macht aus deinen Angaben einen Lebenslauf als PDF, mit LaTeX und direkt auf deinem Gerät." width="100%" />

# CVset für Android

**Lebenslauf eingeben, Vorlage wählen, PDF mit echtem LaTeX direkt auf dem Handy erzeugen.**

Ohne Backend, ohne Login, ohne Internet.

[![CI](https://github.com/PavithV/resumeApp/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/PavithV/resumeApp/actions/workflows/ci.yml)
[![Lizenz: GPL-3.0-or-later](https://img.shields.io/badge/Lizenz-GPL--3.0--or--later-blue.svg)](LICENSE)
![Android 9 oder neuer](https://img.shields.io/badge/Android-9%2B-34A853.svg)

![Android](https://img.shields.io/badge/Android-34A853?style=for-the-badge&logo=android&logoColor=white)
![Kotlin](https://img.shields.io/badge/Kotlin-7F52FF?style=for-the-badge&logo=kotlin&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white)
![LaTeX](https://img.shields.io/badge/LaTeX-008080?style=for-the-badge&logo=latex&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

</div>

<p align="center">
  <img src="store/de-DE/phone-4.png" width="24%" alt="Übersicht eines Lebenslaufs" />
  <img src="store/de-DE/phone-3.png" width="24%" alt="Eine Stelle bearbeiten" />
  <img src="store/de-DE/phone-2.png" width="24%" alt="Eine Vorlage wählen" />
  <img src="store/de-DE/phone-1.png" width="24%" alt="Das fertige PDF" />
</p>

> [!NOTE]
> Alle geplanten Schritte sind fertig, ein erster Test auf einem Handy lief gut. Im Play Store
> ist die App noch nicht. Was davor noch zu tun ist, steht in [docs/release.md](docs/release.md).

## ✨ Funktionen

- 🎨 **Zwölf Vorlagen** in A4, mit Beschriftungen auf Deutsch oder Englisch
- 📄 **Echtes LaTeX auf dem Gerät:** Das PDF entsteht offline, die App zeigt, speichert und teilt es
- 🔒 **Privat:** Die App hat keine INTERNET-Berechtigung, deine Lebensläufe bleiben auf dem Handy
- 🗃️ **Mehrere Lebensläufe:** anlegen, duplizieren, Abschnitte umsortieren, gespeichert wird von selbst
- 🔁 **Import und Export** als JSON-Datei, passend zur Web-App [CVset](https://github.com/PavithV/cvset)
- 🌍 **Oberfläche auf Deutsch und Englisch**, für Handy und Tablet

## ⚙️ So entsteht das PDF

```mermaid
flowchart LR
    A["Eingaben<br/>React"] --> B["Prüfen und maskieren<br/>TypeScript"]
    B --> C["LaTeX-Vorlage"]
    C --> D["Tectonic<br/>Rust, eigener Prozess"]
    D --> E["PDF ansehen,<br/>speichern, teilen"]
```

## 🗂️ Aufbau

| Ordner                          | Inhalt                                                      |
| ------------------------------- | ----------------------------------------------------------- |
| `src/core/`                     | Vorlagen und `sanitize` aus cvset                           |
| `src/compiler/`                 | Schnittstelle zum Compiler und Ersatz für Tests             |
| `src/storage/`                  | Lebensläufe verwalten und speichern                         |
| `src/exchange/`                 | Dateien öffnen, speichern und teilen                        |
| `src/features/`                 | Bildschirme und Editor                                      |
| `src/i18n/`                     | Texte der Oberfläche auf Deutsch und Englisch               |
| `native/`                       | Compiler: ein kleines Rust-Programm um Tectonic             |
| `tex/`                          | Skript und Prüfsummen für die LaTeX-Dateien                 |
| `android/`                      | App und Kotlin-Plugins                                      |
| `licenses/`                     | Lizenztexte und die Liste der Teile, die kein Skript findet |
| `store/`, `docs/`               | Texte und Bilder für den Store, Datenschutz, Checkliste     |
| `e2e/`, `maestro/`, `testdata/` | Tests und erfundene Lebensläufe                             |

## 🛠️ Befehle

Voraussetzung ist Node 24. Den Android-Build übernimmt GitHub Actions
(`.github/workflows/ci.yml`), die fertigen APKs liegen dort als Artefakt `apk`.

```bash
npm ci
npm run dev
```

| Befehl                                      | Zweck                                            |
| ------------------------------------------- | ------------------------------------------------ |
| `npm run dev`                               | Oberfläche im Browser, mit ersetztem Compiler    |
| `npm run check`                             | TypeScript, ESLint, Prettier, Vitest, Playwright |
| `npm run check:android`                     | ktlint, detekt, Android Lint, Kotlin-Tests       |
| `scripts/emulator-test.sh <APKs> <Ausgabe>` | Tests auf Gerät oder Emulator                    |

Architektur, Entscheidungen und Messwerte stehen in [PLAN.md](PLAN.md).

## 📜 Lizenz und Dank

GPL-3.0-or-later, siehe [LICENSE](LICENSE). Der PDF-Teil von Tectonic enthält Code unter
GPL-2.0-or-later.

- [resumake.io](https://github.com/saadq/resumake.io) von Saad Quadri: Grundlage der Vorlagen und
  von `sanitize` (MIT, siehe [src/core/LICENSE-MIT](src/core/LICENSE-MIT))
- [Tectonic](https://tectonic-typesetting.github.io/): der LaTeX-Compiler
- [JSON Resume](https://github.com/jsonresume/jsonresume.org): Vorbild für die Vorlagen 10, 11 und 12

Alle Teile mit ihren Lizenzen zeigt die App unter „Über die App“.
