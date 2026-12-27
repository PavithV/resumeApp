import { stripIndent, source } from 'common-tags'
import { WHITESPACE } from './constants'
import { FIT_SETUP } from './fit'
import { languageSetup, dateRange, LABELS } from './language'
import renderSections from './sections'
import type { FormValues, Generator, Language } from '../types'

const generator: Generator = {
  profileSection(profile) {
    if (!profile) {
      return ''
    }

    const { name, email, phone, location = {}, website } = profile

    const info = [email, phone, location.address, website]
      .filter(Boolean)
      .join(' | ')

    const sectionHeader = stripIndent`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      %     Profile
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
    `

    if (!name) {
      return stripIndent`
        ${sectionHeader}
        \\centering{
          \\color{headings}
          \\fontspec[Path = fonts/]{Raleway-Medium}
          \\fontsize{11pt}{14pt}
          \\selectfont ${info}
        }
      `
    }

    const [nameStart = '', ...rest] = name.split(' ')

    return stripIndent`
      ${sectionHeader}
      \\namesection{${nameStart}}{${rest.join(' ')}}{${info}}
    `
  },

  educationSection(education, heading, labels) {
    if (!education) {
      return ''
    }

    return source`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      %     Education
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      \\section{${heading}}
      \\raggedright
      ${education.map((school) => {
        const { institution, location, studyType, area, score } = school

        let line1 = ''
        let line2 = ''

        if (institution) {
          line1 += `\\runsubsection{${institution}}`
        }

        if (studyType && area) {
          line1 += `\\descript{| ${studyType} ${area}}`
        } else if (studyType) {
          line1 += `\\descript{| ${studyType}}`
        } else if (area) {
          line1 += `\\descript{| ${area}}`
        }

        const locationAndDate = [location, dateRange(school, labels, ' - ')]
          .filter(Boolean)
          .join(' | ')

        if (locationAndDate) {
          line1 += `\\hfill \\location{${locationAndDate}}`
        }

        if (line1) {
          line1 += '\\\\'
        }

        if (score) {
          line2 += `${labels.grade}: ${score}\\\\`
        }

        return `
          ${line1}
          ${line2}
          \\sectionsep
        `
      })}
    `
  },

  workSection(work, heading, labels) {
    if (!work) {
      return ''
    }

    return source`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      %     Experience
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      \\section{${heading}}
      ${work.map((job) => {
        const { name, position, location, highlights } = job

        let line1 = ''
        let highlightLines = ''

        if (name) {
          line1 += `\\runsubsection{${name}}`
        }

        if (position) {
          line1 += `\\descript{| ${position}}`
        }

        const locationAndDate = [location, dateRange(job, labels)]
          .filter(Boolean)
          .join(' | ')

        if (locationAndDate) {
          line1 += `\\hfill \\location{${locationAndDate}}`
        }

        if (highlights) {
          highlightLines = source`
            \\begin{tightemize}
              ${highlights.map((highlight) => `\\item ${highlight}`)}
            \\end{tightemize}
            `
        }

        return stripIndent`
          ${line1}
          ${highlightLines}
          \\sectionsep
        `
      })}
    `
  },

  skillsSection(skills, heading) {
    if (!skills) {
      return ''
    }

    return source`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      %     Skills
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      \\section{${heading}}
      \\raggedright
      \\begin{tabularx}{\\linewidth}{ l >{\\raggedright\\arraybackslash}X }
      ${skills.map((skill) => {
        const { name = '', keywords = [] } = skill
        return `\\cvfit{0.4\\linewidth}{\\descript{${name}}} & {\\leavevmode\\location{${keywords.join(', ')}}} \\\\`
      })}
      \\end{tabularx}
      \\sectionsep
    `
  },

  projectsSection(projects, heading) {
    if (!projects) {
      return ''
    }

    return source`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      %     Projects
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      \\section{${heading}}
      \\raggedright
      ${projects.map((project) => {
        const { name, description, keywords, url } = project

        let line1 = ''
        let line2 = ''
        let line3 = ''

        if (name) {
          line1 += `\\runsubsection{\\large{${name}}}`
        }

        if (keywords?.length) {
          line2 += `\\descript{| ${keywords.join(', ')}}`
        }

        if (url) {
          line2 += `\\hfill \\location{${url}}`
        }

        if (line2) {
          line2 += '\\\\'
        }

        if (description) {
          line3 += `${description}\\\\`
        }

        return `
          ${line1}
          ${line2}
          ${line3}
          \\sectionsep
        `
      })}
    `
  },

  awardsSection(awards, heading) {
    if (!awards) {
      return ''
    }

    return source`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      %     Awards
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      \\section{${heading}}
      ${awards.map((award) => {
        const { title, summary, date, awarder } = award
        const info = [awarder, date].filter(Boolean).join(' | ')

        return stripIndent`
          \\runsubsection{\\large{${title || ''}}} \\descript{${info}} \\\\
          ${summary ? `${summary}\\\\` : ''}
          \\sectionsep
        `
      })}
    `
  },

  resumeHeader() {
    return stripIndent`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      % This is a modified ONE COLUMN version of
      % the following template:
      %
      % Deedy - One Page Two Column Resume
      % LaTeX Template
      % Version 1.1 (30/4/2014)
      %
      % Original author:
      % Debarghya Das (http://debarghyadas.com)
      %
      % Original repository:
      % https://github.com/deedydas/Deedy-Resume
      %
      % IMPORTANT: THIS TEMPLATE NEEDS TO BE COMPILED WITH XeLaTeX
      %
      % This template uses several fonts not included with Windows/Linux by
      % default. If you get compilation errors saying a font is missing, find the line
      % on which the font is used and either change it to a font included with your
      % operating system or comment the line out to use the default font.
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      % TODO:
      % 1. Integrate biber/bibtex for article citation under publications.
      % 2. Figure out a smoother way for the document to flow onto the next page.
      % 3. Add styling information for a "Projects/Hacks" section.
      % 4. Add location/address information
      % 5. Merge OpenFont and MacFonts as a single sty with options.
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      % CHANGELOG:
      % v1.1:
      % 1. Fixed several compilation bugs with \\renewcommand
      % 2. Got Open-source fonts (Windows/Linux support)
      % 3. Added Last Updated
      % 4. Move Title styling into .sty
      % 5. Commented .sty file.
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %
      % Known Issues:
      % 1. Overflows onto second page if any column's contents are more than the
      % vertical limit
      % 2. Hacky space on the first bullet point on the second column.
      %
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
    `
  }
}

function template4(values: FormValues, language: Language) {
  return stripIndent`
    ${generator.resumeHeader(language)}
    \\documentclass[a4paper]{deedy-resume-openfont}
    \\usepackage{tabularx}
    ${languageSetup(language)}
    ${FIT_SETUP}

    \\begin{document}
    ${renderSections(generator, values, LABELS[language]).join('\n')}
    ${WHITESPACE}
    \\end{document}
  `
}

export default template4
