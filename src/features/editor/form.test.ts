import assert from 'node:assert/strict'
import { test } from 'vitest'
import { isList, RESUME_FIELDS, type Shape } from '../../core/fields'
import type { SectionId } from '../../core/section-order'
import { fieldsOf, FORM, kindOf, pathOf } from './form'

/** Moved to another field when a file is read, see normalizeResume */
const OLD_NAMES = [
  'basics.url',
  'basics.location.city',
  'basics.location.region',
  'work.0.company'
]

function paths(shape: Shape, path: string): string[] {
  if (typeof shape === 'string') {
    return [path]
  }
  if (isList(shape)) {
    return typeof shape[0] === 'string' ? [path] : paths(shape[0], `${path}.0`)
  }
  return Object.entries(shape).flatMap(([key, inner]) =>
    paths(inner, path ? `${path}.${key}` : key)
  )
}

test('every field that a template can print has an input', () => {
  const sections = Object.keys(FORM) as SectionId[]
  const inputs = sections
    .flatMap(fieldsOf)
    .map((field) => pathOf(field, 0))
    .concat(OLD_NAMES)
  const { headings, ...fields } = RESUME_FIELDS
  assert.deepEqual(inputs.sort(), paths(fields, '').sort())
  assert.deepEqual(
    Object.keys(headings).sort(),
    sections.filter((section) => section !== 'profile').sort()
  )
})

test('knows what kind of input a field needs', () => {
  assert.equal(kindOf('basics.website'), 'link')
  assert.equal(kindOf('work.3.highlights'), 'texts')
  assert.equal(kindOf('skills.0.keywords'), 'lines')
  assert.equal(kindOf('headings.work'), 'line')
  assert.throws(() => kindOf('work.0.salary'))
})
