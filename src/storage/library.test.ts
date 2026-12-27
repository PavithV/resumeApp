import assert from 'node:assert/strict'
import { afterEach, beforeEach, test, vi } from 'vitest'
import { newDocument, readDocument, writeDocument } from './document'
import { Library, SAVE_DELAY_MILLIS } from './library'
import { StorageError, type ResumeStorage } from './storage'

/** Files in memory. While `problem` is set, every call fails with it. */
class MemoryStorage implements ResumeStorage {
  files = new Map<string, string>()
  problem: unknown
  writes = 0
  /** when set, a write takes until this is done */
  slow: Promise<void> | undefined

  private async call<T>(work: () => T): Promise<T> {
    await this.slow
    if (this.problem) {
      throw this.problem as Error
    }
    return work()
  }
  readAll = () =>
    this.call(() => [...this.files].map(([id, text]) => ({ id, text })))
  write = (id: string, text: string) => {
    this.writes++
    return this.call(() => void this.files.set(id, text))
  }
  delete = (id: string) => this.call(() => void this.files.delete(id))

  title(id: string) {
    const result = readDocument(id, this.files.get(id) ?? '')
    return result.ok ? result.document.title : result.code
  }
}

const FULL = new StorageError('out_of_space')
let storage: MemoryStorage
let library: Library

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date('2026-01-01T12:00:00Z') })
  storage = new MemoryStorage()
  library = new Library(storage)
  await library.load()
})
afterEach(() => vi.useRealTimers())

const titles = () => library.getState().documents.map(({ title }) => title)
const settle = () => vi.advanceTimersByTimeAsync(0)
const first = () => {
  const [document] = library.getState().documents
  assert.ok(document)
  return document
}

test('a new resume is stored at once', async () => {
  const id = library.create('en', 'Lebenslauf')
  assert.deepEqual(titles(), ['Lebenslauf'])
  assert.equal(library.getState().saved, false)
  await settle()
  assert.equal(storage.title(id), 'Lebenslauf')
  assert.equal(library.getState().saved, true)

  library.create('de', 'Lebenslauf')
  assert.deepEqual(titles().sort(), ['Lebenslauf', 'Lebenslauf 2'])
})

test('after a restart everything is there, last changed first', async () => {
  const a = library.create('de', 'Lebenslauf')
  await vi.advanceTimersByTimeAsync(1000)
  library.create('en', 'Lebenslauf')
  await vi.advanceTimersByTimeAsync(1000)
  library.change(a, () => ({ title: 'A' }))
  await library.save()

  const restarted = new Library(storage)
  await restarted.load()
  assert.equal(restarted.getState().status, 'ready')
  assert.deepEqual(restarted.getState().documents, library.getState().documents)
  assert.deepEqual(titles(), ['A', 'Lebenslauf 2'])
})

test('a copy is independent of the original', async () => {
  const id = library.create('en', 'Lebenslauf')
  library.change(id, ({ resume }) => ({
    title: 'Original',
    resume: { ...resume, basics: { name: 'Ada' } }
  }))
  await vi.advanceTimersByTimeAsync(1000)
  library.duplicate(first(), 'Kopie')

  const copy = first()
  assert.notEqual(copy.id, id)
  assert.equal(copy.title, 'Original (Kopie)')
  assert.equal(copy.language, 'en')
  assert.equal(copy.createdAt, '2026-01-01T12:00:01.000Z')
  assert.deepEqual(copy.resume.basics, { name: 'Ada' })

  library.change(copy.id, ({ resume }) => ({
    resume: { ...resume, basics: { name: 'Bob' } }
  }))
  await library.save()
  assert.match(storage.files.get(id) ?? '', /Ada/)
  assert.match(storage.files.get(copy.id) ?? '', /Bob/)
})

test('typing is saved even when it does not stop', async () => {
  const id = library.create('de', 'Lebenslauf')
  await settle()
  storage.writes = 0
  const letter = SAVE_DELAY_MILLIS / 5
  for (let i = 1; i <= 9; i++) {
    library.change(id, () => ({ title: 'x'.repeat(i) }))
    await vi.advanceTimersByTimeAsync(letter)
  }
  assert.equal(storage.writes, 1)
  assert.equal(storage.title(id), 'xxxxx')

  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MILLIS)
  assert.equal(storage.writes, 2)
  assert.equal(storage.title(id), 'xxxxxxxxx')
  assert.equal(library.getState().saved, true)
})

test('changes that follow each other at once are all kept', () => {
  const id = library.create('de', 'Lebenslauf')
  const add = (name: string) => {
    library.change(id, ({ resume }) => ({
      resume: { ...resume, skills: [...(resume.skills ?? []), { name }] }
    }))
  }
  add('A')
  add('B')
  assert.deepEqual(first().resume.skills, [{ name: 'A' }, { name: 'B' }])
})

test('a change during a write is not lost', async () => {
  const id = library.create('de', 'Lebenslauf')
  await settle()
  let finish: (() => void) | undefined
  storage.slow = new Promise((resolve) => (finish = resolve))
  library.change(id, () => ({ title: 'one' }))
  const saving = library.save()
  await settle()
  library.change(id, () => ({ title: 'two' }))
  finish?.()
  await saving
  assert.equal(storage.title(id), 'one')
  assert.equal(library.getState().saved, false)

  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MILLIS)
  assert.equal(storage.title(id), 'two')
  assert.equal(library.getState().saved, true)
})

test('a failed save is reported and can be repeated', async () => {
  const id = library.create('de', 'Lebenslauf')
  await settle()
  storage.problem = FULL
  library.change(id, () => ({ title: 'new' }))
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MILLIS)
  const failed = library.getState()
  assert.deepEqual(failed.problem, { action: 'save', code: 'out_of_space' })
  assert.equal(failed.saved, false)
  assert.deepEqual(titles(), ['new'])
  assert.equal(storage.title(id), 'Lebenslauf')

  storage.problem = undefined
  await library.save()
  assert.equal(library.getState().problem, undefined)
  assert.equal(library.getState().saved, true)
  assert.equal(storage.title(id), 'new')
})

test('unknown errors count as failed', async () => {
  storage.problem = new Error('boom')
  library.create('de', 'Lebenslauf')
  await settle()
  assert.equal(library.getState().problem?.code, 'failed')
})

test('a deleted resume does not come back', async () => {
  const id = library.create('de', 'Lebenslauf')
  library.change(id, () => ({ title: 'typed just before' }))
  await library.delete(id)
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MILLIS * 2)
  assert.deepEqual(titles(), [])
  assert.equal(storage.files.size, 0)
  assert.equal(library.getState().saved, true)
})

test('deleting makes room for what could not be saved', async () => {
  const old = library.create('de', 'Lebenslauf')
  await settle()
  storage.problem = FULL
  const id = library.create('de', 'Lebenslauf')
  await settle()
  assert.equal(library.getState().saved, false)

  storage.problem = undefined
  await library.delete(old)
  assert.deepEqual([...storage.files.keys()], [id])
  assert.equal(library.getState().problem, undefined)
})

test('a resume that cannot be deleted stays in the list', async () => {
  library.create('de', 'Lebenslauf')
  await settle()
  storage.problem = new Error('boom')
  await library.delete(first().id)
  assert.deepEqual(titles(), ['Lebenslauf'])
  assert.equal(library.getState().problem?.action, 'delete')
})

test('unreadable files are shown, kept and can be deleted', async () => {
  storage.files.set('good', writeDocument(newDocument('Gut', 'de')))
  storage.files.set('bad', '{"schemaVersion":1,')
  storage.files.set('new', '{"schemaVersion":99}')
  await library.load()

  assert.deepEqual(titles(), ['Gut'])
  assert.deepEqual(library.getState().unreadable, [
    { id: 'bad', code: 'damaged' },
    { id: 'new', code: 'newer_version' }
  ])
  assert.equal(storage.files.get('bad'), '{"schemaVersion":1,')

  await library.delete('bad')
  assert.deepEqual([...storage.files.keys()], ['good', 'new'])
  assert.equal(library.getState().unreadable.length, 1)
})

test('a failed load is not an empty list', async () => {
  storage.files.set('good', writeDocument(newDocument('Gut', 'de')))
  storage.problem = new Error('boom')
  await library.load()
  assert.equal(library.getState().status, 'failed')

  storage.problem = undefined
  await library.load()
  assert.equal(library.getState().status, 'ready')
  assert.deepEqual(titles(), ['Gut'])
})
