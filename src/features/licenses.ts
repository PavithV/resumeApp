/** The file public/licenses.json, written by scripts/licenses.ts */
export type Part = {
  name: string
  version?: string
  license: string
  url?: string
  /** copyright, when it is not in the text */
  notice?: string
  /** numbers in the list of texts, which many parts share */
  texts: number[]
}

export const GROUPS = [
  'app',
  'templates',
  'fonts',
  'compiler',
  'rust',
  'tex',
  'android',
  'web'
] as const
export type Group = (typeof GROUPS)[number]

export type Licenses = { groups: Record<Group, Part[]>; texts: string[] }
