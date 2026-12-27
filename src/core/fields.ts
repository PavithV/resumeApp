/**
 * What the app reads from a resume. Everything that checks or cleans user
 * input walks through this description, so no field can be forgotten.
 */

/**
 * - line: one line of text
 * - text: may have several paragraphs
 * - address: printed exactly as typed, for example a phone number
 * - link: like address, and clickable, for example a website or an email
 */
export type FieldKind = 'line' | 'text' | 'address' | 'link'

export type Shape = FieldKind | readonly [Shape] | { [key: string]: Shape }

export const RESUME_FIELDS = {
  basics: {
    name: 'line',
    email: 'link',
    phone: 'address',
    website: 'link',
    location: { address: 'line', city: 'line', region: 'line' },
    // The name of `website` in JSON Resume
    url: 'link'
  },
  education: [
    {
      institution: 'line',
      location: 'line',
      studyType: 'line',
      area: 'line',
      score: 'line',
      startDate: 'line',
      endDate: 'line'
    }
  ],
  work: [
    {
      name: 'line',
      // The old name of `name`
      company: 'line',
      position: 'line',
      location: 'line',
      startDate: 'line',
      endDate: 'line',
      highlights: ['text']
    }
  ],
  skills: [{ name: 'line', keywords: ['line'] }],
  projects: [
    {
      name: 'line',
      description: 'text',
      startDate: 'line',
      endDate: 'line',
      highlights: ['text'],
      keywords: ['line'],
      url: 'link'
    }
  ],
  awards: [{ title: 'line', date: 'line', awarder: 'line', summary: 'text' }],
  headings: {
    education: 'line',
    work: 'line',
    skills: 'line',
    projects: 'line',
    awards: 'line'
  }
} as const satisfies Shape

/**
 * Far more than a resume needs. Without limits a pasted book would keep the
 * compiler busy until it is stopped.
 */
export const MAX_LENGTH: Record<FieldKind, number> = {
  line: 500,
  text: 5000,
  address: 200,
  link: 2000
}
export const MAX_TOTAL_LENGTH = 100_000

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Replaces every text the shape knows and leaves out everything else */
export function mapFields(
  value: unknown,
  shape: Shape,
  change: (text: string, kind: FieldKind, path: string) => string,
  path = ''
): unknown {
  const at = (key: string | number) => (path ? `${path}.${key}` : `${key}`)

  if (typeof shape === 'string') {
    return typeof value === 'string' ? change(value, shape, path) : undefined
  }
  if (isList(shape)) {
    return Array.isArray(value)
      ? value.map((item, i) => mapFields(item, shape[0], change, at(i)))
      : undefined
  }
  if (!isRecord(value)) {
    return undefined
  }
  const result: Record<string, unknown> = {}
  for (const [key, inner] of Object.entries(shape)) {
    if (value[key] !== undefined) {
      result[key] = mapFields(value[key], inner, change, at(key))
    }
  }
  return result
}

// Array.isArray does not recognize readonly arrays
export function isList(shape: Shape): shape is readonly [Shape] {
  return Array.isArray(shape)
}
