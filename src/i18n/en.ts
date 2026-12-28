import type { Texts } from './de'

const ONGOING = 'Leave this empty if it is not over yet.'
const ONE_PER_LINE = 'One item per line.'

export const en: Texts = {
  locale: 'en-GB',
  loading: 'Loading your resumes …',
  loadFailed: 'Your resumes could not be loaded.',
  tryAgain: 'Try again',
  saveFailed: 'Your changes could not be saved.',
  deleteFailed: 'The resume could not be deleted.',
  storageErrors: {
    out_of_space: 'There is no space left on the device.',
    failed: ''
  },
  saved: 'Saved',
  notSaved: 'Not saved yet',
  back: 'Back',
  cancel: 'Cancel',
  delete: 'Delete',
  deleteItem: (name) => `Delete ${name}`,
  duplicate: 'Duplicate',
  duplicateItem: (name) => `Duplicate ${name}`,
  undo: 'Undo',
  moveUp: (name) => `Move ${name} up`,
  moveDown: (name) => `Move ${name} down`,
  sort: 'Sort',
  sortDone: 'Done',
  sortList: (name) => `Sort ${name}`,
  sortListDone: (name) => `Sort ${name}: Done`,

  languages: { de: 'German', en: 'English' },
  resumes: 'Resumes',
  newResume: 'New resume',
  noResumes: 'You have no resumes yet.',
  resume: 'Resume',
  copy: 'Copy',
  untitled: 'Untitled',
  changed: (language, date) => `${language}, changed on ${date}`,
  unreadable: 'Unreadable resume',
  deleteUnreadable: 'Delete unreadable resume',
  newerVersion:
    'It was saved by a newer version of the app. After an update you can open it again.',
  damaged: 'The file is damaged.',
  deleteQuestion: (title) => `Delete “${title}”? This cannot be undone.`,

  editResume: 'Edit resume',
  title: 'Title',
  titleHint: 'Only for you, the title is not part of the PDF.',
  pdfLanguage: 'Language of the PDF',
  content: 'Content',
  contentHint: 'The PDF shows the sections in this order.',
  sections: {
    profile: 'Personal details',
    education: 'Education',
    work: 'Work experience',
    skills: 'Skills',
    projects: 'Projects',
    awards: 'Awards'
  },
  fields: {
    'profile.name': 'Name',
    'profile.email': 'Email',
    'profile.phone': 'Phone',
    'profile.location.address': 'Address or city',
    'profile.website': 'Website',
    'education.institution': 'School or university',
    'education.location': 'Location',
    'education.studyType': 'Degree',
    'education.area': 'Subject',
    'education.startDate': 'Start',
    'education.endDate': 'End',
    'education.score': 'Grade',
    'work.name': 'Employer',
    'work.position': 'Position',
    'work.location': 'Location',
    'work.startDate': 'Start',
    'work.endDate': 'End',
    'work.highlights': 'Tasks and achievements',
    'skills.name': 'Area',
    'skills.keywords': 'Skills',
    'projects.name': 'Project',
    'projects.startDate': 'Start',
    'projects.endDate': 'End',
    'projects.url': 'Link',
    'projects.description': 'Description',
    'projects.highlights': 'Tasks and achievements',
    'projects.keywords': 'Tools',
    'awards.title': 'Award',
    'awards.date': 'Date',
    'awards.awarder': 'Awarded by',
    'awards.summary': 'Description'
  },
  hints: {
    'education.endDate': ONGOING,
    'work.endDate': ONGOING,
    'projects.endDate': ONGOING,
    'skills.keywords': ONE_PER_LINE,
    'projects.keywords': ONE_PER_LINE
  },
  examples: {
    'profile.name': 'Jane Example',
    'profile.email': 'jane@example.org',
    'profile.location.address': '1 Example Street, Exampleton',
    'profile.website': 'example.org/jane',
    'education.institution': 'Exampleton University',
    'education.studyType': 'BSc',
    'education.area': 'Computer Science',
    'education.startDate': 'Oct 2015',
    'education.endDate': 'Sep 2019',
    'education.score': '3.8',
    'work.name': 'Example Ltd',
    'work.position': 'Developer',
    'work.startDate': 'Oct 2019',
    'work.endDate': 'Dec 2024',
    'skills.name': 'Languages',
    'skills.keywords': 'English\nGerman',
    'projects.startDate': 'Jan 2023',
    'projects.endDate': 'Jun 2023',
    'projects.url': 'example.org/project',
    'awards.date': 'May 2022'
  },
  example: (text) => `e.g. ${text}`,
  heading: 'Heading in the PDF',
  empty: 'Still empty',
  entries: (count) => (count === 1 ? '1 entry' : `${count} entries`),
  pleaseCheck: 'Please check',
  notInPdf: 'Not part of the PDF',
  addToPdf: (section) => `Add ${section} to the PDF`,
  blankResume:
    'This resume is still empty. A PDF needs at least one piece of information.',
  entryList: 'Entries',
  addEntry: 'Add entry',
  editEntry: 'Edit entry',
  blankEntry: 'Empty entry',
  blankEntryHint: 'It is not part of the PDF.',
  addPoint: 'Add point',
  point: (number) => `Point ${number}`,
  removed: (name) => `Deleted: ${name}`,
  length: (length, limit) => `${length} of ${limit} characters`,
  tooLong: (length, limit) =>
    `${length} of ${limit} characters. Please shorten the text.`,
  tooLongInTotal: (length, limit) =>
    `The resume is too long: ${length} of ${limit} characters.`,
  unsupported: (template, characters) =>
    `The template “${template}” cannot print these characters: ${characters}`,

  importResume: 'Import',
  importing: 'Reading the file …',
  imported: (title) => `Imported: ${title}`,
  notImported: 'Nothing was imported.',
  importErrors: {
    too_large: 'The file is too large for a resume.',
    not_text: 'The file is not a JSON file.',
    not_json: 'The file is not a JSON file, or it is damaged.',
    not_a_resume: 'The file does not contain a resume.',
    wrong_type: 'The app cannot read the form of these details:',
    too_long: 'These texts are too long:',
    no_app: 'The device has no app to choose files with.',
    out_of_space: 'There is no space left on the device.',
    failed: 'The file could not be read.'
  },
  unusedFields:
    'The app does not show these details in the PDF. They stay stored and are part of an export:',
  more: (count) => `and ${count} more`,
  entry: (number) => `Entry ${number}`,
  otherFields: {
    volunteer: 'Volunteering',
    certificates: 'Certificates',
    publications: 'Publications',
    languages: 'Languages',
    interests: 'Interests',
    references: 'References',
    label: 'Job title',
    image: 'Photo',
    summary: 'Summary',
    profiles: 'Online profiles',
    location: 'Location',
    postalCode: 'Postal code',
    countryCode: 'Country',
    description: 'Description',
    url: 'Link',
    courses: 'Courses',
    level: 'Level',
    roles: 'Roles',
    entity: 'Organization',
    type: 'Type'
  },

  backup: 'Back up and pass on',
  backupHint:
    'Your resumes are only on this device. As a JSON file you can back them up, move them to another device and open them in the CVset web app.',
  backupTooLong:
    'Some texts are too long. Shorten them first, otherwise the app cannot import the file again.',
  saveJson: 'Save JSON',
  shareJson: 'Share JSON',
  fileSaved: (name) => `Saved: ${name}`,
  fileNotSaved: 'The file could not be saved.',
  fileNotShared: 'The file could not be shared.',
  exchangeErrors: {
    too_large: '',
    not_text: '',
    no_app: 'The device has no app for it.',
    out_of_space: 'There is no space left at the chosen place.',
    failed: 'Try again or choose another place.'
  },

  about: 'About the app',
  version: (version) => `Version ${version}`,
  aboutText:
    'CVset turns your details into a resume as a PDF, with LaTeX and right on your device.',
  freeSoftware:
    'The app is free software under the GNU General Public License, version 3 or later. You may use, change and pass it on. There is no warranty.',
  sourceCode: 'Source code',
  licenses: 'Licenses',
  licensesText:
    'The app contains parts that others have written. Thank you! Tap a name to read its license.',
  licensesFailed: 'The licenses could not be loaded.',
  licenseGroups: {
    app: 'This app',
    templates: 'Templates',
    fonts: 'Fonts of the templates',
    compiler: 'LaTeX program',
    rust: 'Rust packages',
    tex: 'LaTeX packages',
    android: 'Android libraries',
    web: 'User interface'
  },
  privacy: 'Privacy',
  privacyText: [
    {
      heading: 'In short',
      paragraphs: [
        'Everything you enter stays on your device. The app has no access to the internet, no user account, no ads and no statistics. We do not receive any data from you.'
      ]
    },
    {
      heading: 'What the app stores',
      paragraphs: [
        'Your resumes are in the private storage of the app. Other apps cannot read them there.',
        'It also keeps the last PDF with its working files, the last file you saved or shared, and which screen was open last.',
        'The cloud backup of Android and the transfer to a new device are switched off for this app.'
      ]
    },
    {
      heading: 'When data leaves the app',
      paragraphs: [
        'Only when you save or share a file yourself. You choose the place or the app. What happens to the file there, for example in a cloud storage or an email, is up to that provider.',
        'Links in the app and in the PDF open in your browser. The rules of the browser and the website apply there.'
      ]
    },
    {
      heading: 'Permissions',
      paragraphs: [
        'The app needs none. When you import or save, it only gets access to the one file you choose.'
      ]
    },
    {
      heading: 'Deleting data',
      paragraphs: [
        'You delete a resume in the list. The last PDF and the last file you saved or shared stay in the app until there are new ones or you clear the cache of the app in the Android settings. When you uninstall the app, Android deletes all its data. Files you have saved or shared remain.'
      ]
    }
  ],

  template: 'Template',
  templates: 'Templates',
  templateImage: (name) => `Example of the template ${name}`,
  chosen: 'Selected',
  changeTemplate: 'Change template',
  createPdf: 'Create PDF',
  pdfBlocked:
    'The resume is too long for a PDF. Please shorten the marked texts.',
  pdf: 'PDF',
  pdfTemplate: (template) => `Template “${template}”`,
  noPdf: 'The PDF has not been created yet.',
  creatingPdf: 'Creating the PDF …',
  pdfReady: (pages) =>
    pages === 1 ? 'PDF is ready, 1 page' : `PDF is ready, ${pages} pages`,
  page: (page, pages) => `Page ${page} of ${pages}`,
  pageFailed: (page) =>
    `Page ${page} cannot be shown here. The PDF itself is fine.`,
  savePdf: 'Save PDF',
  sharePdf: 'Share PDF',
  enlarge: 'Enlarge',
  shrink: 'Whole page',
  missingInPdf: (template) =>
    `The template “${template}” cannot print these characters. They will be missing in the PDF:`,
  createAnyway: 'Create anyway',
  changeField: (field) => `Change ${field}`,
  change: 'Change',
  pdfFailed: 'The PDF could not be created.',
  compilerErrors: {
    not_ready: 'The app could not set up its LaTeX files.',
    cancelled: 'It was cancelled.',
    timeout: 'It took too long and was stopped.',
    out_of_space:
      'The device has too little free space. The app needs about 100 MB.',
    out_of_memory:
      'The device has too little free memory. Closing other apps may help.',
    latex_error:
      'This template has a problem with the content. Another template may work.',
    crashed: 'The app had an unexpected problem while creating it.'
  },
  details: 'Technical details',
  detailsHint:
    'They may contain parts of your resume. The app sends them to nobody. Hold to copy.'
}
