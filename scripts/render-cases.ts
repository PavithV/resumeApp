import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { allCases, CASES_DIR, writeCase } from './cases'

rmSync(CASES_DIR, { recursive: true, force: true })

for (const { name, resume, language } of allCases()) {
  writeCase(join(CASES_DIR, name), resume, language)
  console.log(name)
}
