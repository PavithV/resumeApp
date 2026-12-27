import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { TEMPLATE_IDS } from '../src/core/templates'

test('every template has a picture in both languages', () => {
  const files = TEMPLATE_IDS.flatMap((id) => [`de-t${id}`, `en-t${id}`])
  const missing = files.filter(
    (name) =>
      !existsSync(join(import.meta.dirname, `../public/previews/${name}.webp`))
  )
  expect(missing).toEqual([])
})
