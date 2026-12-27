/**
 * Compares the text of a PDF with the resume it was made from. Line breaks
 * and spaces are ignored because they depend on the layout.
 */
import { linkTarget } from '../src/core/link-target'
import type { Labels } from '../src/core/templates/language'

export interface FieldText {
  /** path without array indexes, e.g. work.position */
  field: string
  text: string
}

/**
 * Where the design of a template changes letters on purpose. Everything that
 * is not listed here has to be in the PDF exactly as typed.
 */
interface Exceptions {
  /** Fields in capitals. ß becomes SS, as the German rules say. */
  uppercase?: string[]
  /** Fields in small caps, which PDF readers copy as capitals with ẞ for ß */
  smallCaps?: string[]
  /** The fonts have no ẞ, so SS is printed instead (see languageSetup) */
  noCapitalSharpS?: boolean
}

const EXCEPTIONS: Record<number, Exceptions> = {
  1: { noCapitalSharpS: true },
  2: {
    smallCaps: [
      'education.studyType',
      'education.area',
      'work.position',
      'projects.description'
    ]
  },
  4: {
    uppercase: [
      'headings',
      'education.institution',
      'work.name',
      'projects.name',
      'awards.title'
    ],
    noCapitalSharpS: true
  },
  6: { uppercase: ['basics.name', 'headings'], noCapitalSharpS: true },
  7: { noCapitalSharpS: true },
  8: { noCapitalSharpS: true },
  9: { noCapitalSharpS: true },
  11: { uppercase: ['headings'] },
  12: { uppercase: ['headings'] }
}

/** Addresses and numbers are printed as typed, see escapeVerbatim */
const VERBATIM = [
  'basics.email',
  'basics.phone',
  'basics.website',
  'projects.url'
]

/** The same replacements TeX makes with Ligatures=TeX */
function asTypeset(text: string): string {
  return text
    .replaceAll('---', '—')
    .replaceAll('--', '–')
    .replaceAll("'", '’')
    .replaceAll('"', '”')
}

/** Stands for a hyphen at the end of a line */
const LINE_END_HYPHEN = '\uE000'

function squeeze(text: string): string {
  return text
    .normalize('NFC')
    .replace(/-\n/g, LINE_END_HYPHEN)
    .replace(/\s+/g, '')
}

/** A hyphen at the end of a line was either typed or added by TeX */
function includes(actual: string, expected: string): boolean {
  const pattern = Array.from(expected, (letter) =>
    letter === '-'
      ? `[-${LINE_END_HYPHEN}]`
      : letter.replace(/[\\^$.*+?()[\]{}|/]/, '\\$&')
  )
  return new RegExp(pattern.join(`${LINE_END_HYPHEN}?`), 'u').test(actual)
}

function ignoreCase(text: string): string {
  return text.replaceAll('ẞ', 'ß').toLowerCase()
}

function collect(value: unknown, field: string): FieldText[] {
  if (typeof value === 'string') {
    return value.trim() ? [{ field, text: value }] : []
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => collect(item, field))
  }
  return value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, item]) =>
        collect(item, [field, key].filter(Boolean).join('.'))
      )
    : []
}

/** Every text the user entered, without settings such as the section order */
export function userTexts(resume: object): FieldText[] {
  const settings = new Set(['sections', 'selectedTemplate'])
  return Object.entries(resume)
    .filter(([key]) => !settings.has(key))
    .flatMap(([key, value]) =>
      key === 'headings'
        ? collect(Object.values(value as object), key)
        : collect(value, key)
    )
}

interface Entry {
  score?: string
  startDate?: string
  endDate?: string
}
type Labelled = Partial<
  Record<'education' | 'work', Entry[]> &
    Record<'skills' | 'projects' | 'awards', object[]>
> & { headings?: Partial<Labels['headings']> }

/** The words the app has to add in the language of the resume */
export function labelTexts(
  { headings = {}, ...resume }: Labelled,
  labels: Labels
): FieldText[] {
  const sections = Object.keys(labels.headings) as (keyof Labels['headings'])[]
  const { education = [], work = [] } = resume
  const words = [
    education.some(({ score }) => score) && labels.grade,
    [...education, ...work].some((e) => e.startDate && !e.endDate) &&
      labels.present
  ]
  return [
    ...sections
      .filter((section) => resume[section]?.length && !headings[section])
      .map((section) => ({
        field: 'headings',
        text: labels.headings[section]
      })),
    ...words.flatMap((text) => (text ? [{ field: 'labels', text }] : []))
  ]
}

export function missingTexts(
  texts: FieldText[],
  pdfText: string,
  template: number
): FieldText[] {
  const { uppercase, smallCaps, noCapitalSharpS } = EXCEPTIONS[template] ?? {}
  const actual = squeeze(pdfText)
  return texts.filter(({ field, text }) => {
    let expected = squeeze(VERBATIM.includes(field) ? text : asTypeset(text))
    if (smallCaps?.includes(field)) {
      return !includes(ignoreCase(actual), ignoreCase(expected))
    }
    if (noCapitalSharpS) {
      expected = expected.replaceAll('ẞ', 'SS')
    }
    if (uppercase?.includes(field)) {
      expected = expected.toUpperCase()
    }
    return !includes(actual, expected)
  })
}

interface Linked {
  basics?: { email?: string; website?: string }
  projects?: { url?: string }[]
}

/** Checks the output of pdfinfo -url */
export function linkProblems(
  { basics = {}, projects = [] }: Linked,
  pdfinfo: string
): string[] {
  const typed = [basics.email, basics.website, ...projects.map((p) => p.url)]
  const expected = typed.flatMap((text) => linkTarget(text ?? '') ?? [])
  // Columns: page, type, URL
  const actual = pdfinfo
    .split('\n')
    .flatMap((line) => /^\s*\d+\s+\S+\s+(.*\S)\s*$/.exec(line)?.[1] ?? [])
  return [
    ...expected
      .filter((url) => !actual.includes(url))
      .map((url) => `link is missing: ${url}`),
    ...actual
      .filter((url) => !expected.includes(url))
      .map((url) => `unexpected link: ${url}`)
  ]
}

/** Checks the output of pdftotext -bbox. Printers need a little margin. */
export function wordsOffPage(bbox: string, margin = 10): string[] {
  const numbers = (line: string) =>
    Object.fromEntries(
      [...line.matchAll(/(\w+)="([\d.-]+)"/g)].map(([, key, value]) => [
        key,
        Number(value)
      ])
    ) as Record<string, number>
  return bbox.split('<page ').flatMap((page) => {
    const { width = 0, height = 0 } = numbers(page.split('>')[0] ?? '')
    return [...page.matchAll(/<word ([^>]*)>([^<]*)</g)]
      .filter(([, position = '']) => {
        const { xMin = 0, yMin = 0, xMax = 0, yMax = 0 } = numbers(position)
        return (
          xMin < margin ||
          yMin < margin ||
          xMax > width - margin ||
          yMax > height - margin
        )
      })
      .map(([, , word = '']) => word)
  })
}
