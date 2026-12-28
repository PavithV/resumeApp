import type { CompilerErrorCode } from '../compiler/compiler'
import type { Group } from '../features/licenses'
import type { ExchangeErrorCode } from '../exchange/exchange'
import type { ParseErrorCode } from '../core/parse'
import type { StorageErrorCode } from '../storage/storage'
import type { FieldName } from '../features/editor/form'
import type { SectionId } from '../core/section-order'

export type PrivacySection = { heading: string; paragraphs: string[] }

const sections: Record<SectionId, string> = {
  profile: 'Persönliche Daten',
  education: 'Ausbildung',
  work: 'Berufserfahrung',
  skills: 'Kenntnisse',
  projects: 'Projekte',
  awards: 'Auszeichnungen'
}

const fields: Record<FieldName, string> = {
  'profile.name': 'Name',
  'profile.email': 'E-Mail',
  'profile.phone': 'Telefon',
  'profile.location.address': 'Adresse oder Ort',
  'profile.website': 'Webseite',
  'education.institution': 'Schule oder Hochschule',
  'education.location': 'Ort',
  'education.studyType': 'Abschluss',
  'education.area': 'Fachrichtung',
  'education.startDate': 'Beginn',
  'education.endDate': 'Ende',
  'education.score': 'Note',
  'work.name': 'Arbeitgeber',
  'work.position': 'Position',
  'work.location': 'Ort',
  'work.startDate': 'Beginn',
  'work.endDate': 'Ende',
  'work.highlights': 'Aufgaben und Erfolge',
  'skills.name': 'Bereich',
  'skills.keywords': 'Kenntnisse',
  'projects.name': 'Projekt',
  'projects.startDate': 'Beginn',
  'projects.endDate': 'Ende',
  'projects.url': 'Link',
  'projects.description': 'Beschreibung',
  'projects.highlights': 'Aufgaben und Erfolge',
  'projects.keywords': 'Werkzeuge',
  'awards.title': 'Auszeichnung',
  'awards.date': 'Datum',
  'awards.awarder': 'Verliehen von',
  'awards.summary': 'Beschreibung'
}

const ONGOING = 'Leer lassen, wenn es noch andauert.'
const ONE_PER_LINE = 'Eine Angabe pro Zeile.'

const hints: Partial<Record<FieldName, string>> = {
  'education.endDate': ONGOING,
  'work.endDate': ONGOING,
  'projects.endDate': ONGOING,
  'skills.keywords': ONE_PER_LINE,
  'projects.keywords': ONE_PER_LINE
}

const examples: Partial<Record<FieldName, string>> = {
  'profile.name': 'Erika Muster',
  'profile.email': 'erika@example.org',
  'profile.location.address': 'Musterstraße 1, 12345 Musterstadt',
  'profile.website': 'example.org/erika',
  'education.institution': 'Hochschule Musterstadt',
  'education.studyType': 'B. Sc.',
  'education.area': 'Informatik',
  'education.startDate': '10/2015',
  'education.endDate': '09/2019',
  'education.score': '1,7',
  'work.name': 'Muster GmbH',
  'work.position': 'Entwicklerin',
  'work.startDate': '10/2019',
  'work.endDate': '12/2024',
  'skills.name': 'Sprachen',
  'skills.keywords': 'Deutsch\nEnglisch',
  'projects.startDate': '01/2023',
  'projects.endDate': '06/2023',
  'projects.url': 'example.org/projekt',
  'awards.date': '05/2022'
}

/** What went wrong in addition to "could not be saved" */
const storageErrors: Record<StorageErrorCode, string> = {
  out_of_space: 'Auf dem Gerät ist kein Platz mehr frei.',
  failed: ''
}

/** Follows "could not be created" */
const compilerErrors: Record<CompilerErrorCode, string> = {
  not_ready: 'Die App konnte ihre LaTeX-Dateien nicht einrichten.',
  cancelled: 'Der Vorgang wurde abgebrochen.',
  timeout: 'Es hat zu lange gedauert und wurde beendet.',
  out_of_space:
    'Auf dem Gerät ist zu wenig Platz frei. Die App braucht rund 100 MB.',
  out_of_memory:
    'Auf dem Gerät ist zu wenig Arbeitsspeicher frei. Andere Apps zu schließen kann helfen.',
  latex_error:
    'Diese Vorlage hat ein Problem mit dem Inhalt. Eine andere Vorlage klappt vielleicht.',
  crashed: 'Dabei gab es in der App ein unerwartetes Problem.'
}

/** Why a file was not imported */
const importErrors: Record<ParseErrorCode | ExchangeErrorCode, string> = {
  too_large: 'Die Datei ist zu groß für einen Lebenslauf.',
  not_text: 'Die Datei ist keine JSON-Datei.',
  not_json: 'Die Datei ist keine JSON-Datei, oder sie ist beschädigt.',
  not_a_resume: 'Die Datei enthält keinen Lebenslauf.',
  wrong_type: 'Diese Angaben haben eine Form, die die App nicht lesen kann:',
  too_long: 'Diese Texte sind zu lang:',
  no_app: 'Auf dem Gerät fehlt eine App, die Dateien auswählen kann.',
  out_of_space: storageErrors.out_of_space,
  failed: 'Die Datei konnte nicht gelesen werden.'
}

/** What went wrong in addition to "could not be saved" or "shared" */
const exchangeErrors: Record<ExchangeErrorCode, string> = {
  too_large: '',
  not_text: '',
  no_app: 'Auf dem Gerät fehlt eine App dafür.',
  out_of_space: 'Am gewählten Ort ist kein Platz mehr frei.',
  failed: 'Versuche es noch einmal oder wähle einen anderen Ort.'
}

const licenseGroups: Record<Group, string> = {
  app: 'Diese App',
  templates: 'Vorlagen',
  fonts: 'Schriften der Vorlagen',
  compiler: 'LaTeX-Programm',
  rust: 'Rust-Pakete',
  tex: 'LaTeX-Pakete',
  android: 'Android-Bibliotheken',
  web: 'Oberfläche'
}

/** docs/privacy.de.md is made from this, see scripts/privacy.test.ts */
const privacyText: PrivacySection[] = [
  {
    heading: 'Kurz gesagt',
    paragraphs: [
      'Alles, was du eingibst, bleibt auf deinem Gerät. Die App hat keinen Zugriff auf das Internet, kein Benutzerkonto, keine Werbung und keine Statistik. Wir bekommen keine Daten von dir.'
    ]
  },
  {
    heading: 'Was die App speichert',
    paragraphs: [
      'Deine Lebensläufe liegen im privaten Speicher der App. Andere Apps können sie dort nicht lesen.',
      'Dazu kommen das zuletzt erstellte PDF mit seinen Arbeitsdateien, die zuletzt gespeicherte oder geteilte Datei und der Bildschirm, der zuletzt offen war.',
      'Die Sicherung von Android in die Cloud und die Übertragung auf ein neues Gerät sind für diese App ausgeschaltet.'
    ]
  },
  {
    heading: 'Wann Daten die App verlassen',
    paragraphs: [
      'Nur wenn du selbst eine Datei speicherst oder teilst. Du wählst den Ort oder die App. Was dort mit der Datei geschieht, zum Beispiel bei einem Cloud-Speicher oder einer E-Mail, bestimmt dieser Anbieter.',
      'Links in der App und im PDF öffnen sich in deinem Browser. Dafür gelten die Regeln des Browsers und der Webseite.'
    ]
  },
  {
    heading: 'Berechtigungen',
    paragraphs: [
      'Die App braucht keine. Beim Importieren und Speichern bekommt sie nur Zugriff auf die eine Datei, die du auswählst.'
    ]
  },
  {
    heading: 'Daten löschen',
    paragraphs: [
      'Einen Lebenslauf löschst du in der Liste. Das zuletzt erstellte PDF und die zuletzt gespeicherte oder geteilte Datei bleiben in der App, bis neue entstehen oder du in den Android-Einstellungen den Cache der App leerst. Mit der App löscht Android alle ihre Daten. Dateien, die du gespeichert oder geteilt hast, bleiben bestehen.'
    ]
  }
]

export const de = {
  /** for dates and numbers */
  locale: 'de',
  loading: 'Lebensläufe werden geladen …',
  loadFailed: 'Die Lebensläufe konnten nicht geladen werden.',
  tryAgain: 'Erneut versuchen',
  saveFailed: 'Deine Änderungen konnten nicht gespeichert werden.',
  deleteFailed: 'Der Lebenslauf konnte nicht gelöscht werden.',
  storageErrors,
  saved: 'Gespeichert',
  notSaved: 'Noch nicht gespeichert',
  back: 'Zurück',
  cancel: 'Abbrechen',
  delete: 'Löschen',
  deleteItem: (name: string) => `${name} löschen`,
  duplicate: 'Duplizieren',
  duplicateItem: (name: string) => `${name} duplizieren`,
  undo: 'Rückgängig',
  moveUp: (name: string) => `${name} nach oben`,
  moveDown: (name: string) => `${name} nach unten`,
  /** shows the arrows that move something */
  sort: 'Sortieren',
  sortDone: 'Fertig',
  /** The same buttons for screen readers, which need to know what is sorted */
  sortList: (name: string) => `${name} sortieren`,
  sortListDone: (name: string) => `${name} sortieren: Fertig`,

  languages: { de: 'Deutsch', en: 'Englisch' },
  resumes: 'Lebensläufe',
  newResume: 'Neuer Lebenslauf',
  noResumes: 'Du hast noch keinen Lebenslauf angelegt.',
  /** title of a new resume */
  resume: 'Lebenslauf',
  /** added to the title of a duplicate */
  copy: 'Kopie',
  untitled: 'Ohne Titel',
  changed: (language: string, date: string) =>
    `${language}, geändert am ${date}`,
  unreadable: 'Nicht lesbarer Lebenslauf',
  deleteUnreadable: 'Nicht lesbaren Lebenslauf löschen',
  newerVersion:
    'Er wurde mit einer neueren Version der App gespeichert. Nach einem Update kannst du ihn wieder öffnen.',
  damaged: 'Die Datei ist beschädigt.',
  deleteQuestion: (title: string) =>
    `„${title}“ löschen? Das lässt sich nicht rückgängig machen.`,

  editResume: 'Lebenslauf',
  title: 'Titel',
  titleHint: 'Nur für dich, der Titel steht nicht im PDF.',
  pdfLanguage: 'Sprache im PDF',
  content: 'Inhalt',
  contentHint: 'In dieser Reihenfolge stehen die Abschnitte im PDF.',
  sections,
  fields,
  hints,
  examples,
  example: (text: string) => `z. B. ${text}`,
  heading: 'Überschrift im PDF',
  empty: 'Noch leer',
  entries: (count: number) => (count === 1 ? '1 Eintrag' : `${count} Einträge`),
  pleaseCheck: 'Bitte prüfen',
  notInPdf: 'Steht nicht im PDF',
  addToPdf: (section: string) => `${section} ins PDF aufnehmen`,
  blankResume:
    'Dieser Lebenslauf ist noch leer. Für ein PDF brauchst du mindestens eine Angabe.',
  entryList: 'Einträge',
  addEntry: 'Eintrag hinzufügen',
  editEntry: 'Eintrag bearbeiten',
  blankEntry: 'Leerer Eintrag',
  blankEntryHint: 'Er steht nicht im PDF.',
  addPoint: 'Punkt hinzufügen',
  point: (number: number) => `Punkt ${number}`,
  /** The name may be cut off at the end */
  removed: (name: string) => `Gelöscht: ${name}`,
  length: (length: string, limit: string) => `${length} von ${limit} Zeichen`,
  tooLong: (length: string, limit: string) =>
    `${length} von ${limit} Zeichen. Bitte kürze den Text.`,
  tooLongInTotal: (length: string, limit: string) =>
    `Der Lebenslauf ist zu lang: ${length} von ${limit} Zeichen.`,
  unsupported: (template: string, characters: string) =>
    `Die Vorlage „${template}“ kann diese Zeichen nicht drucken: ${characters}`,

  importResume: 'Importieren',
  importing: 'Datei wird gelesen …',
  imported: (title: string) => `Importiert: ${title}`,
  notImported: 'Es wurde nichts importiert.',
  importErrors,
  /** followed by a list of fields */
  unusedFields:
    'Diese Angaben zeigt die App nicht im PDF. Sie bleiben gespeichert und sind beim Export wieder dabei:',
  more: (count: number) => `und ${count} weitere`,
  entry: (number: number) => `Eintrag ${number}`,
  /** fields of JSON Resume that the editor does not have */
  otherFields: {
    volunteer: 'Ehrenamt',
    certificates: 'Zertifikate',
    publications: 'Veröffentlichungen',
    languages: 'Sprachen',
    interests: 'Interessen',
    references: 'Referenzen',
    label: 'Berufsbezeichnung',
    image: 'Foto',
    summary: 'Zusammenfassung',
    profiles: 'Profile in Netzwerken',
    location: 'Ort',
    postalCode: 'Postleitzahl',
    countryCode: 'Land',
    description: 'Beschreibung',
    url: 'Link',
    courses: 'Kurse',
    level: 'Niveau',
    roles: 'Rollen',
    entity: 'Organisation',
    type: 'Art'
  },

  backup: 'Sichern und weitergeben',
  backupHint:
    'Deine Lebensläufe liegen nur auf diesem Gerät. Als JSON-Datei kannst du sie sichern, auf ein anderes Gerät mitnehmen und in der CVset-Web-App öffnen.',
  backupTooLong:
    'Einige Texte sind zu lang. Kürze sie vorher, sonst kann die App die Datei nicht wieder importieren.',
  saveJson: 'JSON speichern',
  shareJson: 'JSON teilen',
  fileSaved: (name: string) => `Gespeichert: ${name}`,
  fileNotSaved: 'Die Datei konnte nicht gespeichert werden.',
  fileNotShared: 'Die Datei konnte nicht geteilt werden.',
  exchangeErrors,

  about: 'Über die App',
  version: (version: string) => `Version ${version}`,
  aboutText:
    'CVset macht aus deinen Angaben einen Lebenslauf als PDF, mit LaTeX und direkt auf deinem Gerät.',
  freeSoftware:
    'Die App ist freie Software unter der GNU General Public License, Version 3 oder neuer. Du darfst sie nutzen, verändern und weitergeben. Es gibt keine Garantie.',
  sourceCode: 'Quellcode',
  licenses: 'Lizenzen',
  licensesText:
    'Die App enthält Teile, die andere geschrieben haben. Danke dafür! Tippe auf einen Namen, um die Lizenz zu lesen. Die Texte sind so, wie die Autoren sie veröffentlicht haben, meist auf Englisch.',
  licensesFailed: 'Die Lizenzen konnten nicht geladen werden.',
  licenseGroups,
  privacy: 'Datenschutz',
  privacyText,

  template: 'Vorlage',
  templates: 'Vorlagen',
  /** what screen readers say about the picture */
  templateImage: (name: string) => `Beispiel für die Vorlage ${name}`,
  chosen: 'Ausgewählt',
  changeTemplate: 'Vorlage wechseln',
  createPdf: 'PDF erstellen',
  pdfBlocked:
    'Der Lebenslauf ist zu lang für ein PDF. Bitte kürze die markierten Texte.',
  pdf: 'PDF',
  pdfTemplate: (template: string) => `Vorlage „${template}“`,
  noPdf: 'Das PDF ist noch nicht erstellt.',
  creatingPdf: 'PDF wird erstellt …',
  pdfReady: (pages: number) =>
    pages === 1 ? 'PDF fertig, 1 Seite' : `PDF fertig, ${pages} Seiten`,
  page: (page: number, pages: number) => `Seite ${page} von ${pages}`,
  pageFailed: (page: number) =>
    `Seite ${page} kann hier nicht angezeigt werden. Das PDF selbst ist in Ordnung.`,
  savePdf: 'PDF speichern',
  sharePdf: 'PDF teilen',
  enlarge: 'Vergrößern',
  shrink: 'Ganze Seite',
  missingInPdf: (template: string) =>
    `Diese Zeichen kann die Vorlage „${template}“ nicht drucken. Sie fehlen dann im PDF:`,
  createAnyway: 'Trotzdem erstellen',
  /** the button leads to the field */
  changeField: (field: string) => `${field} ändern`,
  change: 'Ändern',
  pdfFailed: 'Das PDF konnte nicht erstellt werden.',
  compilerErrors,
  details: 'Technische Details',
  detailsHint:
    'Darin können Teile deines Lebenslaufs stehen. Die App schickt sie niemandem. Zum Kopieren gedrückt halten.'
}

export type Texts = typeof de
