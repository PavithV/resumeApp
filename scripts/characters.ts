/**
 * Writes src/core/templates/characters.json: which characters the fonts of
 * the templates contain. Needed after a font was added or replaced, and after
 * `python3 tex/pack.py download`, which brings Latin Modern:
 * npm run characters
 */
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'prettier'
import { charactersOf, toRanges } from './font'

const ROOT = join(import.meta.dirname, '..')

/** Only the styles that the templates load */
export const FONT_FILES = {
  LatinModern:
    'build/tex/tree/**/public/lm/{lmroman,lmromanslant,lmromancaps}*.otf',
  Roboto: 'public/templates/template2/fonts/Roboto-*.ttf',
  SourceSansPro:
    'public/templates/template2/fonts/SourceSansPro-{Regular,Bold,Light,Semibold}.otf',
  SourceSansProItalic: 'public/templates/template2/fonts/SourceSansPro-*It.otf',
  Raleway: 'public/templates/template4/fonts/Raleway-*.otf',
  CrimsonText: 'public/templates/template6/fonts/CrimsonText-*.ttf',
  Montserrat: 'public/templates/template6/fonts/Montserrat-*.ttf',
  SourceSerif4: 'public/templates/template10/fonts/SourceSerif4-*.otf',
  LibreBaskerville: 'public/templates/template11/fonts/LibreBaskerville-*.ttf',
  TeXGyreHeros: 'public/templates/template11/fonts/texgyreheros-*.otf',
  LibreFranklin: 'public/templates/template12/fonts/LibreFranklin-*.ttf'
}

/** What every style of the family can print, without spaces */
export function rangesOf(pattern: string): string {
  const fonts = globSync(pattern, { cwd: ROOT }).map((file) =>
    charactersOf(readFileSync(join(ROOT, file)))
  )
  if (!fonts.length) {
    throw new Error(`no fonts found: ${pattern}`)
  }
  const [first, ...others] = fonts
  return toRanges(
    [...(first ?? [])].filter((code) => others.every((font) => font.has(code)))
  )
}

if (process.argv[1] === import.meta.filename) {
  const families = Object.fromEntries(
    Object.entries(FONT_FILES).map(([name, files]) => [name, rangesOf(files)])
  )
  writeFileSync(
    join(ROOT, 'src/core/templates/characters.json'),
    await format(JSON.stringify(families), { parser: 'json' })
  )
}
