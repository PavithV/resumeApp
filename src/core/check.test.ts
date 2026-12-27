import assert from 'node:assert/strict'
import { test } from 'vitest'
import { checkResume } from './check'
import { MAX_LENGTH } from './fields'
import { DEFAULT_SECTIONS } from './sanitize'
import type { FormValues } from './types'

const resume = (values: Partial<FormValues>): FormValues => ({
  headings: {},
  sections: DEFAULT_SECTIONS,
  selectedTemplate: 10,
  ...values
})

test('a resume is blank until something would be printed', () => {
  for (const values of [
    {},
    { headings: { work: 'Jobs' } },
    { basics: { name: ' \n', location: { address: '' } }, work: [{}] },
    { skills: [{ name: '', keywords: ['', ' '] }] },
    // The template cannot print it
    { basics: { name: '😀' } },
    { work: [{ name: 'Not in the PDF' }], sections: ['profile' as const] }
  ]) {
    assert.equal(checkResume(resume(values)).blank, true)
  }
  assert.equal(checkResume(resume({ basics: { name: 'Ada' } })).blank, false)
  assert.equal(
    checkResume(resume({ skills: [{ keywords: ['C'] }] })).blank,
    false
  )
})

test('names long fields and characters without a shape', () => {
  const check = checkResume(
    resume({
      basics: { name: 'a'.repeat(MAX_LENGTH.line) },
      work: [{ highlights: ['ok', 'b'.repeat(MAX_LENGTH.text + 1)] }],
      skills: [{ name: 'Spaß 😀', keywords: ['日本'] }]
    })
  )
  assert.deepEqual(check.tooLong, ['work.0.highlights.1'])
  assert.equal(check.length, MAX_LENGTH.line + 2 + MAX_LENGTH.text + 1 + 7 + 2)
  assert.deepEqual(check.unsupported, [
    { field: 'skills.0.name', characters: ['😀'] },
    { field: 'skills.0.keywords.0', characters: ['日', '本'] }
  ])
})
