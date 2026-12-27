/**
 * Checks PDFs with Poppler, all cases or only one:
 * npm run cases:check -- <folder> [case]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { allCases } from './cases'
import { missingTexts } from './pdf-text'

const [folder, only] = process.argv.slice(2)
if (!folder) {
  throw new Error('usage: <folder with PDFs>')
}

const poppler = (tool: string, ...args: string[]) =>
  execFileSync(tool, args, { encoding: 'utf8' })

function problems(name: string, resume: object): string[] {
  const pdf = join(folder ?? '', `${name}.pdf`)
  if (!existsSync(pdf)) {
    return ['PDF is missing']
  }
  const found: string[] = []

  for (const text of missingTexts(resume, poppler('pdftotext', pdf, '-'))) {
    found.push(`text is missing: ${text}`)
  }

  const info = poppler('pdfinfo', pdf)
  if (!/Page size:.*\(A4\)/.test(info)) {
    found.push('page size is not A4')
  }
  const pages = Number(/Pages:\s+(\d+)/.exec(info)?.[1])
  const expectedPages = name.startsWith('lang-') ? [2, 3, 4] : [1]
  if (!expectedPages.includes(pages)) {
    found.push(`has ${pages} pages`)
  }

  // Columns: name, type, encoding, emb, sub, uni, object ID
  const fonts = poppler('pdffonts', pdf).trim().split('\n').slice(2)
  const embedded = /\s(yes|no)\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/
  if (!fonts.length || fonts.some((f) => embedded.exec(f)?.[1] !== 'yes')) {
    found.push('a font is not embedded')
  }

  const log = join(folder ?? '', `${name}.log`)
  if (!existsSync(log)) {
    found.push('log is missing')
  } else if (readFileSync(log, 'latin1').includes('Missing character:')) {
    found.push('the log reports missing characters')
  }
  return found
}

const cases = allCases().filter(({ name }) => !only || name === only)
if (!cases.length) {
  throw new Error(`unknown case ${only ?? ''}`)
}
for (const { name, resume } of cases) {
  const found = problems(name, resume)
  console.log(found.length ? `FAIL ${name}` : `ok   ${name}`)
  for (const problem of found) {
    console.log(`     ${problem}`)
    process.exitCode = 1
  }
}
