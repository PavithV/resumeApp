import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { TEMPLATE_IDS } from '../src/core/templates'
import { ROOT } from './cases'

/** What Google Play accepts: characters of a text, size of a picture */
const LIMITS = { title: 30, short: 80, full: 4000 }
const PICTURES = {
  'icon.png': [512, 512],
  'feature.png': [1024, 500],
  ...Object.fromEntries(
    [1, 2, 3, 4].flatMap((number) => [
      [`phone-${number}.png`, [1080, 1920]],
      [`tablet-${number}.png`, [1440, 2560]]
    ])
  )
}

describe.each(['de-DE', 'en-US'])('store/%s', (language) => {
  const folder = join(ROOT, 'store', language)

  test.each(Object.entries(LIMITS))('%s.txt fits', (name, limit) => {
    const text = readFileSync(join(folder, `${name}.txt`), 'utf8').trim()
    expect(text.length).toBeGreaterThan(0)
    expect(text.length).toBeLessThanOrEqual(limit)
  })

  test('says how many templates there are', () => {
    expect(TEMPLATE_IDS).toHaveLength(12)
    expect(readFileSync(join(folder, 'full.txt'), 'utf8')).toMatch(
      /zwölf|twelve/
    )
  })

  test.each(Object.entries(PICTURES))('%s has the right size', (name, size) => {
    const file = join(folder, name)
    expect(existsSync(file)).toBe(true)
    // The first chunk of a PNG begins with the width and the height
    const header = readFileSync(file).subarray(0, 24)
    expect([header.readUInt32BE(16), header.readUInt32BE(20)]).toEqual(size)
  })
})

test('nothing secret is in the repository', () => {
  const files = execFileSync('git', ['ls-files'], {
    cwd: ROOT,
    encoding: 'utf8'
  })
  expect(
    files.split('\n').filter((f) => /\.(jks|keystore|p12|pem|aab|apk)$/.test(f))
  ).toEqual([])
})
