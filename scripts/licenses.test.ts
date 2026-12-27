import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const TEMPLATES = join(import.meta.dirname, '../public/templates')

/** The part of a font file name before the style is the family */
const LICENSES: Record<string, string> = {
  CrimsonText: 'OFL-CrimsonText.txt',
  FontAwesome: 'OFL-FontAwesome.txt',
  LibreBaskerville: 'OFL.txt',
  LibreFranklin: 'OFL.txt',
  Montserrat: 'OFL-Montserrat.txt',
  Raleway: 'OFL.txt',
  Roboto: 'LICENSE-Roboto.txt',
  SourceSansPro: 'OFL-SourceSansPro.txt',
  SourceSerif4: 'OFL.md',
  texgyreheros: 'GUST-FONT-LICENSE.txt'
}

test('the license of every font is next to it', () => {
  const missing = readdirSync(TEMPLATES).flatMap((template) => {
    const all = readdirSync(join(TEMPLATES, template), { recursive: true })
    const files = new Set(all.map(String))
    return [...files]
      .filter((file) => /\.[ot]tf$/.test(file))
      .filter((file) => {
        const family = /fonts\/([^-.]+)/.exec(file)?.[1] ?? ''
        const license = LICENSES[family]
        return !license || !files.has(`fonts/${license}`)
      })
      .map((file) => `${template}/${file}`)
  })
  expect(missing).toEqual([])
})
