import { expect, test } from 'vitest'
import { LABELS } from '../src/core/templates/language'
import {
  labelTexts,
  linkProblems,
  missingTexts,
  userTexts,
  wordsOffPage
} from './pdf-text'

const resume = {
  basics: { name: 'Jörg Weiß-Groß', phone: '' },
  work: [{ highlights: ['Kosten "halbiert"', 'zwei Zeilen'] }],
  sections: ['work'],
  selectedTemplate: 10
}
const texts = userTexts(resume)
const missing = (pdfText: string, template = 10) =>
  missingTexts(texts, pdfText, template).map(({ text }) => text)

test('collects only what the user typed', () => {
  expect(texts).toEqual([
    { field: 'basics.name', text: 'Jörg Weiß-Groß' },
    { field: 'work.highlights', text: 'Kosten "halbiert"' },
    { field: 'work.highlights', text: 'zwei Zeilen' }
  ])
})

test('ignores line breaks', () => {
  const text = 'Jörg Weiß-Groß\nKosten ”halbiert” zwei\nZeilen'
  expect(missing(text)).toEqual([])
})

test('accepts words that are hyphenated at the end of a line', () => {
  const text = 'Jörg Weiß-\nGroß Kos-\nten ”halbiert” zwei Zei-\nlen'
  expect(missing(text)).toEqual([])
  expect(missing(text.replace('Kos-\nten', 'Kos-ten'))).toEqual([
    'Kosten "halbiert"'
  ])
  expect(missing(text.replace('Weiß-', 'Weiß'))).toEqual(['Jörg Weiß-Groß'])
})

test('reports hyphens that are not a plain minus', () => {
  for (const hyphen of ['\u2010', '\u2011', '\u00ad']) {
    const text = `Jörg Weiß${hyphen}Groß Kosten ”halbiert” zwei Zeilen`
    expect(missing(text)).toEqual(['Jörg Weiß-Groß'])
  }
})

test('finds characters that mean something in a regular expression', () => {
  const text = 'C# a_b {x} [y] (z) ~ ^ \\ $5 | 1 + 1? * . /'
  expect(missingTexts(userTexts({ text }), text, 10)).toEqual([])
})

test('reports ligatures that are not separate letters', () => {
  const effizienz = userTexts({ summary: 'Effizienz' })
  expect(missingTexts(effizienz, 'Eﬀizienz', 8)).toEqual(effizienz)
})

test('reports lost umlauts and a wrong ß', () => {
  const text = 'Jrg WeiSS-Gross Kosten ”halbiert” zwei Zeilen'
  expect(missing(text)).toEqual(['Jörg Weiß-Groß'])
})

test('allows uppercase only where the design has it', () => {
  const text = 'JÖRG WEISS-GROSS Kosten ”halbiert” zwei Zeilen'
  expect(missing(text, 6)).toEqual([])
  expect(missing(text, 10)).toEqual(['Jörg Weiß-Groß'])
  expect(missing(text.replace('GROSS', 'GROß'), 6)).toEqual(['Jörg Weiß-Groß'])
  expect(missing(text.replace('Kosten', 'KOSTEN'), 6)).toEqual([
    'Kosten "halbiert"'
  ])
})

test('allows small caps only where the design has them', () => {
  const job = userTexts({ work: [{ position: 'Größenprüfer' }] })
  expect(missingTexts(job, 'GRÖẞENPRÜFER', 2)).toEqual([])
  expect(missingTexts(job, 'GRÖSSENPRÜFER', 2)).toEqual(job)
  expect(missingTexts(job, 'GRÖẞENPRÜFER', 10)).toEqual(job)
})

test('allows SS for ẞ only with fonts that have no ẞ', () => {
  const project = userTexts({ projects: [{ name: 'ẞ und ß' }] })
  expect(missingTexts(project, 'SS und ß', 7)).toEqual([])
  expect(missingTexts(project, 'SS und ß', 10)).toEqual(project)
})

test('expects the labels of the language where a template prints them', () => {
  const labelled = {
    education: [{ score: '1,3', startDate: '2015', endDate: '2019' }],
    work: [{ startDate: '2020' }],
    skills: [],
    headings: { education: 'Schule', work: '' }
  }
  expect(labelTexts(labelled, LABELS.de)).toEqual([
    { field: 'headings', text: 'Berufserfahrung' },
    { field: 'labels', text: 'Note' },
    { field: 'labels', text: 'heute' }
  ])
  expect(
    labelTexts({ work: [{ startDate: '1', endDate: '2' }] }, LABELS.en)
  ).toEqual([{ field: 'headings', text: 'Experience' }])
})

test('compares the links with the addresses in the resume', () => {
  const linked = {
    basics: { email: 'a@example.org', website: 'https://example.org/?a=1&b=2' },
    projects: [{ url: 'https://example.org/x_y' }]
  }
  const output = (...urls: string[]) =>
    ['Page  Type  URL', ...urls.map((u) => `   1  Annotation    ${u}`)].join(
      '\n'
    )
  const good = [
    'https://example.org/x_y',
    linked.basics.website,
    'mailto:a@example.org'
  ]
  expect(linkProblems(linked, output(...good))).toEqual([])
  expect(linkProblems(linked, output(...good.slice(1)))).toEqual([
    'link is missing: https://example.org/x_y'
  ])
  expect(
    linkProblems(linked, output(...good, 'http://https://example.org/x_y'))
  ).toEqual(['unexpected link: http://https://example.org/x_y'])
})

test('expects a link only for addresses, with the scheme added', () => {
  const linked = {
    projects: [{ url: 'example.org/~a' }, { url: 'on request' }]
  }
  expect(linkProblems(linked, '')).toEqual([
    'link is missing: https://example.org/~a'
  ])
})

test('expects dashes and quotes in texts but not in addresses', () => {
  const typed = [
    { field: 'work.highlights', text: `1--2 'a'` },
    { field: 'projects.url', text: `x--y'z` }
  ]
  expect(missingTexts(typed, `1–2 ’a’ x--y'z`, 10)).toEqual([])
  expect(missingTexts(typed, `1--2 'a' x–y’z`, 10)).toEqual(typed)
})

test('reports words that leave the page', () => {
  const page = (words: string) =>
    `<page width="595.0" height="842.0">\n${words}\n</page>`
  const word = (xMin: number, xMax: number, text: string) =>
    `    <word xMin="${xMin}" yMin="80.0" xMax="${xMax}" yMax="90.0">${text}</word>`
  expect(wordsOffPage(page(word(20, 575, 'fits')))).toEqual([])
  expect(
    wordsOffPage(page([word(-3, 20, 'left'), word(500, 600, 'right')].join()))
  ).toEqual(['left', 'right'])
})
