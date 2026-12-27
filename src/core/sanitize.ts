import {
  cleanResume,
  type UnsupportedCharacters,
  type UserInput
} from './clean'
import { escapeLink, escapeText, escapeVerbatim } from './escape'
import { mapFields, RESUME_FIELDS, type FieldKind } from './fields'
import { supports } from './templates/characters'
import type { Basics, FormValues, Work } from './types'

export const DEFAULT_SECTIONS: FormValues['sections'] = [
  'profile',
  'education',
  'work',
  'skills',
  'projects',
  'awards'
]

/**
 * JSON Resume stores the website as `url` and the place as `location.city`
 * and `region`, but the form and templates read `website` and
 * `location.address`. The fields are moved, not copied, so that a value the
 * user later clears in the form is not filled in again.
 */
function normalizeBasics({ url, ...rest }: Basics): Basics {
  const basics: Basics = rest
  if (url && !basics.website) {
    basics.website = url
  } else if (url) {
    basics.url = url
  }

  if (basics.location && !basics.location.address) {
    const { city, region, ...place } = basics.location
    if (city || region) {
      const address = [city, region].filter(Boolean).join(', ')
      basics.location = { ...place, address }
    }
  }

  return basics
}

/**
 * Fills in the CVset-specific fields that plain JSON Resume files lack,
 * and migrates resumes created with older versions of resumake.io,
 * which stored the company of a work entry as `company` instead of
 * the JSON Resume standard `name`. Only parseResume calls this: done again
 * later, it would fill in what the user has cleared.
 */
export function normalizeResume<T extends Partial<FormValues>>(values: T): T {
  return {
    ...values,
    basics: values.basics && normalizeBasics(values.basics),
    headings: values.headings ?? {},
    sections: values.sections ?? DEFAULT_SECTIONS,
    work: values.work?.map(({ company, ...job }: Work) => ({
      ...job,
      name: job.name || company || ''
    }))
  }
}

export function hasContent(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(hasContent)
  }
  if (value && typeof value === 'object') {
    return Object.values(value).some(hasContent)
  }
  return Boolean(value)
}

// Templates skip a section only when its list is missing, not when it is empty
function nonBlank<T>(list?: T[]): T[] | undefined {
  const kept = list?.filter(hasContent)
  return kept?.length ? kept : undefined
}

function nonBlankText(list?: string[]): string[] | undefined {
  const kept = list?.filter(
    (text) => typeof text === 'string' && text.trim() !== ''
  )
  return kept?.length ? kept : undefined
}

// An empty highlights or keywords list would become an empty itemize, which
// is a LaTeX error ("missing \item"); templates skip the list when it is unset
function withoutBlankLists<
  T extends { highlights?: string[]; keywords?: string[] }
>(list?: T[]): T[] | undefined {
  return nonBlank(list)?.map((entry) => ({
    ...entry,
    ...('highlights' in entry && {
      highlights: nonBlankText(entry.highlights)
    }),
    ...('keywords' in entry && { keywords: nonBlankText(entry.keywords) })
  }))
}

const ESCAPE: Record<FieldKind, (text: string) => string> = {
  line: escapeText,
  text: escapeText,
  address: escapeVerbatim,
  link: escapeLink
}

/**
 * Turns a resume into what the templates insert into a LaTeX document. It
 * cleans and escapes all text the user entered and drops entries that are
 * blank. Fields that no template knows are left out, so no text gets into a
 * document without being escaped.
 *
 * unsupported lists what the fonts of the template cannot print.
 */
export function sanitize(values: FormValues): {
  resume: FormValues
  unsupported: UnsupportedCharacters[]
} {
  const { sections, selectedTemplate, ...entered } = values
  const { resume, unsupported } = cleanResume(entered, (character, field) =>
    supports(selectedTemplate, character, field)
  )
  const kept = {
    ...resume,
    education: nonBlank(resume.education),
    work: withoutBlankLists(resume.work),
    skills: withoutBlankLists(resume.skills),
    projects: withoutBlankLists(resume.projects),
    awards: nonBlank(resume.awards)
  }
  const escaped = mapFields(kept, RESUME_FIELDS, (text, kind) =>
    ESCAPE[kind](text)
  ) as UserInput

  return { resume: { ...escaped, sections, selectedTemplate }, unsupported }
}
