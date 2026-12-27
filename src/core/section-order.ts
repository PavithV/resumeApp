import type { FormValues } from './types'

export type SectionId = FormValues['sections'][number]
/** The profile is the masthead with name and contact details, it stays on top */
export type MovableSection = Exclude<SectionId, 'profile'>

export const MOVABLE_SECTIONS: MovableSection[] = [
  'education',
  'work',
  'skills',
  'projects',
  'awards'
]

function isMovable(section: string): section is MovableSection {
  return (MOVABLE_SECTIONS as string[]).includes(section)
}

/**
 * The movable sections in the order they appear in the PDF. Sections left
 * out of `sections` are not rendered, so they are left out here as well.
 */
export function movableOrder(sections: readonly string[]): MovableSection[] {
  return sections.filter(isMovable)
}

/**
 * Swaps a section with its movable neighbour above (-1) or below (+1).
 * Everything else keeps its place, also the profile in the middle of an
 * imported file.
 */
export function moveSection(
  sections: readonly SectionId[],
  section: MovableSection,
  offset: -1 | 1
): SectionId[] {
  const order = movableOrder(sections)
  const from = order.indexOf(section)
  const neighbour = order[from + offset]

  if (from < 0 || !neighbour) {
    return [...sections]
  }
  return sections.map((entry) =>
    entry === section ? neighbour : entry === neighbour ? section : entry
  )
}

/** Prints a section again that an imported file has left out */
export function addSection(
  sections: readonly SectionId[],
  section: SectionId
): SectionId[] {
  const others = sections.filter((entry) => entry !== section)
  return section === 'profile' ? [section, ...others] : [...others, section]
}
