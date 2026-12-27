import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import getTemplateData from '../src/core/templates'
import { allCases, CASES_DIR, ROOT } from './cases'

rmSync(CASES_DIR, { recursive: true, force: true })

for (const { name, resume, language } of allCases()) {
  const { texDoc, opts } = getTemplateData(resume, language)
  const folder = join(CASES_DIR, name)
  mkdirSync(join(folder, 'fonts'), { recursive: true })
  writeFileSync(join(folder, 'main.tex'), texDoc)
  for (const file of opts.inputs ?? []) {
    cpSync(join(ROOT, 'public', file), join(folder, basename(file)))
  }
  for (const file of opts.fonts ?? []) {
    cpSync(join(ROOT, 'public', file), join(folder, 'fonts', basename(file)))
  }
  console.log(name)
}
