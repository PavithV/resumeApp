import { stripIndent, source } from 'common-tags'
import { WHITESPACE } from './constants'
import { FIT_SETUP } from './fit'
import { languageSetup, dateRange, LABELS } from './language'
import renderSections from './sections'
import type { FormValues, Generator, Language } from '../types'

// moderncv puts a comma before every non-empty \cventry argument, and an
// empty \textit{} counts as non-empty ("Project, .")
function italic(text?: string) {
  return text ? `\\textit{${text}}` : ''
}

const generator: Generator = {
  profileSection(basics = {}) {
    const { name, email, phone, location = {}, website } = basics
    // The name gets what the contacts leave
    const contact = (text: string) =>
      `\\cvfit[\\raggedleft]{0.6\\textwidth}{${text}}`

    return stripIndent`
    % Profile
    \\name{${name || ''}}{}
    \\address{${contact(location.address || '')}}
    ${phone ? `\\phone[mobile]{${contact(phone)}}` : ''}
    ${email ? `\\email{${contact(email)}}` : ''}
    ${website ? `\\homepage{${contact(website)}}` : ''}
  `
  },

  educationSection(education, heading, labels) {
    if (!education) {
      return ''
    }

    return source`
      \\section{${heading}}
      ${education.map((school) => {
        const {
          institution,
          studyType = '',
          area = '',
          score,
          location
        } = school

        let degreeLine = ''

        if (studyType && area) {
          degreeLine = `${studyType} in ${area}`
        } else if (studyType || area) {
          degreeLine = studyType || area
        }

        return stripIndent`
          \\cventry
            {${dateRange(school, labels, ' | ')}}
            {${degreeLine || institution || ''}}
            {${(degreeLine && institution) || ''}}
            {${score ? `${labels.grade}: ${score}` : ''}}
            {${italic(location)}}
            {}
        `
      })}
    `
  },

  workSection(work, heading, labels) {
    if (!work) {
      return ''
    }

    return source`
      \\section{${heading}}
      ${work.map((job) => {
        const { name, position, location, highlights } = job

        let highlightLines = ''

        if (highlights) {
          highlightLines = source`
            \\begin{itemize}%
              ${highlights.map((highlight) => `\\item ${highlight}`)}
            \\end{itemize}
            `
        }

        return stripIndent`
          \\cventry
            {${dateRange(job, labels, ' -- ')}}
            {${position || name || ''}}
            {${(position && name) || ''}}
            {${location || ''}}
            {}
            {${highlightLines}}
        `
      })}
    `
  },

  skillsSection(skills, heading) {
    if (!skills) {
      return ''
    }

    return source`
      \\section{${heading}}
      ${skills.map((skill) => {
        const { name, keywords = [] } = skill
        // \\hspace{0pt} lets TeX hyphenate a long first word in the narrow column
        return `\\cvitem{\\hspace{0pt}${name || ''}}{${keywords.join(', ')}}`
      })}
    `
  },

  projectsSection(projects, heading) {
    if (!projects) {
      return ''
    }

    return source`
      \\section{${heading}}
      ${projects.map((project) => {
        const { name, description, keywords = [], url } = project

        let detailsLine = ''

        if (description) {
          detailsLine += `${description}\\\\`
        }

        if (url) {
          detailsLine += url
        }

        return stripIndent`
          \\cventry
            {}
            {${name || ''}}
            {}
            {${italic(keywords.join(', '))}}
            {}
            {${detailsLine}}
          \\vspace{1mm}
        `
      })}
    `
  },

  awardsSection(awards, heading) {
    if (!awards) {
      return ''
    }

    return source`
      \\section{${heading}}
      ${awards.map((award) => {
        const { title, summary, date, awarder } = award

        let detailsLine = ''

        if (summary) {
          detailsLine += `${summary}\\\\`
        }

        if (awarder) {
          detailsLine += awarder
        }

        return stripIndent`
          \\cventry
            {}
            {${title || ''}}
            {}
            {${italic(date)}}
            {}
            {${detailsLine}}
          \\vspace{1mm}
        `
      })}
    `
  },

  resumeHeader(language) {
    return stripIndent`
      %% start of file 'template.tex'.
      %% Copyright 2006-2013 Xavier Danaux (xdanaux@gmail.com).
      %
      % This work may be distributed and/or modified under the
      % conditions of the LaTeX Project Public License version 1.3c,
      % available at http://www.latex-project.org/lppl/.


      \\documentclass[a4paper]{moderncv}        % possible options include font size ('10pt', '11pt' and '12pt'), paper size ('a4paper', 'letterpaper', 'a5paper', 'legalpaper', 'executivepaper' and 'landscape') and font family ('sans' and 'roman')
      ${languageSetup(language)}
      ${FIT_SETUP}
      % moderncv themes
      \\moderncvstyle{classic}                             % style options are 'casual' (default), 'classic', 'oldstyle' and 'banking'
      \\moderncvcolor{blue}                               % color options 'blue' (default), 'orange', 'green', 'red', 'purple', 'grey' and 'black'
      %\\renewcommand{\\familydefault}{\\sfdefault}         % to set the default font; use '\\sfdefault' for the default sans serif font, '\\rmdefault' for the default roman one, or any tex font name
      %\\nopagenumbers{}                                  % uncomment to suppress automatic page numbering for CVs longer than one page

      % adjust the page margins
      \\usepackage[scale=0.75]{geometry}
      %\\setlength{\\hintscolumnwidth}{3cm}                % if you want to change the width of the column with the dates
      %\\setlength{\\makecvtitlenamewidth}{10cm}           % for the 'classic' style, if you want to force the width allocated to your name and avoid line breaks. be careful though, the length is normally calculated to avoid any overlap with your personal info; use this at your own typographical risks...
    `
  }
}

function template7(values: FormValues, language: Language) {
  // The profile goes into the preamble, not between the sections
  const sections = renderSections(
    { ...generator, profileSection: () => '' },
    values,
    LABELS[language]
  )

  return stripIndent`
    ${generator.resumeHeader(language)}
    ${generator.profileSection(values.basics)}
    \\begin{document}
    ${values.basics ? '\\makecvtitle' : ''}
    ${sections.join('\n')}
    ${WHITESPACE}
    \\end{document}
  `
}

export default template7
