import assert from 'node:assert/strict'
import { test } from 'vitest'
import getTemplateData, { TEMPLATE_IDS, TEMPLATE_NAMES } from '.'
import { parseResume } from '../parse'
import { DEFAULT_SECTIONS, normalizeResume } from '../sanitize'
import type { FormValues, Language } from '../types'
import { dateRange, LABELS, type Labels } from './language'

/** LaTeX comments never get into the PDF */
const withoutComments = (texDoc: string) => texDoc.replace(/(?<!\\)%.*$/gm, '')

const special = 'R&D 100% $5 #1 a_b {x} ~ ^ \\'
const escaped =
  'R\\&D 100\\% \\$5 \\#1 a\\_b \\{x\\} \\textasciitilde{} \\textasciicircum{} \\textbackslash{}'

const resume: FormValues = {
  basics: {
    name: special,
    email: special,
    phone: special,
    website: special,
    location: { address: special }
  },
  education: [
    {
      institution: special,
      location: special,
      studyType: special,
      area: special,
      score: special,
      startDate: special,
      endDate: special
    }
  ],
  work: [
    {
      name: special,
      position: special,
      location: special,
      startDate: special,
      endDate: special,
      highlights: [special]
    }
  ],
  skills: [{ name: special, keywords: [special] }],
  projects: [
    { name: special, description: special, url: special, keywords: [special] }
  ],
  awards: [
    { title: special, summary: special, date: special, awarder: special }
  ],
  headings: { work: special },
  sections: DEFAULT_SECTIONS,
  selectedTemplate: 1
}

for (const id of TEMPLATE_IDS) {
  test(`template ${id} escapes user text`, () => {
    const { texDoc } = getTemplateData(
      { ...resume, selectedTemplate: id },
      'de'
    )
    assert.ok(texDoc.includes(escaped))
    assert.ok(!texDoc.includes(special))
    // Uppercasing in JS would turn \textbackslash into an unknown \TEXTBACKSLASH
    assert.doesNotMatch(texDoc, /\\TEXT/)
  })

  test(`template ${id} renders a plain JSON Resume`, () => {
    // Like a file from jsonresume.org: no sections or headings, legacy `company`
    const plain = {
      basics: {
        name: 'Ada Lovelace',
        url: 'ada.example.org',
        location: { city: 'London', region: 'England' }
      },
      work: [{ company: 'Analytical Engines' }],
      selectedTemplate: id
    }
    const parsed = parseResume(JSON.stringify(plain))
    assert.ok(parsed.ok)
    const { texDoc } = getTemplateData(parsed.resume, 'en')
    assert.ok(texDoc.includes('Analytical Engines'))
    assert.ok(texDoc.includes('ada.example.org'))
    assert.ok(texDoc.includes('London, England'))
    // \b skips LaTeX's own \@ifundefined
    assert.doesNotMatch(texDoc, /\bundefined\b/)
  })

  test(`template ${id} skips blank entries and empty sections`, () => {
    const school = { institution: 'Hochschule Karlsruhe' }
    const base = {
      basics: { name: 'Ada Lovelace' },
      education: [school],
      headings: { work: 'WorkHeading' },
      sections: DEFAULT_SECTIONS,
      selectedTemplate: id
    } as FormValues
    const withBlanks = {
      ...base,
      education: [school, { institution: '', location: '', endDate: '' }],
      work: [{ name: '', location: '', highlights: [] }]
    } as FormValues
    const { texDoc } = getTemplateData(withBlanks, 'de')
    assert.equal(texDoc, getTemplateData(base, 'de').texDoc)
    assert.ok(!texDoc.includes('WorkHeading'))
  })

  test(`template ${id} writes no empty lists for entries without bullets`, () => {
    const { texDoc } = getTemplateData(
      {
        basics: { name: 'Ada Lovelace' },
        work: [{ name: 'Analytical Engines', position: 'Dev', highlights: [] }],
        projects: [{ name: 'Notes', keywords: [] }],
        skills: [{ name: 'Maths', keywords: [' '] }],
        awards: [{ title: 'Prize' }],
        headings: {},
        sections: DEFAULT_SECTIONS,
        selectedTemplate: id
      },
      'de'
    )
    const body = texDoc.slice(texDoc.indexOf('\\begin{document}'))
    // An empty list is a LaTeX error ("missing \item")
    assert.doesNotMatch(body, /\\begin\{(\w+)\}[\s%]*\\end\{\1\}/)
    // moderncv prints "Notes, ." for an empty \textit{} argument
    assert.doesNotMatch(body, /\{\\textit\{\}\}/)
    assert.ok(body.includes('Analytical Engines'))
    assert.ok(body.includes('Notes'))
  })

  test(`template ${id} writes its own words in the language of the resume`, () => {
    // Without a degree, headings or an end date the templates add their words
    const values: FormValues = {
      basics: { name: 'Ada' },
      education: [{ institution: 'A', area: 'B', score: '1', startDate: '2' }],
      work: [{ name: 'C', startDate: '3' }],
      skills: [{ keywords: ['D'] }],
      projects: [{ name: 'E' }],
      awards: [{ title: 'F' }],
      headings: {},
      sections: DEFAULT_SECTIONS,
      selectedTemplate: id
    }
    const words = (language: Language) =>
      Object.values(LABELS[language]).flatMap((label) =>
        typeof label === 'string' ? label : Object.values(label)
      )
    const always = ({ headings, present, grade }: Labels) => [
      ...Object.values(headings),
      present,
      grade
    ]
    for (const [language, other, babel] of [
      ['de', 'en', 'ngerman'],
      ['en', 'de', 'english']
    ] as const) {
      const { texDoc } = getTemplateData(values, language)
      const body = withoutComments(
        texDoc.slice(texDoc.indexOf('\\begin{document}'))
        // Template 2 colors the first letters
      ).replace(/\\sectionstart\{(\w+)\}/g, '$1')
      const found = (word: string) =>
        new RegExp(`(?<![\\\\\\w])${word}(?!\\w)`).test(body)
      assert.deepEqual(
        always(LABELS[language]).filter((w) => !found(w)),
        []
      )
      assert.deepEqual(words(other).filter(found), [])
      assert.ok(texDoc.includes(`,${babel}]{babel}`))
    }
  })

  test(`template ${id} is made for A4 and Unicode`, () => {
    const { texDoc } = getTemplateData(
      { ...resume, selectedTemplate: id },
      'de'
    )
    const code = withoutComments(texDoc)
    assert.doesNotMatch(code, /letterpaper|us-letter/i)
    // T1 has no ß in capitals and no letters such as ẞ or ş
    assert.doesNotMatch(code, /\{(fontenc|inputenc)\}/)
  })
}

test('an entry without an end date goes on until today', () => {
  const dates = { startDate: '2020', endDate: '2021' }
  assert.equal(dateRange(dates, LABELS.de), '2020 – 2021')
  assert.equal(dateRange({ startDate: '2020' }, LABELS.de), '2020 – heute')
  assert.equal(dateRange({ startDate: '2020' }, LABELS.en), '2020 – Present')
  assert.equal(dateRange({ endDate: '2021' }, LABELS.de), '2021')
  assert.equal(dateRange({}, LABELS.de), '')
  assert.equal(dateRange(dates, LABELS.de, ' | '), '2020 | 2021')
})

test('JSON Resume url and city move into website and address once', () => {
  const imported = normalizeResume({
    basics: {
      url: 'ada.example.org',
      location: { city: 'London', countryCode: 'GB' }
    }
  })
  assert.deepEqual(imported.basics, {
    website: 'ada.example.org',
    location: { countryCode: 'GB', address: 'London' }
  })

  // A field the user clears in the form must stay empty
  const cleared = {
    basics: {
      website: '',
      location: { ...imported.basics.location, address: '' }
    }
  }
  assert.deepEqual(normalizeResume(cleared).basics, cleared.basics)
})

test('existing website and address win over url and city', () => {
  const basics = {
    website: 'ada.dev',
    url: 'ada.example.org',
    location: { address: 'Karlsruhe', city: 'London' }
  }
  assert.deepEqual(normalizeResume({ basics }).basics, basics)
})

test('resumes without basics or location stay as they are', () => {
  assert.equal(normalizeResume<Partial<FormValues>>({}).basics, undefined)
  const basics = { name: 'Ada', location: { countryCode: 'GB' } }
  assert.deepEqual(normalizeResume({ basics }).basics, basics)
})

test('keywords of templates 2 and 4 are level with their name', () => {
  // \\color at the start of a table cell would begin a new line
  for (const selectedTemplate of [2, 4]) {
    const { texDoc } = getTemplateData({ ...resume, selectedTemplate }, 'de')
    assert.match(texDoc, /& \{?\\leavevmode\\(skillsetstyle|location)\{/)
  }
})

test('every template has a display name', () => {
  for (const id of TEMPLATE_IDS) {
    assert.ok(TEMPLATE_NAMES[id], `template ${id} has no name`)
  }
})
