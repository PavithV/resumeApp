import type { FormValues, Generator } from '../types'
import type { Labels } from './language'

/**
 * Renders the resume sections in the order chosen by the user.
 */
export default function renderSections(
  generator: Omit<Generator, 'resumeHeader'>,
  values: FormValues,
  labels: Labels
) {
  const heading = (section: keyof Labels['headings']) =>
    values.headings[section] || labels.headings[section]

  return values.sections.map((section) => {
    switch (section) {
      case 'profile':
        return generator.profileSection(values.basics)

      case 'education':
        return generator.educationSection(
          values.education,
          heading('education'),
          labels
        )

      case 'work':
        return generator.workSection(values.work, heading('work'), labels)

      case 'skills':
        return generator.skillsSection(values.skills, heading('skills'), labels)

      case 'projects':
        return generator.projectsSection(
          values.projects,
          heading('projects'),
          labels
        )

      case 'awards':
        return generator.awardsSection(values.awards, heading('awards'))

      default:
        return ''
    }
  })
}
