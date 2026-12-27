import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'vitest'
import { parseResume } from '../core/parse'
import {
  copyTitle,
  freeTitle,
  newDocument,
  readDocument,
  writeDocument,
  type ResumeDocument
} from './document'

const reopen = (document: ResumeDocument) =>
  readDocument(document.id, writeDocument(document))
const withChange = (change: object) =>
  JSON.stringify({
    ...(JSON.parse(writeDocument(newDocument('T', 'de'))) as object),
    ...change
  })

test('a new resume survives being stored', () => {
  const document = newDocument('Bewerbung', 'en')
  assert.match(document.id, /^[0-9a-f]{32}$/)
  assert.deepEqual(reopen(document), { ok: true, document })
})

test('every test resume survives being stored', () => {
  for (const language of ['de', 'en'] as const) {
    const folder = `testdata/resumes/${language}`
    for (const file of readdirSync(folder)) {
      const parsed = parseResume(readFileSync(`${folder}/${file}`, 'utf8'))
      assert.ok(parsed.ok)
      const document = newDocument(file, language, parsed.resume)
      const stored = reopen(document)
      assert.ok(stored.ok)
      // As text, because JSON has no undefined
      assert.equal(
        JSON.stringify(stored.document.resume),
        JSON.stringify(parsed.resume)
      )
    }
  }
})

test('a text that got too long can still be opened', () => {
  const resume = {
    ...newDocument('', 'de').resume,
    basics: { name: 'x'.repeat(200_000) }
  }
  const document = newDocument('Lang', 'de', resume)
  assert.deepEqual(reopen(document), { ok: true, document })
})

test('what the user has cleared is not filled in again', () => {
  const resume = {
    ...newDocument('', 'de').resume,
    basics: { website: '', url: 'example.org', location: { city: 'Ulm' } }
  }
  const document = newDocument('Leer', 'de', resume)
  assert.deepEqual(reopen(document), { ok: true, document })
})

test('damaged files are recognized', () => {
  const complete = writeDocument(newDocument('T', 'de'))
  for (const text of [
    '',
    'null',
    '[]',
    '{}',
    complete.slice(0, -1),
    withChange({ schemaVersion: undefined }),
    withChange({ title: 1 }),
    withChange({ language: 'fr' }),
    withChange({ createdAt: 'yesterday' }),
    withChange({ updatedAt: null }),
    withChange({ resume: undefined }),
    withChange({ resume: { work: 'x' } })
  ]) {
    assert.deepEqual(readDocument('a', text), { ok: false, code: 'damaged' })
  }
})

test('files of a newer version are not taken for damaged', () => {
  assert.deepEqual(
    readDocument('a', withChange({ schemaVersion: 2, resume: 'other' })),
    { ok: false, code: 'newer_version' }
  )
})

test('titles stay different', () => {
  assert.equal(freeTitle('L', []), 'L')
  assert.equal(freeTitle('L', ['L', 'L 2', 'L 4']), 'L 3')
  assert.equal(copyTitle('L', ['L'], 'Kopie'), 'L (Kopie)')
  assert.equal(copyTitle('L', ['L', 'L (Kopie)'], 'Kopie'), 'L (Kopie 2)')
  assert.equal(
    copyTitle('L (Kopie)', ['L', 'L (Kopie)'], 'Kopie'),
    'L (Kopie 2)'
  )
  assert.equal(copyTitle('L (Kopie 2)', [], 'Kopie'), 'L (Kopie)')
  assert.equal(copyTitle('', [''], 'Kopie'), '(Kopie)')
  assert.equal(copyTitle('(Kopie)', ['(Kopie)'], 'Kopie'), '(Kopie 2)')
  assert.equal(copyTitle('L (Kopie)', ['L (Copy)'], 'Copy'), 'L (Copy 2)')
})
