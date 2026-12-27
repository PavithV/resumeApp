import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parseResume } from '../src/core/sanitize'
import { TEMPLATE_IDS } from '../src/core/templates'
import type { FormValues, Language } from '../src/core/types'

export const ROOT = join(import.meta.dirname, '..')
/** One folder per case with main.tex and the files it needs */
export const CASES_DIR = join(ROOT, 'build/test-assets/cases')

export interface Case {
  name: string
  template: number
  language: Language
  resume: FormValues
}

/** Every invented resume with every template, one folder per language */
export function allCases(): Case[] {
  const languages: Language[] = ['de', 'en']
  return languages.flatMap((language) => {
    const folder = join(ROOT, 'testdata/resumes', language)
    return readdirSync(folder)
      .filter((file) => file.endsWith('.json'))
      .flatMap((file) => {
        const resume = parseResume(readFileSync(join(folder, file), 'utf8'))
        if (!resume) {
          throw new Error(`${file} is not a resume`)
        }
        return TEMPLATE_IDS.map((template) => ({
          name: `${basename(file, '.json')}-t${template}`,
          template,
          language,
          resume: { ...resume, selectedTemplate: template }
        }))
      })
  })
}
