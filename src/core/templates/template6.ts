import { stripIndent, source } from 'common-tags'
import { WHITESPACE } from './constants'
import { languageSetup, dateRange, LABELS } from './language'
import { link } from './link'
import renderSections from './sections'
import type { FormValues, Generator, Language } from '../types'

const generator: Omit<Generator, 'resumeHeader'> = {
  profileSection(basics) {
    if (!basics) {
      return ''
    }

    const { name = '', email, phone, location = {}, website } = basics
    const websiteLine = website ? link(website) : ''

    const info = [email, phone, location.address, websiteLine].filter(Boolean)

    return stripIndent`
      \\begin{center}
      % Personal
      % -----------------------------------------------------
      {\\fontsize{\\sizeone}{\\sizeone}\\fontspec[Path = fonts/,LetterSpace=15]{Montserrat-Regular} \\MakeUppercase{${name}}\\par}
      \\vspace{2mm}
      {\\fontsize{1em}{1em}\\fontspec[Path = fonts/]{Montserrat-Light} ${info.join(
        ' -- '
      )}}
      \\end{center}
    `
  },

  educationSection(education, heading, labels) {
    if (!education) {
      return ''
    }

    return source`
      % Chapter: Education
      % ------------------

      \\chap{\\MakeUppercase{${heading}}}{

      ${education.map((school) => {
        const {
          institution = '',
          location = '',
          area = '',
          studyType = '',
          score = ''
        } = school

        const degreeLine = [studyType, area].filter(Boolean).join(' ')
        return stripIndent`
            \\school
              {${institution}}
              {${dateRange(school, labels)}}
              {${degreeLine}}
              {${location}}
              {${
                score
                  ? `\\begin{newitemize}
                  \\item ${labels.grade}: ${score}
                \\end{newitemize}`
                  : ''
              }
          }
        `
      })}
      }
    `
  },

  workSection(work, heading, labels) {
    if (!work) {
      return ''
    }

    return source`
      % Chapter: Work Experience
      % ------------------------
      \\chap{\\MakeUppercase{${heading}}}{

      ${work.map((job) => {
        const { name = '', position = '', location = '', highlights = [] } = job

        let dutyLines = ''

        if (highlights.length > 0) {
          dutyLines = source`
            \\begin{newitemize}
              ${highlights.map((duty) => `\\item {${duty}}`)}
            \\end{newitemize}
            `
        }

        return stripIndent`
          \\job
            {${name}}
            {${dateRange(job, labels)}}
            {${position}}
            {${location}}
            {${dutyLines}}
        `
      })}
    }
    `
  },

  skillsSection(skills, heading) {
    if (!skills) {
      return ''
    }

    return source`
      % Chapter: Skills
      % ------------------------

      \\chap{\\MakeUppercase{${heading}}}{
      \\begin{newitemize}
        ${skills.map((skill) => {
          const { name = '', keywords = [] } = skill

          let item = ''

          if (name) {
            item += `${name}: `
          }

          if (keywords.length > 0) {
            item += keywords.join(', ')
          }

          return `\\item ${item}`
        })}
      \\end{newitemize}
      }
    `
  },

  projectsSection(projects, heading) {
    if (!projects) {
      return ''
    }

    return source`
      % Chapter: Projects
      % ------------------------

      \\chap{\\MakeUppercase{${heading}}}{

        ${projects.map((project) => {
          const {
            name = '',
            description = '',
            keywords = [],
            url = ''
          } = project

          const descriptionWithNewline = description
            ? `${description}\\\\`
            : description
          const urlLine = url ? link(url) : ''

          return stripIndent`
            \\project
              {${name}}
              {${keywords.join(', ')}}
              {${urlLine}}
              {${descriptionWithNewline}}
          `
        })}
      }
    `
  },

  awardsSection(awards, heading) {
    if (!awards) {
      return ''
    }

    return source`
      % Chapter: Awards
      % ------------------------

      \\chap{\\MakeUppercase{${heading}}}{

        ${awards.map((award) => {
          const { title = '', summary = '', awarder = '', date = '' } = award

          return stripIndent`
            \\award
              {${title}}
              {${date}}
              {${summary}}
              {${awarder}}
          `
        })}
      }
    `
  }
}

function template6(values: FormValues, language: Language) {
  return stripIndent`
    \\documentclass[a4paper,10pt]{article}
    ${languageSetup(language)}
    \\usepackage[hidelinks]{hyperref}
    \\input{minimal-resume-config}
    \\begin{document}
    ${renderSections(generator, values, LABELS[language]).join('\n')}
    ${WHITESPACE}
    \\end{document}
  `
}

export default template6
