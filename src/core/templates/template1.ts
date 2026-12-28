import { stripIndent, source } from 'common-tags'
import { WHITESPACE } from './constants'
import { FIT_SETUP } from './fit'
import { languageSetup, dateRange, LABELS } from './language'
import renderSections from './sections'
import type { FormValues, Generator, Language } from '../types'

const generator: Generator = {
  profileSection(basics) {
    if (!basics) {
      return ''
    }

    const { name, email, phone, location, website } = basics
    const address = location?.address || ''

    const line1 = name ? `{\\Huge \\scshape ${name}\\par}` : ''
    let line2 = [address, email, phone, website]
      .filter(Boolean)
      .join(' $\\cdot$ ')

    if (line1 && line2) {
      line2 += '\\\\'
    }

    return stripIndent`
      %==== Profile ====%
      \\vspace*{-10pt}
      \\begin{center}
        ${line1}
        ${line2}
      \\end{center}
    `
  },

  educationSection(education, heading, labels) {
    if (!education) {
      return ''
    }

    return source`
      %==== Education ====%
      \\cvheading{${heading}}
      ${education.map((school) => {
        const { institution, location, studyType, area, score } = school

        let line1 = ''
        let line2 = ''

        if (institution) {
          line1 += `\\textbf{${institution}}`
        }

        if (location) {
          line1 += `\\hfill ${location}`
        }

        if (studyType) {
          line2 += studyType
        }

        if (area) {
          line2 += studyType ? ` ${area}` : `${labels.degreeIn} ${area}`
        }

        if (score) {
          line2 += ` \\textit{${labels.grade}: ${score}}`
        }

        const gradLine = dateRange(school, labels, ' - ')

        if (gradLine) {
          line2 += line2 ? ` \\hfill ${gradLine}` : gradLine
        }

        if (line1) {
          line1 += '\\\\'
        }

        if (line2) {
          line2 += '\\\\'
        }

        return stripIndent`
          ${line1}
          ${line2.trim()}
          \\vspace{2mm}
        `
      })}
    `
  },

  workSection(work, heading, labels) {
    if (!work) {
      return ''
    }

    return source`
      %==== Experience ====%
      \\cvheading{${heading}}
      \\vspace{1mm}

      ${work.map((job) => {
        const { name, position, location, highlights } = job
        const dates = dateRange(job, labels, ' - ')

        let line1 = ''
        let line2 = ''
        let highlightLines = ''

        if (name) {
          line1 += `\\textbf{${name}}`
        }

        if (location) {
          line1 += ` \\hfill ${location}`
        }

        if (position) {
          line2 += `\\textit{${position}}`
        }

        if (dates) {
          line2 += ` \\hfill ${dates}`
        }

        if (line1) line1 += '\\\\'
        if (line2) line2 += '\\\\'

        if (highlights) {
          highlightLines = source`
              \\vspace{-1mm}
              \\begin{itemize} \\itemsep 1pt
                ${highlights.map((highlight) => `\\item ${highlight}`)}
              \\end{itemize}
            `
        }

        return stripIndent`
          ${line1}
          ${line2}
          ${highlightLines}
        `
      })}
    `
  },

  skillsSection(skills, heading, labels) {
    if (!skills) {
      return ''
    }

    return source`
      \\cvheading{${heading}}
      \\begin{tabularx}{\\linewidth}{ l >{\\raggedright\\arraybackslash}X @{} }
      ${skills.map((skill) => {
        const { name, keywords = [] } = skill
        return `\\cvfit{0.4\\linewidth}{${name || labels.misc}:} & ${keywords.join(', ')} \\\\`
      })}
      \\end{tabularx}
      \\vspace{2mm}
    `
  },

  projectsSection(projects, heading) {
    if (!projects) {
      return ''
    }

    return source`
      \\cvheading{${heading}}
      ${projects.map((project) => {
        if (Object.keys(project).length === 0) {
          return ''
        }

        const { name, description, keywords, url } = project

        let line1 = ''
        let line2 = description || ''

        if (name) {
          line1 += `{\\textbf{${name}}}`
        }

        if (keywords?.length) {
          line1 += ` {\\sl ${keywords.join(', ')}} `
        }

        if (url) {
          line1 += `\\hfill ${url}`
        }

        if (line1) {
          line1 += '\\\\'
        }

        if (line2) {
          line2 += '\\\\'
        }

        return stripIndent`
          ${line1}
          ${line2}
          \\vspace*{2mm}
        `
      })}
    `
  },

  awardsSection(awards, heading) {
    if (!awards) {
      return ''
    }

    return source`
      \\cvheading{${heading}}
      ${awards.map((award) => {
        const { title, summary, date, awarder } = award

        let line1 = ''
        let line2 = summary || ''

        if (title) {
          line1 += `\\textbf{${title}}`
        }

        if (awarder) {
          line1 += ` \\hfill ${awarder}`
        }

        if (date) {
          line2 += ` \\hfill ${date}`
        }

        if (line1) line1 += '\\\\'
        if (line2) line2 += '\\\\'

        return stripIndent`
          ${line1}
          ${line2}
          \\vspace*{2mm}
        `
      })}
    `
  },

  resumeHeader() {
    return stripIndent`
      % A heading in small caps on a rule. Both start left of the text and stay
      % together at a page break.
      \\newcommand{\\cvheading}[1]{%
        \\leavevmode\\hspace*{-18pt}%
        \\parbox[b]{\\dimexpr\\linewidth+18pt\\relax}{%
          \\raggedright\\textsc{#1}\\par\\kern4pt\\hrule height0.4pt}\\\\}
    `
  }
}

function template1(values: FormValues, language: Language) {
  return stripIndent`
    \\documentclass[a4paper]{article}
    \\usepackage{tabularx}
    ${languageSetup(language)}
    ${FIT_SETUP}
    \\textheight=10in
    \\pagestyle{empty}
    \\raggedright
    \\usepackage[left=0.8in,right=0.8in,bottom=0.8in,top=0.8in]{geometry}
    \\usepackage[hidelinks]{hyperref}

    ${generator.resumeHeader(language)}

    \\begin{document}
    \\vspace*{-40pt}

    ${renderSections(generator, values, LABELS[language]).join('\n\n')}

    ${WHITESPACE}
    \\end{document}
  `
}

export default template1
