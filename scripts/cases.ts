import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parseResume } from '../src/core/sanitize'
import { TEMPLATE_IDS } from '../src/core/templates'
import type { FormValues } from '../src/core/types'

export const ROOT = join(import.meta.dirname, '..')
/** One folder per case with main.tex and the files it needs */
export const CASES_DIR = join(ROOT, 'build/test-assets/cases')

export interface Case {
  name: string
  resume: FormValues
}

/** Every invented resume with every template */
export function allCases(): Case[] {
  const folder = join(ROOT, 'testdata/resumes')
  return readdirSync(folder)
    .filter((file) => file.endsWith('.json'))
    .flatMap((file) => {
      const resume = parseResume(readFileSync(join(folder, file), 'utf8'))
      if (!resume) {
        throw new Error(`${file} is not a resume`)
      }
      return TEMPLATE_IDS.map((id) => ({
        name: `${basename(file, '.json')}-t${id}`,
        resume: { ...resume, selectedTemplate: id }
      }))
    })
}
