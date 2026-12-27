import assert from 'node:assert/strict'
import { test } from 'vitest'
import { newDocument } from '../storage/document'
import { closest, parseRoute, steps, type Route } from './route'

test('knows the screens and falls back to the one above', () => {
  const routes: [string, Route][] = [
    ['#/edit/a1', { screen: 'edit', id: 'a1' }],
    ['#/edit/a1/profile', { screen: 'edit', id: 'a1', section: 'profile' }],
    ['#/edit/a1/work', { screen: 'edit', id: 'a1', section: 'work' }],
    [
      '#/edit/a1/work/0',
      { screen: 'edit', id: 'a1', section: 'work', entry: 0 }
    ],
    ['#/edit/a1/template', { screen: 'template', id: 'a1' }],
    ['#/edit/a1/pdf', { screen: 'pdf', id: 'a1' }],
    ['#/delete/a1', { screen: 'delete', id: 'a1' }],
    ['#/about', { screen: 'about' }],
    ['#/about/licenses', { screen: 'licenses' }],
    ['#/about/privacy', { screen: 'privacy' }]
  ]
  for (const [hash, route] of routes) {
    assert.deepEqual(parseRoute(hash), route)
    assert.equal(steps(route).pop(), hash)
  }
  assert.deepEqual(parseRoute('#/edit/a1/other/1'), {
    screen: 'edit',
    id: 'a1'
  })
  assert.deepEqual(parseRoute('#/edit/a1/profile/1'), {
    screen: 'edit',
    id: 'a1',
    section: 'profile'
  })
  for (const hash of [
    '',
    '#',
    '#/edit/',
    '#/edit/a/work/1/2',
    '#/other/a1',
    '#/about/other',
    '#/delete/a1/work'
  ]) {
    assert.deepEqual(parseRoute(hash), { screen: 'list' })
  }
})

test('lists the steps from the list to a screen', () => {
  assert.deepEqual(steps({ screen: 'list' }), [])
  assert.deepEqual(steps(parseRoute('#/edit/a1/work/2')), [
    '#/edit/a1',
    '#/edit/a1/work',
    '#/edit/a1/work/2'
  ])
  assert.deepEqual(steps(parseRoute('#/about/privacy')), [
    '#/about',
    '#/about/privacy'
  ])
  assert.deepEqual(steps(parseRoute('#/edit/a1/pdf')), [
    '#/edit/a1',
    '#/edit/a1/pdf'
  ])
})

test('leaves a screen when what it shows is gone', () => {
  const document = newDocument('A', 'de', {
    work: [{ name: 'A' }],
    headings: {},
    sections: ['work'],
    selectedTemplate: 10
  })
  const state = {
    documents: [document],
    unreadable: [{ id: 'bad', code: 'damaged' as const }]
  }
  const at = (hash: string) => steps(closest(parseRoute(hash), state)).pop()
  const edit = `#/edit/${document.id}`
  assert.equal(at(`${edit}/work/0`), `${edit}/work/0`)
  assert.equal(at(`${edit}/work/1`), `${edit}/work`)
  assert.equal(at(`${edit}/skills`), `${edit}/skills`)
  assert.equal(at(`${edit}/pdf`), `${edit}/pdf`)
  assert.equal(at('#/edit/gone/work'), undefined)
  assert.equal(at('#/edit/gone/pdf'), undefined)
  assert.equal(at('#/edit/bad'), undefined)
  assert.equal(at('#/delete/bad'), '#/delete/bad')
  assert.equal(at('#/delete/gone'), undefined)
})
