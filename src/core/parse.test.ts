import assert from 'node:assert/strict'
import { test } from 'vitest'
import { MAX_JSON_LENGTH, parseResume } from './parse'
import { DEFAULT_SECTIONS } from './sanitize'

const parse = (value: unknown) => parseResume(JSON.stringify(value))
const resumeOf = (value: unknown) => {
  const result = parse(value)
  assert.ok(result.ok, JSON.stringify(result))
  return result.resume
}

test('text that is no resume is refused', () => {
  assert.deepEqual(parseResume(''), { ok: false, code: 'not_json' })
  assert.deepEqual(parseResume('{"basics":'), { ok: false, code: 'not_json' })
  for (const value of [null, [], 'text', 1, true]) {
    assert.deepEqual(parse(value), { ok: false, code: 'not_a_resume' })
  }
})

test('files that would block the app are refused', () => {
  const large = JSON.stringify({ x: 'x'.repeat(MAX_JSON_LENGTH) })
  assert.deepEqual(parseResume(large), { ok: false, code: 'too_large' })

  const deep = `{"a":${'['.repeat(50_000)}${']'.repeat(50_000)}}`
  assert.deepEqual(parseResume(deep), { ok: false, code: 'not_a_resume' })
})

test('a byte order mark does not matter', () => {
  assert.ok(parseResume('\uFEFF{}').ok)
})

test('wrong types are named', () => {
  assert.deepEqual(
    parse({
      basics: { name: ['Ada'], location: 'London' },
      education: {},
      work: ['Engines', { highlights: 'one' }, { highlights: [{}] }],
      skills: [{ keywords: 'one, two' }],
      projects: true,
      headings: [],
      sections: 'work'
    }),
    {
      ok: false,
      code: 'wrong_type',
      fields: [
        'basics.name',
        'basics.location',
        'education',
        'work.0',
        'work.1.highlights',
        'work.2.highlights.0',
        'skills.0.keywords',
        'projects',
        'headings',
        'sections'
      ]
    }
  )
})

test('null counts as empty and numbers as text', () => {
  const resume = resumeOf({
    basics: { name: null, phone: 123 },
    education: [null, { score: 1.3 }],
    work: null,
    headings: null,
    sections: null
  })
  assert.deepEqual(resume.basics, { phone: '123' })
  assert.deepEqual(resume.education, [{ score: '1.3' }])
  assert.equal(resume.work, undefined)
  assert.deepEqual(resume.headings, {})
  assert.deepEqual(resume.sections, DEFAULT_SECTIONS)
})

test('unknown sections are dropped, and so are repeated ones', () => {
  const { sections } = resumeOf({
    sections: ['work', 'templates', 'profile', 'work', 3, null]
  })
  assert.deepEqual(sections, ['work', 'profile'])
})

test('fields the app does not know are kept', () => {
  const resume = resumeOf({
    $schema: 'x',
    basics: { label: 'Dev', profiles: [{ network: 'N' }] },
    volunteer: [{ position: 'P' }],
    work: [{ name: 'W', url: 5 }]
  })
  assert.deepEqual(
    { ...resume, headings: 0, sections: 0, selectedTemplate: 0 },
    {
      $schema: 'x',
      basics: { label: 'Dev', profiles: [{ network: 'N' }] },
      volunteer: [{ position: 'P' }],
      work: [{ name: 'W', url: 5 }],
      headings: 0,
      sections: 0,
      selectedTemplate: 0
    }
  )
})

test('texts that are too long are named', () => {
  assert.deepEqual(
    parse({
      basics: { name: 'x'.repeat(501) },
      work: [{ highlights: ['x'.repeat(5000), 'x'.repeat(5001)] }]
    }),
    {
      ok: false,
      code: 'too_long',
      fields: ['basics.name', 'work.0.highlights.1']
    }
  )
  assert.deepEqual(
    parse({ work: [{ highlights: Array(21).fill('x'.repeat(5000)) }] }),
    { ok: false, code: 'too_large' }
  )
})
