import { expect, test } from 'vitest'
import { missingTexts, userTexts } from './pdf-text'

const resume = {
  basics: { name: 'Jörg Weiß-Groß', phone: '' },
  work: [{ highlights: ['Kosten "halbiert"', 'zwei Zeilen'] }],
  sections: ['work'],
  selectedTemplate: 10
}

test('collects only what the user typed', () => {
  expect(userTexts(resume)).toEqual([
    'Jörg Weiß-Groß',
    'Kosten "halbiert"',
    'zwei Zeilen'
  ])
})

test('ignores line breaks and the kind of hyphen', () => {
  const text = 'Jörg Weiß\u2011Groß\nKosten ”halbiert” zwei\nZeilen'
  expect(missingTexts(resume, text)).toEqual([])
})

test('reports lost umlauts and a wrong ß', () => {
  const text = 'Jrg WeiSS-Gross Kosten ”halbiert” zwei Zeilen'
  expect(missingTexts(resume, text)).toEqual(['Jörg Weiß-Groß'])
})
