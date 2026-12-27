import assert from 'node:assert/strict'
import { test } from 'vitest'
import { unusedFields } from './unused'

test('names what no template prints, each field once', () => {
  assert.deepEqual(
    unusedFields({
      $schema: 'x',
      meta: { version: 'v1' },
      headings: { volunteer: 'V' },
      sections: ['work'],
      selectedTemplate: 2,
      basics: {
        name: 'Ada',
        summary: 'S',
        image: '',
        location: { address: 'A', postalCode: '1' }
      },
      work: [
        { name: 'W', summary: 'one' },
        { summary: 'two', url: 5 }
      ],
      volunteer: [{ position: 'P' }],
      interests: [],
      constructor: ['odd']
    }),
    [
      'basics.summary',
      'basics.location.postalCode',
      'work.summary',
      'work.url',
      'volunteer',
      'constructor'
    ]
  )
})

test('has nothing to say about what the app can print', () => {
  assert.deepEqual(
    unusedFields({
      basics: { name: 'Ada', url: 'example.org', location: { city: 'Ulm' } },
      work: [{ company: 'W', highlights: ['a'] }]
    }),
    []
  )
})
