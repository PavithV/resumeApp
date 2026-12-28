import { readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { expect, test } from 'vitest'
import licenses from '../public/licenses.json'
import parts from '../licenses/parts.json'
import texFiles from '../tex/licenses.json'
import { GROUPS } from '../src/features/licenses'
import { TEMPLATE_IDS } from '../src/core/templates'
import { npmParts, texParts, unknownLibraries } from './licenses'

const TEMPLATES = join(import.meta.dirname, '../public/templates')

/** The part of a font file name before the style is the family */
const LICENSES = new Map(
  parts.fonts.map(({ files, texts }) => [files, basename(texts[0] ?? '')])
)

test('the license of every font is next to it', () => {
  const missing = readdirSync(TEMPLATES).flatMap((template) => {
    const all = readdirSync(join(TEMPLATES, template), { recursive: true })
    const files = new Set(all.map(String))
    return [...files]
      .filter((file) => /\.[ot]tf$/.test(file))
      .filter((file) => {
        const family = /fonts\/([^-.]+)/.exec(file)?.[1] ?? ''
        const license = LICENSES.get(family)
        return !license || !files.has(`fonts/${license}`)
      })
      .map((file) => `${template}/${file}`)
  })
  expect(missing).toEqual([])
})

test('the app shows a text for every part', () => {
  const all = GROUPS.flatMap((group) => licenses.groups[group])
  expect(all.length).toBeGreaterThan(300)
  expect(
    all
      .filter(({ license }) => license !== 'Public Domain')
      .filter(
        ({ license, texts }) =>
          !license ||
          !texts.length ||
          texts.some((text) => !licenses.texts[text])
      )
  ).toEqual([])
})

test('names are unique within a group, the page tells them apart by name', () => {
  for (const group of GROUPS) {
    const names = licenses.groups[group].map((part) =>
      [part.name, 'version' in part ? part.version : '', part.license].join(' ')
    )
    expect(new Set(names).size).toBe(names.length)
  }
})

// The Rust packages are compared in the CI job that has them, with
// `npm run licenses -- check`
test('the list matches the npm and TeX packages', () => {
  const names = (list: { name: string }[]) =>
    list.map(({ name }) => name).sort()
  expect(names(licenses.groups.web)).toEqual(names(npmParts()))
  expect(names(licenses.groups.tex)).toEqual(names(texParts()))
  const shown = new Set(names(licenses.groups.tex))
  for (const { source } of Object.values(texFiles)) {
    expect(shown).toContain(source)
  }
})

// Version 2 of the GPL alone does not go together with version 3, the license
// of this app. An entry with "confirm" is still a guess.
test('every license fits the GPL 3 and is confirmed', () => {
  const all = GROUPS.flatMap((group) => licenses.groups[group])
  expect(
    all.filter(({ license }) =>
      /GPL-2\.0(?!-or-later|\+)|CPL|EPL|-NC|SSPL|CDDL/.test(license)
    )
  ).toEqual([])
  expect(
    Object.entries(texFiles).filter(([, entry]) => 'confirm' in entry)
  ).toEqual([])
})

test('every template is listed', () => {
  const listed = parts.templates.flatMap(({ name }) =>
    [...name.matchAll(/(?:^|, )(\d+) /g)].map((match) => Number(match[1]))
  )
  expect(listed.sort((a, b) => a - b)).toEqual(
    [...TEMPLATE_IDS].sort((a, b) => a - b)
  )
})

test('reports Gradle libraries that are not listed', () => {
  expect(
    unknownLibraries(
      'androidx.core:core:1.19.1\norg.example:unknown:1.0\n\nBUILD SUCCESSFUL\n'
    )
  ).toEqual(['org.example:unknown:1.0'])
})
