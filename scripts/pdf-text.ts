/**
 * Compares the text of a PDF with the resume it was made from. Line breaks
 * and spaces are ignored because they depend on the layout.
 */

/** The same replacements TeX makes with \defaultfontfeatures{Ligatures=TeX} */
function asTypeset(text: string): string {
  return text
    .replaceAll('---', '—')
    .replaceAll('--', '–')
    .replaceAll("'", '’')
    .replaceAll('"', '”')
}

function squeeze(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[\u2010\u2011]/g, '-')
    .replace(/\s+/g, '')
}

/** Every text the user entered, without settings such as the section order */
export function userTexts(resume: object): string[] {
  const settings = new Set(['sections', 'selectedTemplate'])
  const collect = (value: unknown): string[] => {
    if (typeof value === 'string') {
      return value.trim() ? [value] : []
    }
    return value && typeof value === 'object'
      ? Object.values(value).flatMap(collect)
      : []
  }
  return Object.entries(resume)
    .filter(([key]) => !settings.has(key))
    .flatMap(([, value]) => collect(value))
}

export function missingTexts(resume: object, pdfText: string): string[] {
  const actual = squeeze(pdfText)
  return userTexts(resume).filter(
    (text) => !actual.includes(squeeze(asTypeset(text)))
  )
}
