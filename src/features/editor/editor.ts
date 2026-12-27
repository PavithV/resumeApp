import type { ResumeCheck } from '../../core/check'
import type { SectionId } from '../../core/section-order'
import type { FormValues, Language } from '../../core/types'
import type { Texts } from '../../i18n'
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
