import { isList, isRecord, RESUME_FIELDS, type Shape } from './fields'
import { hasContent } from './sanitize'

/** Not content: what CVset or other programs need to know about the file */
const SETTINGS = ['$schema', 'meta', 'headings', 'sections', 'selectedTemplate']

/**
 * What a resume from another program contains, but no template prints. The
 * paths have no numbers, for example work.summary.
 */
export function unusedFields(resume: object): string[] {
  const found = new Set<string>()
  const visit = (value: unknown, shape: Shape, path: string) => {
    if (typeof shape === 'string') {
      return
    }
    if (isList(shape)) {
      for (const item of Array.isArray(value) ? (value as unknown[]) : []) {
        visit(item, shape[0], path)
      }
    } else if (isRecord(value)) {
      for (const [key, item] of Object.entries(value)) {
        const inner = path ? `${path}.${key}` : key
        // Not shape[key], which also finds "constructor"
        const known = Object.entries(shape).find(([name]) => name === key)
        if (known) {
          visit(item, known[1], inner)
        } else if (hasContent(item)) {
          found.add(inner)
        }
      }
    }
  }
  visit(resume, RESUME_FIELDS, '')
  return [...found].filter(
    (path) => !SETTINGS.includes(path.split('.')[0] ?? '')
  )
}
