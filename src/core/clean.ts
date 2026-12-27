import { mapFields, RESUME_FIELDS, type FieldKind } from './fields'
import { linkTarget } from './link-target'
import type { FormValues } from './types'

export type UserInput = Omit<FormValues, 'sections' | 'selectedTemplate'>

export interface UnsupportedCharacters {
  /** path of the field such as work.0.highlights.1 */
  field: string
  /** every character once, flags as a pair */
  characters: string[]
}

/** Spaces of a special width, which most fonts lack */
const NO_BREAK_SPACES = /[\u2007\u202F]/g
const OTHER_SPACES = /[\t\v\f\u1680\u2000-\u2006\u2008-\u200A\u205F\u3000]/g

/** \u2010 and \u2011 look like "-" but are missing in most fonts */
const HYPHENS = /[\u2010\u2011]/g

/**
 * Characters without a shape of their own: control characters, marks for the
 * writing direction, joiners, soft hyphens, halves of broken characters, and
 * the parts that only change the look of an emoji.
 */
const INVISIBLE =
  // The characters do not combine, they are listed one by one
  // eslint-disable-next-line no-control-regex, no-misleading-character-class
  /[\0-\x09\x0B-\x1F\x7F-\x9F\xAD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u20E3\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFB\uFFFE\uFFFF\u{D800}-\u{DFFF}\u{1F3FB}-\u{1F3FF}\u{E0000}-\u{E0FFF}]/gu

function cleanLine(text: string) {
  return text.replace(/[^\S\u00A0]+/g, ' ').trim()
}

/** Blank lines become a single line break, all others a space */
function cleanText(text: string, kind: FieldKind) {
  const plain = text
    .normalize('NFC')
    .replace(/\r\n?|[\x85\u2028\u2029]/g, '\n')
    .replace(NO_BREAK_SPACES, '\u00A0')
    .replace(OTHER_SPACES, ' ')
    .replace(HYPHENS, '-')
    .replace(INVISIBLE, '')
  if (kind !== 'text') {
    return cleanLine(plain)
  }
  return plain
    .split('\n')
    .map(cleanLine)
    .join('\n')
    .split(/\n{2,}/)
    .map(cleanLine)
    .filter(Boolean)
    .join('\n')
}

/**
 * Prepares user input for a template: one form for every character, no
 * control characters, and nothing the fonts of the template cannot print.
 * The characters it had to leave out are returned, so that the app can tell
 * the user.
 */
export function cleanResume(
  values: UserInput,
  isSupported: (character: string, field: string) => boolean
): { resume: UserInput; unsupported: UnsupportedCharacters[] } {
  const unsupported: UnsupportedCharacters[] = []

  const resume = mapFields(values, RESUME_FIELDS, (text, kind, field) => {
    const characters = new Set<string>()
    const cleaned = cleanText(text, kind)
    const isLink = kind === 'link' && linkTarget(cleaned) !== undefined
    const printable = cleaned.replace(
      // Two of the first group are a flag
      /[\u{1F1E6}-\u{1F1FF}]{2}|[^\n]/gu,
      (character) => {
        if (isSupported(character, field)) {
          return character
        }
        if (isLink) {
          // Another way to write the same address
          return encodeURIComponent(character)
        }
        characters.add(character)
        return ''
      }
    )
    if (!characters.size) {
      return printable
    }
    unsupported.push({ field, characters: [...characters] })
    // What is left may have spaces side by side
    return printable.split('\n').map(cleanLine).filter(Boolean).join('\n')
  }) as UserInput

  return { resume, unsupported }
}
