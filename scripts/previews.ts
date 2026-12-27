/**
 * Draws the pictures of the templates in public/previews/. Needed after a
 * template or testdata/sample/ was changed, uses Poppler and ImageMagick:
 * npm run previews -- <program> <bundle> <formats>
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseResume } from '../src/core/parse'
import { TEMPLATE_IDS } from '../src/core/templates'
import { ROOT, writeCase } from './cases'

const [program, bundle, formats] = process.argv.slice(2)
if (!program || !bundle || !formats) {
  throw new Error('usage: <program> <bundle> <formats>')
}
const target = join(ROOT, 'public/previews')
const work = mkdtempSync(join(tmpdir(), 'previews-'))
rmSync(target, { recursive: true, force: true })
mkdirSync(target)

for (const language of ['de', 'en'] as const) {
  const text = readFileSync(
    join(ROOT, `testdata/sample/${language}.json`),
    'utf8'
  )
  const parsed = parseResume(text)
  if (!parsed.ok) {
    throw new Error(`the sample is not a resume: ${language}`)
  }
  for (const template of TEMPLATE_IDS) {
    const name = `${language}-t${template}`
    const resume = { ...parsed.resume, selectedTemplate: template }
    writeCase(join(work, name), resume, language)
    const pdf = join(work, `${name}.pdf`)
    execFileSync(program, [
      ...['--source', join(work, name, 'main.tex'), '--output', pdf],
      ...['--bundle', bundle, '--formats', formats]
    ])
    const image = join(work, name, 'page')
    execFileSync('pdftoppm', [
      ...['-png', '-singlefile', '-scale-to-x', '1200', '-scale-to-y', '-1'],
      ...[pdf, image]
    ])
    execFileSync('convert', [
      `${image}.png`,
      ...['-resize', '400x', '-strip', '-quality', '75'],
      join(target, `${name}.webp`)
    ])
    console.log(name)
  }
}
rmSync(work, { recursive: true })
