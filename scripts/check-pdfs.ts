/**
 * Checks PDFs with Poppler, all cases or only one:
 * npm run cases:check -- <folder> [case]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LABELS } from '../src/core/templates/language'
import { allCases, type Case } from './cases'
import {
  labelTexts,
  linkProblems,
  missingTexts,
  userTexts,
  wordsOffPage
} from './pdf-text'

const [folder, only] = process.argv.slice(2)
if (!folder) {
  throw new Error('usage: <folder with PDFs>')
}

const poppler = (tool: string, ...args: string[]) =>
  execFileSync(tool, args, { encoding: 'utf8' })

function problems({ name, template, language, resume }: Case): string[] {
  const pdf = join(folder ?? '', `${name}.pdf`)
  if (!existsSync(pdf)) {
    return ['PDF is missing']
  }
  const found: string[] = []

  const texts = [...userTexts(resume), ...labelTexts(resume, LABELS[language])]
  // In the order TeX wrote it, because columns side by side get mixed otherwise
  const pdfText = poppler('pdftotext', '-raw', pdf, '-')
  for (const { field, text } of missingTexts(texts, pdfText, template)) {
    found.push(`${field} is missing: ${text}`)
  }
  for (const word of wordsOffPage(poppler('pdftotext', '-bbox', pdf, '-'))) {
    found.push(`text leaves the page: ${word}`)
  }
  found.push(...linkProblems(resume, poppler('pdfinfo', '-url', pdf)))

  const info = poppler('pdfinfo', pdf)
  if (!/Page size:.*\(A4\)/.test(info)) {
    found.push('page size is not A4')
  }
  const pages = Number(/Pages:\s+(\d+)/.exec(info)?.[1])
  // The wide margins of template 7 leave no room for the long name on one page
  const expectedPages = name.startsWith('lang-')
    ? [2, 3, 4]
    : [name === 'english-t7' ? 2 : 1]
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
for (const testCase of cases) {
  const found = problems(testCase)
  console.log(`${found.length ? 'FAIL' : 'ok  '} ${testCase.name}`)
  for (const problem of found) {
    console.log(`     ${problem}`)
    process.exitCode = 1
  }
}
