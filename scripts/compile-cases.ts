/**
 * Compiles every rendered case with the compiler built for this computer:
 * npm run cases:compile -- <program> <bundle> <formats> <output folder>
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { allCases, CASES_DIR } from './cases'

const [program, bundle, formats, output] = process.argv.slice(2)
if (!program || !bundle || !formats || !output) {
  throw new Error('usage: <program> <bundle> <formats> <output folder>')
}
mkdirSync(output, { recursive: true })

for (const { name } of allCases()) {
  const target = join(output, name)
  // A failed run must not leave the PDF of an earlier one
  rmSync(`${target}.pdf`, { force: true })
  const args = {
    '--source': join(CASES_DIR, name, 'main.tex'),
    '--bundle': bundle,
    '--formats': formats,
    '--output': `${target}.pdf`,
    '--log': `${target}.log`,
    '--trace': `${target}.files`
  }
  const run = spawnSync(program, Object.entries(args).flat(), {
    encoding: 'utf8',
    timeout: 60_000
  })
  if (run.status === 0) {
    console.log(name, run.stdout.trim())
  } else {
    console.error(name, 'failed with', run.status ?? run.signal, run.stderr)
    process.exitCode = 1
  }
}
