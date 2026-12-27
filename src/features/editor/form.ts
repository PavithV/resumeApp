import { isList, RESUME_FIELDS, type Shape } from '../../core/fields'
import type { SectionId } from '../../core/section-order'

/** What the user can fill in, in the order of the form */
export const FORM = {
  profile: ['name', 'email', 'phone', 'location.address', 'website'],
  education: [
    'institution',
    'location',
    'studyType',
    'area',
    'startDate',
    'endDate',
    'score'
  ],
  work: ['name', 'position', 'location', 'startDate', 'endDate', 'highlights'],
  skills: ['name', 'keywords'],
  projects: [
    'name',
    'startDate',
    'endDate',
    'url',
    'description',
    'highlights',
    'keywords'
  ],
  awards: ['title', 'date', 'awarder', 'summary']
} as const satisfies Record<SectionId, readonly string[]>

/** Such as work.name */
export type FieldName = {
  [S in SectionId]: `${S}.${(typeof FORM)[S][number]}`
}[SectionId]

export function fieldsOf(section: SectionId): FieldName[] {
  return FORM[section].map((field) => `${section}.${field}` as FieldName)
}

/** Where a field is in the resume, for example work.0.name */
export function pathOf(field: FieldName, entry: number): string {
  const [section = '', ...rest] = field.split('.')
  return [
    ...(section === 'profile' ? ['basics'] : [section, entry]),
    ...rest
  ].join('.')
}

/** Everything below this path belongs to the section */
export function rootOf(section: SectionId) {
  return section === 'profile' ? 'basics' : section
}

/**
 * - line, address, link: an input
 * - text: several lines
 * - lines: a list of short texts, one in each line of the same input
 * - texts: a list of long texts with an input for each
 */
export type InputKind = 'line' | 'address' | 'link' | 'text' | 'lines' | 'texts'

export function kindOf(path: string): InputKind {
  let shape: Shape | undefined = RESUME_FIELDS
  for (const key of path.split('.')) {
    shape =
      shape === undefined || typeof shape === 'string'
        ? undefined
        : isList(shape)
          ? shape[0]
          : shape[key]
  }
  if (typeof shape === 'string') {
    return shape
  }
  if (shape && isList(shape)) {
    return shape[0] === 'text' ? 'texts' : 'lines'
  }
  throw new Error(`${path} is not a field`)
}
