import { stripIndent, source } from 'common-tags'
import { WHITESPACE } from './constants'
import { splitLetters } from '../escape'
import { FIT_SETUP } from './fit'
import { languageSetup, dateRange, LABELS } from './language'
import renderSections from './sections'
import type { FormValues, Generator, Language } from '../types'

/** The first three letters have the accent color */
function section(heading: string) {
  const [start = '', rest = ''] = splitLetters(heading, 3)
  return `\\cvsection{\\sectionstart{${start}}${rest}}`
}

const generator: Generator = {
  profileSection(basics) {
    if (!basics) {
      return ''
    }

    const { name, email, phone, location = {}, website } = basics

    let nameLine = ''

    if (name) {
      const [nameStart = '', ...rest] = name.split(' ')
      const nameEnd = rest.join(' ')

      nameLine = `{\\fontsize{32pt}{36pt}\\selectfont\\headerfirstnamestyle{${nameStart}} \\headerlastnamestyle{${nameEnd}}\\par}`
    }

    const emailLine = email ? `{\\faEnvelope\\ ${email}}` : ''
    const phoneLine = phone ? `{\\faMobile\\ ${phone}}` : ''
    const addressLine = location.address
      ? `{\\faMapMarker\\ ${location.address}}`
      : ''
    const websiteLine = website ? `{\\faLink\\ ${website}}` : ''
    const info = [emailLine, phoneLine, addressLine, websiteLine]
      .filter(Boolean)
      .join(' | ')

    return stripIndent`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %     Profile
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      \\begin{center}
      ${nameLine}
      \\vspace{2mm}
      ${info}
      \\end{center}
    `
  },

  educationSection(education, heading, labels) {
    if (!education) {
      return ''
    }

    return source`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %     Education
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      ${section(heading)}
      \\begin{cventries}
      ${education.map((school) => {
        const { institution, location, area, studyType, score } = school

        let degreeLine

        if (studyType && area) {
          degreeLine = `${studyType} in ${area}`
        } else if (studyType || area) {
          degreeLine = studyType || area
        }

        return stripIndent`
          \\cventry
            {${degreeLine || ''}}
            {${institution || ''}}
            {${location || ''}}
            {${dateRange(school, labels)}}
            {${score ? `${labels.grade}: ${score}` : ''}}
        `
      })}
      \\end{cventries}

      \\vspace{-2mm}
    `
  },

  workSection(work, heading, labels) {
    if (!work) {
      return ''
    }

    return source`
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      %     Experience
      %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
      ${section(heading)}
      \\begin{cventries}
      ${work.map((job) => {
        const { name, position, location, highlights } = job

        let dutyLines = ''

        if (highlights) {
          dutyLines = source`
            \\begin{cvitems}
              ${highlights.map((duty) => `\\item {${duty}}`)}
            \\end{cvitems}
            `
        }

        return stripIndent`
          \\cventry
            {${position || ''}}
            {${name || ''}}
            {${location || ''}}
            {${dateRange(job, labels)}}
            {${dutyLines}}
        `
      })}
      \\end{cventries}
    `
  },

  skillsSection(skills, heading) {
    if (!skills) {
      return ''
    }

    return source`
      ${section(heading)}
      \\vspace{1mm}
      {\\def\\arraystretch{1.15}
      \\begin{tabularx}{\\textwidth}{@{}l>{\\raggedright\\arraybackslash}X@{}}
      ${skills.map((skill) => {
        const { name, keywords = [] } = skill
        const nameLine = name
          ? `\\cvfit{0.4\\linewidth}{\\skilltypestyle{${name}:}}`
          : ''
        // Without \\leavevmode, \\color in the style starts the cell on a new line
        const detailsLine = `\\leavevmode\\skillsetstyle{${keywords.join(
          ', '
        )}}`

        return `${nameLine} & ${detailsLine} \\\\`
      })}
      \\end{tabularx}}
    `
  },

  projectsSection(projects, heading) {
    if (!projects) {
      return ''
    }

    return source`
      ${section(heading)}
      \\begin{cventries}
      ${projects.map((project) => {
        const { name, description, keywords = [], url } = project
        // A URL is too long for the narrow date column, so it goes below
        const urlLine = url || ''

        return stripIndent`
          \\cventry
            {${description || ''}}
            {${name || ''}}
            {${keywords.join(', ') || ''}}
            {}
            {${urlLine}}

          ${url ? '' : '\\vspace{-5mm}'}
        `
      })}
      \\end{cventries}
    `
  },

  awardsSection(awards, heading) {
    if (!awards) {
      return ''
    }

    return source`
      ${section(heading)}
      \\begin{cvhonors}
      ${awards.map((award) => {
        const { title, summary, date, awarder } = award

        return stripIndent`
          \\cvhonor
            {${title || ''}}
            {${summary || ''}}
            {${awarder || ''}}
            {${date || ''}}
        `
      })}
      \\end{cvhonors}
    `
  },

  resumeHeader(language) {
    return stripIndent`
    %!TEX TS-program = xelatex
    %!TEX encoding = UTF-8 Unicode
    % Awesome CV LaTeX Template
    %
    % This template has been downloaded from:
    % https://github.com/posquit0/Awesome-CV
    %
    % Author:
    % Claud D. Park <posquit0.bj@gmail.com>
    % http://www.posquit0.com
    %
    % Template license:
    % CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
    %


    %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
    %     Configuration
    %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
    %%% Themes: Awesome-CV
    \\documentclass[a4paper]{awesome-cv}
    ${languageSetup(language)}
    ${FIT_SETUP}
    \\usepackage{tabularx}
    %%% Override a directory location for fonts(default: 'fonts/')
    \\fontdir[fonts/]

    %%% Configure a directory location for sections
    \\newcommand*{\\sectiondir}{resume/}

    %%% Override color
    % Awesome Colors: awesome-emerald, awesome-skyblue, awesome-red, awesome-pink, awesome-orange
    %                 awesome-nephritis, awesome-concrete, awesome-darknight
    %% Color for highlight
    % Define your custom color if you don't like awesome colors
    \\colorlet{awesome}{awesome-red}
    %\\definecolor{awesome}{HTML}{CA63A8}
    %% Colors for text
    %\\definecolor{darktext}{HTML}{414141}
    %\\definecolor{text}{HTML}{414141}
    %\\definecolor{graytext}{HTML}{414141}
    %\\definecolor{lighttext}{HTML}{414141}

    %%% Override a separator for social informations in header(default: ' | ')
    %\\headersocialsep[\\quad\\textbar\\quad]
  `
  }
}

function template2(values: FormValues, language: Language) {
  return stripIndent`
    ${generator.resumeHeader(language)}
    \\begin{document}
    ${renderSections(generator, values, LABELS[language]).join('\n')}
    ${WHITESPACE}
    \\end{document}
  `
}

export default template2
