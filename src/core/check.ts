import type { UnsupportedCharacters } from './clean'
import {
  mapFields,
  MAX_LENGTH,
  MAX_TOTAL_LENGTH,
  RESUME_FIELDS
} from './fields'
import { hasContent, sanitize } from './sanitize'
import type { FormValues } from './types'

export type ResumeCheck = {
  /** the PDF would be empty */
  blank: boolean
  /** characters in all fields together, see MAX_TOTAL_LENGTH */
  length: number
  /** paths of the fields that are longer than allowed */
  tooLong: string[]
  /** what the chosen template cannot print */
  unsupported: UnsupportedCharacters[]
}

export function checkLength(
  resume: FormValues
): Pick<ResumeCheck, 'length' | 'tooLong'> {
  const tooLong: string[] = []
  let length = 0
  mapFields(resume, RESUME_FIELDS, (text, kind, path) => {
    length += text.length
    if (text.length > MAX_LENGTH[kind]) {
      tooLong.push(path)
    }
    return text
  })
  return { length, tooLong }
}

/** Everything the user should know before a PDF is made */
export function checkResume(values: FormValues): ResumeCheck {
  const { resume, unsupported } = sanitize(values)
  return {
    ...checkLength(values),
    unsupported,
    blank: !resume.sections.some((section) =>
      hasContent(resume[section === 'profile' ? 'basics' : section])
    )
  }
}

/** Whether there cannot be a PDF at all until the user changes something */
export function isBlocked({ blank, tooLong, length }: ResumeCheck) {
  return blank || tooLong.length > 0 || length > MAX_TOTAL_LENGTH
}
