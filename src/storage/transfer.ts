import { isRecord } from '../core/fields'
import { parseResume, type ParseResult } from '../core/parse'
import type { FormValues, Language } from '../core/types'
import { unusedFields } from '../core/unused'
import type { ResumeDocument } from './document'

/**
 * Resumes as files outside the app, in the format of the CVset web app: JSON
 * Resume with a few fields more. The language of the PDF is a setting of the
 * web app and not in its files, so it goes into `meta`, where JSON Resume
 * allows it.
 */
export type ImportResult =
  | {
      ok: true
      title: string
      language: Language | undefined
      resume: FormValues
      /** what the file contains, but the PDF will not, see unusedFields */
      unused: string[]
    }
  | Extract<ParseResult, { ok: false }>

/** At least one of them is in every resume, even in an empty one of CVset */
const RESUME_KEYS = [
  'basics',
  'work',
  'volunteer',
  'education',
  'awards',
  'certificates',
  'publications',
  'skills',
  'languages',
  'interests',
  'references',
  'projects',
  'selectedTemplate'
]
const MAX_TITLE_LENGTH = 100

export function importResume(name: string, text: string): ImportResult {
  const parsed = parseResume(text)
  if (!parsed.ok) {
    return parsed
  }
  // parseResume adds selectedTemplate, so the text itself has to be asked
  const keys = Object.keys(JSON.parse(text.replace(/^\uFEFF/, '')) as object)
  if (!RESUME_KEYS.some((key) => keys.includes(key))) {
    return { ok: false, code: 'not_a_resume' }
  }

  const { resume } = parsed
  const { meta } = resume as { meta?: unknown }
  const language = isRecord(meta) ? meta.language : undefined
  return {
    ok: true,
    title: name
      .replace(/\.json$/i, '')
      .trim()
      .slice(0, MAX_TITLE_LENGTH),
    language: language === 'de' || language === 'en' ? language : undefined,
    resume,
    unused: unusedFields(resume)
  }
}

export function exportResume({ resume, language }: ResumeDocument): string {
  const { meta } = resume as { meta?: unknown }
  return `${JSON.stringify(
    {
      ...resume,
      ...(resume.basics && { basics: withoutReplacements(resume.basics) }),
      meta: { ...(isRecord(meta) ? meta : {}), language }
    },
    null,
    2
  )}\n`
}

/**
 * An import takes `url` and `city` when `website` and `address` are empty. A
 * field that the user has cleared would be filled in again.
 */
function withoutReplacements(basics: NonNullable<FormValues['basics']>) {
  const result = { ...basics }
  if (result.website === '') {
    delete result.url
  }
  if (result.location?.address === '') {
    const location = { ...result.location }
    delete location.city
    delete location.region
    result.location = location
  }
  return result
}

/** A name that every file system accepts */
export function fileName(
  title: string,
  untitled: string,
  extension: 'json' | 'pdf'
): string {
  const name = title
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    // Files that begin with a dot are hidden
    .replace(/^[. ]+|[. ]+$/g, '')
  // File systems allow 255 bytes, and an emoji has 4
  const short = Array.from(name).slice(0, 60).join('').trim()
  return `${short || untitled}.${extension}`
}
