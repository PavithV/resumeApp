import template1 from './template1'
import template2 from './template2'
import template3 from './template3'
import template4 from './template4'
import template5 from './template5'
import template6 from './template6'
import template7 from './template7'
import template8 from './template8'
import template9 from './template9'
import template10 from './template10'
import template11 from './template11'
import template12 from './template12'
import type { FormValues, Language, LaTeXOpts, TemplateData } from '../types'
import { sanitize } from '../sanitize'

type Template = {
  render: (values: FormValues, language: Language) => string
  opts: LaTeXOpts
}

const templates: Record<number, Template> & { 10: Template } = {
  1: { render: template1, opts: {} },
  2: {
    render: template2,
    opts: {
      inputs: [
        '/templates/template2/awesome-cv.cls',
        '/templates/template2/fontawesome.sty'
      ],
      fonts: [
        '/templates/template2/fonts/FontAwesome.otf',
        '/templates/template2/fonts/Roboto-Bold.ttf',
        '/templates/template2/fonts/Roboto-BoldItalic.ttf',
        '/templates/template2/fonts/Roboto-Italic.ttf',
        '/templates/template2/fonts/Roboto-Medium.ttf',
        '/templates/template2/fonts/Roboto-MediumItalic.ttf',
        '/templates/template2/fonts/Roboto-Regular.ttf',
        '/templates/template2/fonts/Roboto-Thin.ttf',
        '/templates/template2/fonts/Roboto-ThinItalic.ttf',
        '/templates/template2/fonts/SourceSansPro-Bold.otf',
        '/templates/template2/fonts/SourceSansPro-BoldIt.otf',
        '/templates/template2/fonts/SourceSansPro-It.otf',
        '/templates/template2/fonts/SourceSansPro-Light.otf',
        '/templates/template2/fonts/SourceSansPro-LightIt.otf',
        '/templates/template2/fonts/SourceSansPro-Regular.otf',
        '/templates/template2/fonts/SourceSansPro-Semibold.otf',
        '/templates/template2/fonts/SourceSansPro-SemiboldIt.otf'
      ]
    }
  },
  3: {
    render: template3,
    opts: {
      fonts: [
        '/templates/template12/fonts/LibreFranklin-Bold.ttf',
        '/templates/template12/fonts/LibreFranklin-Italic.ttf',
        '/templates/template12/fonts/LibreFranklin-Regular.ttf'
      ]
    }
  },
  4: {
    render: template4,
    opts: {
      inputs: ['/templates/template4/deedy-resume-openfont.cls'],
      fonts: [
        '/templates/template4/fonts/Raleway-ExtraLight.otf',
        '/templates/template4/fonts/Raleway-Medium.otf',
        '/templates/template4/fonts/Raleway-Regular.otf'
      ]
    }
  },
  5: {
    render: template5,
    opts: {
      fonts: [
        '/templates/template2/fonts/SourceSansPro-Regular.otf',
        '/templates/template2/fonts/SourceSansPro-Semibold.otf'
      ]
    }
  },
  6: {
    render: template6,
    opts: {
      inputs: [
        '/templates/template6/custom-command.tex',
        '/templates/template6/minimal-resume-config.tex',
        '/templates/template6/minimal-resume.sty'
      ],
      fonts: [
        '/templates/template6/fonts/CrimsonText-Italic.ttf',
        '/templates/template6/fonts/CrimsonText-Regular.ttf',
        '/templates/template6/fonts/CrimsonText-SemiBold.ttf',
        '/templates/template6/fonts/Montserrat-Bold.ttf',
        '/templates/template6/fonts/Montserrat-Light.ttf',
        '/templates/template6/fonts/Montserrat-Regular.ttf'
      ]
    }
  },
  7: {
    render: template7,
    opts: {
      inputs: [
        '/templates/template7/collection.sty',
        '/templates/template7/moderncv.cls',
        '/templates/template7/moderncvcolorblue.sty',
        '/templates/template7/moderncvcompatibility.sty',
        '/templates/template7/moderncviconsletters.sty',
        '/templates/template7/moderncviconsmarvosym.sty',
        '/templates/template7/moderncvstyleclassic.sty',
        '/templates/template7/tweaklist.sty'
      ]
    }
  },
  8: {
    render: template8,
    opts: { inputs: ['/templates/template8/mcdowellcv.cls'] }
  },
  9: {
    render: template9,
    opts: {
      fonts: [
        '/templates/template6/fonts/CrimsonText-Italic.ttf',
        '/templates/template6/fonts/CrimsonText-Regular.ttf',
        '/templates/template6/fonts/CrimsonText-SemiBold.ttf'
      ]
    }
  },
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
  },
  11: {
    render: template11,
    opts: {
      fonts: [
        '/templates/template11/fonts/LibreBaskerville-Bold.ttf',
        '/templates/template11/fonts/LibreBaskerville-Italic.ttf',
        '/templates/template11/fonts/LibreBaskerville-Regular.ttf',
        '/templates/template11/fonts/texgyreheros-regular.otf'
      ]
    }
  },
  12: {
    render: template12,
    opts: {
      fonts: [
        '/templates/template12/fonts/LibreFranklin-Bold.ttf',
        '/templates/template12/fonts/LibreFranklin-Italic.ttf',
        '/templates/template12/fonts/LibreFranklin-Regular.ttf'
      ]
    }
  }
}

export const TEMPLATE_IDS = Object.keys(templates).map(Number)

// Known origins (document class or JSON Resume theme) where there is one; the rest describe the look
export const TEMPLATE_NAMES: Record<number, string> = {
  1: 'Small Caps',
  2: 'Awesome-CV',
  3: 'Boxed Headings',
  4: 'Deedy',
  5: 'Hanging Headings',
  6: 'Centered Caps',
  7: 'moderncv',
  8: 'McDowell CV',
  9: 'Ruled Masthead',
  10: 'Pro',
  11: 'Harvard Classic',
  12: 'Jake Technical'
}

/** Unknown templates fall back to template 10, just like the PDF */
export const knownTemplate = (id: number) => (templates[id] ? id : 10)

export const templateName = (id: number) =>
  TEMPLATE_NAMES[knownTemplate(id)] ?? ''

/**
 * Generates the LaTeX document based on the selected template
 * as well as the necessary options needed for it to create a pdf.
 * Unknown templates fall back to template 10.
 *
 * @param formData - The resume as the user entered it.
 * @param language - Language of the labels and of the hyphenation.
 *
 * @return The generated LaTeX document, its additional opts and the characters
 * that the template cannot print and that are missing in the document.
 */
export default function getTemplateData(
  formData: FormValues,
  language: Language
): TemplateData {
  const template = knownTemplate(formData.selectedTemplate)
  const { render, opts } = templates[template] ?? templates[10]
  const { resume, unsupported } = sanitize({
    ...formData,
    selectedTemplate: template
  })

  return { texDoc: render(resume, language), opts, unsupported }
}
