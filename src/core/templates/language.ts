import type { FormValues, Language } from '../types'

type Heading = Exclude<FormValues['sections'][number], 'profile'>

/** Everything a template prints that the user did not type */
export type Labels = {
  /** used when the user did not choose a heading */
  headings: Record<Heading, string>
  /** end of an entry that has only a start date */
  present: string
  grade: string
  /** in front of the subject when there is no degree */
  degreeIn: string
  /** in front of keywords without a name */
  misc: string
}

export const LABELS: Record<Language, Labels> = {
  de: {
    headings: {
      education: 'Ausbildung',
      work: 'Berufserfahrung',
      skills: 'Kenntnisse',
      projects: 'Projekte',
      awards: 'Auszeichnungen'
    },
    present: 'heute',
    grade: 'Note',
    degreeIn: 'Abschluss in',
    misc: 'Sonstiges'
  },
  en: {
    headings: {
      education: 'Education',
      work: 'Experience',
      skills: 'Skills',
      projects: 'Projects',
      awards: 'Awards'
    },
    present: 'Present',
    grade: 'GPA',
    degreeIn: 'Degree in',
    misc: 'Misc'
  }
}

/**
 * Part of the preamble that depends on the language of the resume.
 *
 * It loads the hyphenation rules. Without shorthands=off, babel would turn "a
 * into ä in German documents. The second line prints SS, the official
 * alternative, when a font has no capital ẞ.
 */
export function languageSetup(language: Language) {
  const name = { de: 'ngerman', en: 'english' }[language]
  return [
    `\\usepackage[shorthands=off,${name}]{babel}`,
    '\\catcode`ẞ=\\active \\protected\\defẞ{\\iffontchar\\font"1E9E \\char"1E9E \\else SS\\fi}'
  ].join('\n')
}

/** An entry that has only a start date goes on until today. */
export function dateRange(
  { startDate, endDate }: { startDate?: string; endDate?: string },
  labels: Labels,
  separator = ' – '
) {
  return startDate
    ? `${startDate}${separator}${endDate || labels.present}`
    : endDate || ''
}
