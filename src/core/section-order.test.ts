import assert from 'node:assert/strict'
import { test } from 'vitest'
import { DEFAULT_SECTIONS } from './sanitize'
import { addSection, movableOrder, moveSection } from './section-order'
import getTemplateData, { TEMPLATE_IDS } from './templates'
import type { FormValues } from './types'

test('moveSection swaps with the neighbour above or below', () => {
  assert.deepEqual(moveSection(DEFAULT_SECTIONS, 'work', -1), [
    'profile',
    'work',
    'education',
    'skills',
    'projects',
    'awards'
  ])
  assert.deepEqual(moveSection(DEFAULT_SECTIONS, 'work', 1), [
    'profile',
    'education',
    'skills',
    'work',
    'projects',
    'awards'
  ])
})

test('moveSection does nothing at the ends or for missing sections', () => {
  assert.deepEqual(
    moveSection(DEFAULT_SECTIONS, 'education', -1),
    DEFAULT_SECTIONS
  )
  assert.deepEqual(moveSection(DEFAULT_SECTIONS, 'awards', 1), DEFAULT_SECTIONS)
  const withoutAwards = DEFAULT_SECTIONS.filter((s) => s !== 'awards')
  assert.deepEqual(moveSection(withoutAwards, 'awards', -1), withoutAwards)
  assert.deepEqual(moveSection(withoutAwards, 'awards', 1), withoutAwards)
})

test('moveSection keeps the profile in place', () => {
  const sections: FormValues['sections'] = [
    'education',
    'profile',
    'work',
    'awards'
  ]
  assert.deepEqual(moveSection(sections, 'education', 1), [
    'work',
    'profile',
    'education',
    'awards'
  ])
  assert.deepEqual(movableOrder(sections), ['education', 'work', 'awards'])
})

test('moveSection does not change its input', () => {
  const sections = [...DEFAULT_SECTIONS]
  moveSection(sections, 'work', -1)
  assert.deepEqual(sections, DEFAULT_SECTIONS)
})

test('addSection puts the profile first and everything else last', () => {
  assert.deepEqual(addSection(['work'], 'skills'), ['work', 'skills'])
  assert.deepEqual(addSection(['work'], 'profile'), ['profile', 'work'])
  assert.deepEqual(addSection(['work', 'skills'], 'skills'), ['work', 'skills'])
})

test.each(TEMPLATE_IDS)(
  'template %i renders the sections in the chosen order',
  (selectedTemplate) => {
    const resume: FormValues = {
      basics: { name: 'Ada Lovelace' },
      education: [{ institution: 'SchoolMarker' }],
      work: [{ name: 'JobMarker', highlights: ['Did things'] }],
      skills: [{ name: 'SkillMarker', keywords: ['x'] }],
      headings: {},
      sections: DEFAULT_SECTIONS,
      selectedTemplate
    }
    const order = (sections: FormValues['sections']) => {
      const { texDoc } = getTemplateData({ ...resume, sections }, 'en')
      return ['SchoolMarker', 'JobMarker', 'SkillMarker'].sort(
        (a, b) => texDoc.indexOf(a) - texDoc.indexOf(b)
      )
    }

    assert.deepEqual(order(DEFAULT_SECTIONS), [
      'SchoolMarker',
      'JobMarker',
      'SkillMarker'
    ])
    const once = moveSection(DEFAULT_SECTIONS, 'skills', -1)
    assert.deepEqual(order(moveSection(once, 'skills', -1)), [
      'SkillMarker',
      'SchoolMarker',
      'JobMarker'
    ])
  }
)
