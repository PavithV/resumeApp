import assert from 'node:assert/strict'
import { test } from 'vitest'
import { parseRoute } from './route'

test('knows the screens and falls back to the list', () => {
  assert.deepEqual(parseRoute('#/edit/a1'), { screen: 'edit', id: 'a1' })
  assert.deepEqual(parseRoute('#/delete/a1'), { screen: 'delete', id: 'a1' })
  for (const hash of ['', '#', '#/edit/', '#/edit/a/b', '#/other/a1']) {
    assert.deepEqual(parseRoute(hash), { screen: 'list' })
  }
})
