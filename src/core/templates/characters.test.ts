import assert from 'node:assert/strict'
import { test } from 'vitest'
import { FONT_FILES, rangesOf } from '../../../scripts/characters'
import families from './characters.json'

for (const [family, files] of Object.entries(FONT_FILES)) {
  // Latin Modern is not in the repository. The every-character cases show
  // whether the compiler finds everything that the table promises.
  if (family !== 'LatinModern') {
    test(`the table of characters is up to date for ${family}`, () => {
      assert.equal(families[family as keyof typeof families], rangesOf(files))
    })
  }
}
