import families from './characters.json'

type Family = keyof typeof families

const LATIN_MODERN: Family[] = ['LatinModern']

/** The font families that a template prints user input with */
const FONTS: Record<number, Family[]> = {
  1: LATIN_MODERN,
  2: ['SourceSansPro'],
  3: ['LibreFranklin'],
  4: ['Raleway'],
  5: ['SourceSansPro'],
  6: ['CrimsonText', 'Montserrat'],
  7: LATIN_MODERN,
  8: LATIN_MODERN,
  9: ['CrimsonText'],
  10: ['SourceSerif4'],
  11: ['LibreBaskerville', 'TeXGyreHeros'],
  12: ['LibreFranklin']
}

/** Fields that are printed with another font than the rest */
const FIELD_FONTS: Record<number, [field: RegExp, fonts: Family[]][]> = {
  2: [
    [/^basics\.name$/, ['Roboto']],
    [/^basics\./, LATIN_MODERN],
    // Has no Greek and Cyrillic, unlike the upright styles
    [
      /\.(location|startDate|endDate|awarder)$|^projects\.\d+\.keywords\./,
      ['SourceSansProItalic']
    ]
  ]
}

/** Fields that the template prints in capitals */
const UPPERCASE: Record<number, RegExp> = {
  4: /^headings\.|^(education\.\d+\.institution|(work|projects)\.\d+\.name|awards\.\d+\.title)$/,
  6: /^headings\.|^basics\.name$/,
  11: /^headings\./,
  12: /^headings\./
}

const cache: Partial<Record<Family, Set<number>>> = {}

function charactersOf(family: Family): Set<number> {
  const known = cache[family]
  if (known) {
    return known
  }
  const characters = new Set<number>()
  for (const range of families[family].split(' ')) {
    const [start = 0, end = start] = range
      .split('-')
      .map((code) => parseInt(code, 16))
    for (let code = start; code <= end; code++) {
      characters.add(code)
    }
  }
  cache[family] = characters
  return characters
}

/**
 * Whether a template can print a character in a field such as basics.name.
 * Several code points, like those of a flag, are never one character here.
 */
export function supports(template: number, character: string, field: string) {
  const special = FIELD_FONTS[template]?.find(([fields]) => fields.test(field))
  const fonts = special?.[1] ?? FONTS[template] ?? []
  const code = character.codePointAt(0) ?? 0
  if (String.fromCodePoint(code) !== character) {
    return false
  }
  // Printed as SS when the font has no ẞ, see languageSetup
  if (character === 'ẞ') {
    return true
  }
  // The capital of µ is a Greek letter, for example
  const printed = UPPERCASE[template]?.test(field)
    ? Array.from(character + character.toUpperCase())
    : [character]
  return fonts.every((family) =>
    printed.every((item) => charactersOf(family).has(item.codePointAt(0) ?? 0))
  )
}
