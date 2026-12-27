import template10 from './template10'
import type { FormValues, Language, LaTeXOpts, TemplateData } from '../types'
import { sanitize } from '../sanitize'

type Template = {
  render: (values: FormValues, language: Language) => string
  opts: LaTeXOpts
}

const templates: Record<number, Template> & { 10: Template } = {
  10: {
    render: template10,
    opts: {
      fonts: [
        '/templates/template10/fonts/SourceSerif4-It.otf',
        '/templates/template10/fonts/SourceSerif4-Regular.otf',
        '/templates/template10/fonts/SourceSerif4-Semibold.otf',
        '/templates/template10/fonts/SourceSerif4-SemiboldIt.otf'
      ]
    }
  }
}

export const TEMPLATE_IDS = Object.keys(templates).map(Number)

// Known origins (document class or JSON Resume theme) where there is one; the rest describe the look
export const TEMPLATE_NAMES: Record<number, string> = {
  10: 'Pro'
}

/**
 * Generates the LaTeX document based on the selected template
 * as well as the necessary options needed for it to create a pdf.
 * Unknown templates fall back to template 10.
 *
 * @param formData - The resume as the user entered it.
 * @param language - Language of the labels and of the hyphenation.
 *
 * @return The generated LaTeX document as well as its additional opts.
 */
export default function getTemplateData(
  formData: FormValues,
  language: Language
): TemplateData {
  const data = sanitize(formData)
  const { render, opts } = templates[data.selectedTemplate] ?? templates[10]

  return { texDoc: render(data, language), opts }
}
