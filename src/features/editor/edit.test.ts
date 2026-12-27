import assert from 'node:assert/strict'
import { test } from 'vitest'
import type { FormValues } from '../../core/types'
import {
  getList,
  getText,
  insertItem,
  moveItem,
  removeItem,
  setValue
} from './edit'

const RESUME: FormValues = {
  work: [{ name: 'A', highlights: ['1', '2', '3'] }, { name: 'B' }],
  headings: {},
  sections: ['work'],
  selectedTemplate: 10
}
const before = JSON.stringify(RESUME)

test('reads texts and lists, also those that are missing', () => {
  assert.equal(getText(RESUME, 'work.1.name'), 'B')
  assert.equal(getText(RESUME, 'basics.location.address'), '')
  assert.equal(getText(RESUME, 'work.7.name'), '')
  assert.deepEqual(getList(RESUME, 'work.0.highlights'), ['1', '2', '3'])
  assert.deepEqual(getList(RESUME, 'awards'), [])
})

test('sets a text without touching anything else', () => {
  const changed = setValue(RESUME, 'work.1.name', 'C')
  assert.deepEqual(changed.work, [RESUME.work?.[0], { name: 'C' }])
  const added = setValue(RESUME, 'basics.location.address', 'Ulm')
  assert.deepEqual(added.basics, { location: { address: 'Ulm' } })
  assert.equal(JSON.stringify(RESUME), before)
})

test('adds, removes and moves items', () => {
  const list = 'work.0.highlights'
  const items = (resume: FormValues) => resume.work?.[0]?.highlights
  assert.deepEqual(items(insertItem(RESUME, list, 1, 'x')), [
    '1',
    'x',
    '2',
    '3'
  ])
  assert.deepEqual(items(insertItem(RESUME, list, 9, 'x'))?.length, 4)
  assert.deepEqual(items(removeItem(RESUME, list, 1)), ['1', '3'])
  assert.deepEqual(items(moveItem(RESUME, list, 2, -1)), ['1', '3', '2'])
  assert.deepEqual(items(moveItem(RESUME, list, 0, 1)), ['2', '1', '3'])
  assert.deepEqual(items(moveItem(RESUME, list, 0, -1)), ['1', '2', '3'])
  assert.deepEqual(items(moveItem(RESUME, list, 2, 1)), ['1', '2', '3'])
  assert.deepEqual(insertItem(RESUME, 'awards', 0, {}).awards, [{}])
  assert.equal(JSON.stringify(RESUME), before)
})
