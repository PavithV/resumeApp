import {
  isList,
  isRecord,
  mapFields,
  MAX_LENGTH,
  MAX_TOTAL_LENGTH,
  RESUME_FIELDS,
  type Shape
} from './fields'
import { DEFAULT_SECTIONS, normalizeResume } from './sanitize'
import type { FormValues } from './types'

/** More than any resume needs. Larger files would only block the app. */
export const MAX_JSON_LENGTH = 2 * 1024 * 1024
const MAX_DEPTH = 32

export type ParseResult =
  | { ok: true; resume: FormValues }
  | { ok: false; code: 'too_large' | 'not_json' | 'not_a_resume' }
  /** fields: paths such as work.0.highlights */
  | { ok: false; code: 'wrong_type' | 'too_long'; fields: string[] }

/**
 * Reads a resume from outside the app. Fields the app does not know are kept,
 * so that an export does not lose them.
 */
export function parseResume(text: string): ParseResult {
  if (text.length > MAX_JSON_LENGTH) {
    return { ok: false, code: 'too_large' }
  }

  let value: unknown
  try {
    // Some editors put a byte order mark in front
    value = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, code: 'not_json' }
  }

  const read = readResume(value)
  if (!read.ok) {
    return read
  }

  const fields: string[] = []
  let total = 0
  mapFields(read.resume, RESUME_FIELDS, (text, kind, path) => {
    total += text.length
    if (text.length > MAX_LENGTH[kind]) {
      fields.push(path)
    }
    return text
  })
  if (fields.length) {
    return { ok: false, code: 'too_long', fields }
  }
  if (total > MAX_TOTAL_LENGTH) {
    return { ok: false, code: 'too_large' }
  }
  return { ok: true, resume: normalizeResume(read.resume) }
}

/**
 * Checks only the types. This is enough for resumes the app stored itself:
 * a text that got too long must not lock the user out of the resume, and
 * normalizeResume would fill in again what the user has cleared.
 */
export function readResume(value: unknown): ParseResult {
  if (!isRecord(value) || isDeeperThan(value, MAX_DEPTH)) {
    return { ok: false, code: 'not_a_resume' }
  }

  const fields: string[] = []
  const checked = check(value, RESUME_FIELDS, '', fields) as Partial<FormValues>
  // JSON.parse may return anything here, whatever the type says
  const sections = (checked.sections ?? undefined) as unknown
  if (sections !== undefined && !Array.isArray(sections)) {
    fields.push('sections')
  }
  if (fields.length) {
    return { ok: false, code: 'wrong_type', fields }
  }

  // Older versions of resumake.io also stored sections that are none, and a
  // section that is listed twice would be printed twice
  const chosen = (sections as FormValues['sections'] | undefined)?.filter(
    (section, i, all) =>
      DEFAULT_SECTIONS.includes(section) && all.indexOf(section) === i
  )
  const { selectedTemplate } = checked
  return {
    ok: true,
    resume: {
      ...checked,
      headings: checked.headings ?? {},
      sections: chosen ?? DEFAULT_SECTIONS,
      selectedTemplate:
        typeof selectedTemplate === 'number' ? selectedTemplate : 10
    }
  }
}

/**
 * Drops null, which many programs write for an empty field, and turns numbers
 * into text, for example a grade. Other wrong types are reported.
 */
function check(
  value: unknown,
  shape: Shape,
  path: string,
  wrong: string[]
): unknown {
  const inner = (item: unknown, itemShape: Shape, key: string | number) =>
    check(item, itemShape, path ? `${path}.${key}` : `${key}`, wrong)

  if (value === null || value === undefined) {
    return undefined
  }
  if (typeof shape === 'string') {
    if (typeof value === 'string' || typeof value === 'number') {
      return `${value}`
    }
  } else if (isList(shape)) {
    if (Array.isArray(value)) {
      return value
        .map((item, i) => inner(item, shape[0], i))
        .filter((item) => item !== undefined)
    }
  } else if (isRecord(value)) {
    const result = { ...value }
    for (const [key, itemShape] of Object.entries(shape)) {
      const item = inner(value[key], itemShape, key)
      if (item === undefined) {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete result[key]
      } else {
        result[key] = item
      }
    }
    return result
  }
  wrong.push(path)
  return undefined
}

function isDeeperThan(value: unknown, depth: number): boolean {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  return (
    depth === 0 ||
    Object.values(value).some((item) => isDeeperThan(item, depth - 1))
  )
}
