import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import { basename, join } from 'node:path'
import { parseResume } from '../src/core/parse'
import { RESUME_FIELDS, isList, type Shape } from '../src/core/fields'
import { DEFAULT_SECTIONS } from '../src/core/sanitize'
import getTemplateData, { TEMPLATE_IDS } from '../src/core/templates'
import { supports } from '../src/core/templates/characters'
import type { FormValues, Language } from '../src/core/types'

export const ROOT = join(import.meta.dirname, '..')
/** One folder per case with main.tex and the files it needs */
export const CASES_DIR = join(ROOT, 'build/test-assets/cases')

export interface Case {
  name: string
  template: number
  language: Language
  resume: FormValues
  /**
   * What the PDF has to contain, if that is not exactly what was entered. Null
   * if only the LaTeX log matters.
   */
  expected: FormValues | null
}

function readResume(path: string): FormValues {
  const parsed = parseResume(readFileSync(join(ROOT, path), 'utf8'))
  if (!parsed.ok) {
    throw new Error(`${path} is not a resume: ${parsed.code}`)
  }
  return parsed.resume
}

/** Every field with every character that the app allows there */
function everyCharacter(template: number): Case {
  const fill = (shape: Shape, path: string): unknown => {
    if (isList(shape)) {
      return [fill(shape[0], `${path}.0`)]
    }
    if (typeof shape !== 'string') {
      return Object.fromEntries(
        Object.entries(shape).map(([key, inner]) => [
          key,
          fill(inner, path ? `${path}.${key}` : key)
        ])
      )
    }
    const characters = Array.from({ length: 0xffff }, (_, code) =>
      String.fromCharCode(code)
    ).filter(
      // The app turns some letters into others with the same look
      (c) => c.trim() && c.normalize('NFC') === c && supports(template, c, path)
    )
    // In words, so that the lines can wrap
    return characters.map((c, i) => (i % 8 ? c : ` ${c}`)).join('')
  }
  const resume = {
    ...(fill(RESUME_FIELDS, '') as FormValues),
    sections: DEFAULT_SECTIONS,
    selectedTemplate: template
  }
  const name = `every-character-t${template}`
  return { name, template, language: 'de', resume, expected: null }
}

/** Every invented resume with every template, one folder per language */
export function allCases(): Case[] {
  return [...resumeCases(), ...TEMPLATE_IDS.map(everyCharacter)]
}

function resumeCases(): Case[] {
  const languages: Language[] = ['de', 'en']
  return languages.flatMap((language) => {
    const folder = `testdata/resumes/${language}`
    return readdirSync(join(ROOT, folder))
      .filter((file) => file.endsWith('.json'))
      .flatMap((file) => {
        const resume = readResume(`${folder}/${file}`)
        const cleaned = `testdata/expected/${file}`
        const expected = existsSync(join(ROOT, cleaned))
          ? readResume(cleaned)
          : resume
        return TEMPLATE_IDS.map((template) => ({
          name: `${basename(file, '.json')}-t${template}`,
          template,
          language,
          resume: { ...resume, selectedTemplate: template },
          expected
        }))
      })
  })
}

/** Writes main.tex and everything it needs into a folder, like the app does */
export function writeCase(
  folder: string,
  resume: FormValues,
  language: Language
) {
  const { texDoc, opts } = getTemplateData(resume, language)
  mkdirSync(join(folder, 'fonts'), { recursive: true })
  writeFileSync(join(folder, 'main.tex'), texDoc)
  for (const file of opts.inputs ?? []) {
    cpSync(join(ROOT, 'public', file), join(folder, basename(file)))
  }
  for (const file of opts.fonts ?? []) {
    cpSync(join(ROOT, 'public', file), join(folder, 'fonts', basename(file)))
  }
}
