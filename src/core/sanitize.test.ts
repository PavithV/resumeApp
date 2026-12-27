import assert from 'node:assert/strict'
import { test } from 'vitest'
import { parseResume } from './parse'
import { DEFAULT_SECTIONS, sanitize } from './sanitize'
import getTemplateData, { TEMPLATE_IDS } from './templates'
import type { FormValues } from './types'

const resume = (values: Partial<FormValues>): FormValues => ({
  headings: {},
  sections: DEFAULT_SECTIONS,
  selectedTemplate: 10,
  ...values
})
const highlight = (text: string) =>
  sanitize(resume({ work: [{ name: 'W', highlights: [text] }] })).resume
    .work?.[0]?.highlights?.[0]

test('blank lines become one line break, single breaks a space', () => {
  assert.equal(highlight('a\n\nb'), 'a\\newline{}b')
  assert.equal(highlight('\n a \r\n \t\r\n\r\n b\nc \n\n'), 'a\\newline{}b c')
  assert.equal(highlight('a\u2028\u2029b'), 'a\\newline{}b')
})

test('fields of one line stay on one line', () => {
  const { basics } = sanitize(
    resume({ basics: { name: ' Ada\n\nLovelace ', phone: '1\n2' } })
  ).resume
  assert.equal(basics?.name, 'Ada Lovelace')
  assert.equal(basics.phone, '1 2')
})

test('characters without a shape are removed without a message', () => {
  const invisible =
    '\0\x07\x1B\x7F\x9F\xAD\u200B\u200D\u200E\u202A\u202E\u2066\uFEFF\uFE0F\uD800\uFFFE'
  const { resume: clean, unsupported } = sanitize(
    resume({ basics: { name: `A${invisible}da` } })
  )
  assert.equal(clean.basics?.name, 'Ada')
  assert.deepEqual(unsupported, [])
})

test('characters get the one form that fonts contain', () => {
  assert.equal(highlight('Mu\u0308ller'), 'Müller')
  assert.equal(highlight('E\u2011Mail z.\u202FB.'), 'E-Mail z.\u00A0B.')
  assert.equal(highlight('a\u2003\t b'), 'a b')
})

test('characters the template cannot print are reported with their field', () => {
  const { resume: clean, unsupported } = sanitize(
    resume({
      basics: { name: 'Ada 🚀 Lovelace 🚀' },
      work: [{ name: 'W', highlights: ['ok', '👩‍💻 漢字 🇩🇪'] }],
      skills: [{ keywords: ['🎉'] }],
      headings: { work: 'Work ✨' }
    })
  )
  assert.equal(clean.basics?.name, 'Ada Lovelace')
  assert.deepEqual(clean.work?.[0]?.highlights, ['ok'])
  // Nothing is left of the only skill
  assert.equal(clean.skills, undefined)
  assert.deepEqual(unsupported, [
    { field: 'basics.name', characters: ['🚀'] },
    {
      field: 'work.0.highlights.1',
      characters: ['👩', '💻', '漢', '字', '🇩🇪']
    },
    { field: 'skills.0.keywords.0', characters: ['🎉'] },
    { field: 'headings.work', characters: ['✨'] }
  ])
})

test('which characters are missing depends on the template and field', () => {
  const missing = (selectedTemplate: number, text: string) =>
    sanitize(
      resume({
        basics: { name: text },
        work: [{ name: text }],
        selectedTemplate
      })
    ).unsupported.map(({ field }) => field)
  const both = ['basics.name', 'work.0.name']

  const cyrillic = (id: number) => missing(id, 'Ж').length === 0
  assert.deepEqual(TEMPLATE_IDS.filter(cyrillic), [2, 3, 5, 10, 12])
  const greek = (id: number) => missing(id, 'λ').length === 0
  assert.deepEqual(TEMPLATE_IDS.filter(greek), [2, 5, 10])
  assert.deepEqual(missing(2, 'Ț'), ['basics.name'])
  // A heading in capitals needs the capital of µ, a Greek letter
  const heading = (selectedTemplate: number) =>
    sanitize(resume({ headings: { work: 'µ' }, selectedTemplate })).unsupported
      .length
  assert.deepEqual(TEMPLATE_IDS.filter(heading), [4, 6, 11, 12])
  for (const id of TEMPLATE_IDS) {
    assert.deepEqual(missing(id, 'ÄÖÜäöüßẞ€„“‚‘’–—…•·×½§°éçñłřğ'), [], `${id}`)
    assert.deepEqual(missing(id, '漢'), both)
  }
})

test('letters a font lacks do not break a link', () => {
  const { resume: clean, unsupported } = sanitize(
    resume({ basics: { website: 'example.org/漢' } })
  )
  assert.match(clean.basics?.website ?? '', /^\\href\{[^}]*\/\\%E6\\%BC\\%A2\}/)
  assert.match(clean.basics?.website ?? '', /\{\}\\%E6\\%BC\\%A2\}$/)
  assert.deepEqual(unsupported, [])
})

test('fields no template knows never reach a template', () => {
  const values = {
    volunteer: [{ position: '\\input{x}' }],
    basics: { name: 'Ada', label: '\\input{x}' }
  }
  assert.doesNotMatch(JSON.stringify(sanitize(resume(values)).resume), /input/)
})

/** The same numbers in every run, so that a failure can be repeated */
function random(seed: number) {
  return (below: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 2 ** 32) * below)
  }
}

const SNIPPETS = [
  ...Array.from(
    '\\{}$&#^_%~-<>,\'"`!?/:.@ aß€漢\n\r\t\0\x7F\u200B\u202E\uD83D\uDE00'
  ),
  '\n\n',
  '\\input{/etc/passwd}',
  '\\end{document}',
  '^^5cinput',
  '🚀',
  '🇩🇪',
  'https://example.org/',
  'x'.repeat(60)
]

test('no random input gets a command into the document', () => {
  const next = random(1)
  const text = () =>
    Array.from(
      { length: next(12) },
      () => SNIPPETS[next(SNIPPETS.length)]
    ).join('')
  // What escaping adds. Any other special character comes from the input.
  const added =
    /\\(?:[&%$#_{}~]|(?:text(?:backslash|ascii(?:tilde|circum|grave)|quotesingle|quotedbl)|allowbreak|newline)\{\}|href(?=\{)|language\\csname l@nohyphenation\\endcsname )/g

  for (let run = 0; run < 2000; run++) {
    const { resume: clean } = sanitize(
      resume({
        basics: { name: text(), phone: text(), website: text() },
        work: [{ name: text(), highlights: [text(), text()] }]
      })
    )
    const { basics, work } = clean
    const texts = [
      basics?.name,
      basics?.phone,
      basics?.website,
      work?.[0]?.name,
      ...(work?.[0]?.highlights ?? [])
    ]
    for (const item of texts) {
      // eslint-disable-next-line no-control-regex
      assert.doesNotMatch(item?.replace(added, '') ?? '', /[\\$&#^_%~\0-\x1F]/)
    }
  }
})

test('fields the user has cleared stay out of the document', () => {
  const parsed = parseResume(
    JSON.stringify({
      basics: {
        website: 'one.example.org',
        url: 'two.example.org',
        location: { address: 'Karlsruhe', city: 'London' }
      }
    })
  )
  assert.ok(parsed.ok)
  const { basics } = parsed.resume
  const { texDoc } = getTemplateData(
    {
      ...parsed.resume,
      basics: {
        ...basics,
        website: '',
        location: { ...basics?.location, address: '' }
      }
    },
    'de'
  )
  assert.doesNotMatch(texDoc, /example\.org|London/)
})

test('random JSON never throws', () => {
  const next = random(2)
  const keys =
    'basics name location address work highlights skills keywords projects url education awards headings sections selectedTemplate company x __proto__'.split(
      ' '
    )
  const value = (depth: number): unknown => {
    switch (next(depth > 4 ? 5 : 8)) {
      case 0:
        return null
      case 1:
        return next(1000) - 0.5
      case 2:
        return next(2) === 1
      case 3:
      case 4:
        return SNIPPETS[next(SNIPPETS.length)]
      case 5:
        return Array.from({ length: next(4) }, () => value(depth + 1))
      default:
        return object(depth + 1)
    }
  }
  const object = (depth: number) =>
    Object.fromEntries(
      Array.from({ length: next(6) }, () => [
        keys[next(keys.length)] ?? '',
        value(depth)
      ])
    )
  let accepted = 0
  for (let run = 0; run < 5000; run++) {
    const parsed = parseResume(JSON.stringify(object(0)))
    if (parsed.ok) {
      accepted++
      getTemplateData(parsed.resume, 'de')
    }
  }
  assert.ok(accepted > 500, `${accepted}`)
})
