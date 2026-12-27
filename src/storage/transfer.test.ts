import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'vitest'
import type { Language } from '../core/types'
import { newDocument } from './document'
import { exportResume, fileName, importResume } from './transfer'

const imported = (text: string, name = 'Ada.json') => {
  const result = importResume(name, text)
  assert.ok(result.ok, JSON.stringify(result))
  return result
}
const document = (resume: object, language: Language = 'de') =>
  newDocument('T', language, {
    headings: {},
    sections: ['work'],
    selectedTemplate: 2,
    ...resume
  })
const plain = (value: unknown) => JSON.parse(JSON.stringify(value)) as object

test('every test resume survives leaving the app and coming back', () => {
  for (const language of ['de', 'en'] as const) {
    const folder = `testdata/resumes/${language}`
    for (const file of readdirSync(folder)) {
      const { resume } = imported(readFileSync(`${folder}/${file}`, 'utf8'))
      const back = imported(
        exportResume(newDocument(file, language, resume)),
        file
      )
      assert.equal(back.language, language)
      assert.deepEqual(
        plain(back.resume),
        plain({ ...resume, meta: { language } })
      )
    }
  }
})

test('an empty resume and a cleared field stay as they are', () => {
  const empty = newDocument('Leer', 'en')
  const { resume, language } = imported(exportResume(empty))
  assert.equal(language, 'en')
  assert.deepEqual(resume.sections, empty.resume.sections)

  const cleared = document({
    basics: {
      website: '',
      url: 'example.org',
      location: { address: '', city: 'Ulm', region: 'BW', postalCode: '1' }
    }
  })
  assert.deepEqual(imported(exportResume(cleared)).resume.basics, {
    website: '',
    location: { address: '', postalCode: '1' }
  })
})

test('details that the app does not know are named and kept', () => {
  const text = JSON.stringify({
    $schema: 'x',
    basics: { name: 'Ada', summary: 'S' },
    languages: [{ language: 'German' }],
    meta: { version: 'v1.0.0' }
  })
  const { resume, unused, language, title } = imported(text)
  assert.deepEqual(unused, ['basics.summary', 'languages'])
  assert.equal(language, undefined)
  assert.equal(title, 'Ada')
  const exported = JSON.parse(
    exportResume(newDocument('T', 'de', resume))
  ) as Record<string, unknown>
  assert.equal(exported.$schema, 'x')
  assert.deepEqual(exported.languages, [{ language: 'German' }])
  assert.deepEqual(exported.meta, { version: 'v1.0.0', language: 'de' })
})

test('strange settings do not matter', () => {
  for (const meta of [null, 'x', [], { language: 'fr' }]) {
    const { language, resume } = imported(JSON.stringify({ basics: {}, meta }))
    assert.equal(language, undefined)
    assert.deepEqual(
      (JSON.parse(exportResume(document(resume))) as { meta: object }).meta,
      { language: 'de' }
    )
  }
})

test('files that are no resume are refused', () => {
  const code = (text: string) => {
    const result = importResume('a.json', text)
    return result.ok ? 'ok' : result.code
  }
  assert.equal(code('%PDF-1.7'), 'not_json')
  assert.equal(code('[]'), 'not_a_resume')
  assert.equal(code('{}'), 'not_a_resume')
  assert.equal(
    code(readFileSync('package.json', 'utf8').replace('"name"', '"title"')),
    'not_a_resume'
  )
  assert.equal(code('\uFEFF{"basics":{}}'), 'ok')
  assert.equal(code('{"work":"none"}'), 'wrong_type')
})

test('the name of the file becomes the title', () => {
  const title = (name: string) => imported('{"basics":{}}', name).title
  assert.equal(title('Bewerbung Köln.JSON'), 'Bewerbung Köln')
  assert.equal(title('.json'), '')
  assert.equal(title('x'.repeat(200)).length, 100)
})

test('every title gives a name that file systems accept', () => {
  const name = (title: string) => fileName(title, 'Lebenslauf', 'json')
  assert.equal(name('Bewerbung Köln'), 'Bewerbung Köln.json')
  assert.equal(name('Meier/Söhne: "A*B"?\n2'), 'Meier Söhne A B 2.json')
  assert.equal(fileName('A.json', '', 'pdf'), 'A.json.pdf')
  assert.equal(name('  '), 'Lebenslauf.json')
  assert.equal(name('../..'), 'Lebenslauf.json')
  assert.equal(name('.versteckt.'), 'versteckt.json')
  const long = name('😀'.repeat(100))
  assert.ok(new TextEncoder().encode(long).length <= 255)
  assert.equal(long, `${'😀'.repeat(60)}.json`)
})
