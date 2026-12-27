import type { ResumeCheck } from '../../core/check'
import { DEFAULT_SECTIONS } from '../../core/sanitize'
import type { SectionId } from '../../core/section-order'
import type { FormValues, Language } from '../../core/types'
import type { Texts } from '../../i18n'
import type { Route } from '../route'
import { getList, getText } from './edit'
import { fieldsOf, pathOf } from './form'

/** What the parts of the editor need to show and change the resume */
export type Editor = {
  id: string
  resume: FormValues
  /** of the PDF */
  language: Language
  check: ResumeCheck
  change: (change: (resume: FormValues) => FormValues) => void
  /** Removes an item of a list and offers to bring it back */
  remove: (path: string, index: number, name: string) => void
}

const isBelow = (path: string, field: string) =>
  field === path || field.startsWith(`${path}.`)

/** Whether something below the path is too long or cannot be printed */
export function needsAttention(check: ResumeCheck, path: string) {
  return (
    check.tooLong.some((field) => isBelow(path, field)) ||
    check.unsupported.some(({ field }) => isBelow(path, field))
  )
}

export function unsupportedIn(check: ResumeCheck, path: string): string[] {
  const characters = check.unsupported
    .filter(({ field }) => isBelow(path, field))
    .flatMap((item) => item.characters)
  return [...new Set(characters)]
}

/** The texts that describe an entry in a list, the most important one first */
export function describeEntry(
  resume: FormValues,
  section: SectionId,
  entry: number,
  texts: Texts
): { name: string; details: string } {
  const all = fieldsOf(section).flatMap((field) => {
    const path = pathOf(field, entry)
    return [getText(resume, path), ...getList(resume, path)]
      .filter((text): text is string => typeof text === 'string')
      .map((text) => text.trim())
      .filter(Boolean)
  })
  const [name, details = ''] = all
  return {
    name: name ?? texts.blankEntry,
    details: name ? details : texts.blankEntryHint
  }
}

/** Names a field such as work.0.highlights.1 the way the editor does */
export function describeField(
  resume: FormValues,
  path: string,
  texts: Texts
): string {
  const [root = '', ...rest] = path.split('.')
  const isHeading = root === 'headings'
  const id = isHeading ? rest[0] : root === 'basics' ? 'profile' : root
  const section = DEFAULT_SECTIONS.find((name) => name === id)
  if (!section) {
    return path
  }
  const names = [texts.sections[section]]
  if (isHeading) {
    names.push(texts.heading)
  } else {
    if (section !== 'profile') {
      names.push(
        describeEntry(resume, section, Number(rest.shift()), texts).name
      )
    }
    const field = rest.filter((key) => !/^\d+$/.test(key)).join('.')
    const labels: Record<string, string> = texts.fields
    names.push(labels[`${section}.${field}`] ?? field)
  }
  return names.join(' › ')
}

/** The screen of the editor where the field can be changed */
export function routeTo(id: string, path: string): Route {
  const [root, second] = path.split('.')
  const name = root === 'headings' ? second : root
  const section = DEFAULT_SECTIONS.find((other) => other === name) ?? 'profile'
  return root === 'headings' || section === 'profile'
    ? { screen: 'edit', id, section }
    : { screen: 'edit', id, section, entry: Number(second) }
}
