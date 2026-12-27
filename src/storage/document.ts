import { isRecord } from '../core/fields'
import { readResume } from '../core/parse'
import { DEFAULT_SECTIONS } from '../core/sanitize'
import type { FormValues, Language } from '../core/types'

/** Goes up when older versions of the app could not read the files any more */
export const SCHEMA_VERSION = 1

/** A resume with everything the app has to know about it */
export type ResumeDocument = {
  /** also the name of the file */
  id: string
  title: string
  /** of the PDF, not of the app */
  language: Language
  /** ISO 8601 in UTC, like updatedAt */
  createdAt: string
  updatedAt: string
  resume: FormValues
}

export type ReadResult =
  | { ok: true; document: ResumeDocument }
  | { ok: false; code: 'damaged' | 'newer_version' }

export function newDocument(
  title: string,
  language: Language,
  resume: FormValues = {
    headings: {},
    sections: DEFAULT_SECTIONS,
    selectedTemplate: 10
  }
): ResumeDocument {
  const now = new Date().toISOString()
  return {
    id: newId(),
    title,
    language,
    createdAt: now,
    updatedAt: now,
    resume
  }
}

// crypto.randomUUID needs Chrome 92
function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')
}

/** The ID is only the name of the file, so that the two cannot differ */
export function writeDocument(document: ResumeDocument): string {
  const { title, language, createdAt, updatedAt, resume } = document
  return JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    title,
    language,
    createdAt,
    updatedAt,
    resume
  })
}

export function readDocument(id: string, text: string): ReadResult {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return { ok: false, code: 'damaged' }
  }
  if (!isRecord(value) || typeof value.schemaVersion !== 'number') {
    return { ok: false, code: 'damaged' }
  }
  if (value.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, code: 'newer_version' }
  }

  const { title, language, createdAt, updatedAt } = value
  const read = readResume(value.resume)
  if (
    !read.ok ||
    typeof title !== 'string' ||
    (language !== 'de' && language !== 'en') ||
    !isDate(createdAt) ||
    !isDate(updatedAt)
  ) {
    return { ok: false, code: 'damaged' }
  }
  return {
    ok: true,
    document: {
      id,
      title,
      language,
      createdAt,
      updatedAt,
      resume: read.resume
    }
  }
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

/** The first of "Title", "Title 2", "Title 3" that is not taken */
export function freeTitle(title: string, taken: string[]): string {
  return firstFree((n) => (n === 1 ? title : `${title} ${n}`), taken)
}

/**
 * "Title (Copy)", and for a copy of that "Title (Copy 2)". The language of the
 * app may have changed since the first copy.
 */
export function copyTitle(
  title: string,
  taken: string[],
  copy: string
): string {
  const original = title.replace(/ ?\((?:Kopie|Copy)(?: \d+)?\)$/, '')
  return firstFree(
    (n) => `${original} (${copy}${n === 1 ? '' : ` ${n}`})`.trim(),
    taken
  )
}

function firstFree(name: (n: number) => string, taken: string[]) {
  let n = 1
  while (taken.includes(name(n))) {
    n++
  }
  return name(n)
}
