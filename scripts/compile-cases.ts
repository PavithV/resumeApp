/**
 * Compiles every rendered case with the compiler built for this computer:
 * npm run cases:compile -- <program> <bundle> <formats> <output folder>
 */
import { execFile } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { allCases, CASES_DIR } from './cases'

const [program, bundle, formats, output] = process.argv.slice(2)
if (!program || !bundle || !formats || !output) {
  throw new Error('usage: <program> <bundle> <formats> <output folder>')
}
mkdirSync(output, { recursive: true })

async function compile(name: string) {
  const target = join(output ?? '', name)
  // A failed run must not leave the PDF of an earlier one
  rmSync(`${target}.pdf`, { force: true })
  const args = {
    '--source': join(CASES_DIR, name, 'main.tex'),
    '--bundle': bundle ?? '',
    '--formats': formats ?? '',
    '--output': `${target}.pdf`,
    '--log': `${target}.log`,
    '--trace': `${target}.files`
  }
  try {
    const { stdout } = await promisify(execFile)(
      program ?? '',
      Object.entries(args).flat(),
      { timeout: 60_000 }
    )
    console.log(name, stdout.trim())
  } catch (error) {
    // The program explains the problem itself, the rest is only the command
    const { stderr, message } = error as Error & { stderr?: string }
    console.error(name, 'failed:', stderr?.trim() || message)
    process.exitCode = 1
  }
}

const names = allCases().map(({ name }) => name)
// The first run may have to write the format, the others wait for it
const first = names.shift()
if (first) {
  await compile(first)
}
await Promise.all(
  Array.from({ length: availableParallelism() }, async () => {
    for (let name = names.shift(); name; name = names.shift()) {
      await compile(name)
    }
  })
)
