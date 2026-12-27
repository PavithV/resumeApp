import { useMemo } from 'react'
import type { PdfMaker } from '../compiler/pdf-maker'
import { checkResume } from '../core/check'
import { knownTemplate, TEMPLATE_IDS, templateName } from '../core/templates'
import { useTexts } from '../i18n'
import type { ResumeDocument } from '../storage/document'
import type { Library } from '../storage/library'
import { CreatePdf } from './CreatePdf'
import { goBack } from './route'

/** All templates with a picture. The choice changes nothing else. */
export function TemplateScreen({
  document,
  library,
  maker
}: {
  document: ResumeDocument
  library: Library
  maker: PdfMaker
}) {
  const texts = useTexts()
  const { id, resume, language } = document
  const check = useMemo(() => checkResume(resume), [resume])
  const chosen = knownTemplate(resume.selectedTemplate)

  return (
    <>
      <div className="bar">
        <div className="row">
          <button type="button" className="quiet" onClick={goBack}>
            {texts.back}
          </button>
          <CreatePdf document={document} check={check} maker={maker} />
        </div>
      </div>
      <h1 tabIndex={-1}>{texts.templates}</h1>
      <ul className="templates" aria-label={texts.templates}>
        {TEMPLATE_IDS.map((template) => (
          <li key={template}>
            <button
              type="button"
              aria-pressed={template === chosen}
              onClick={() => {
                library.change(id, (latest) => ({
                  resume: { ...latest.resume, selectedTemplate: template }
                }))
              }}
            >
              <span className="paper">
                <img
                  src={`/previews/${language}-t${template}.webp`}
                  alt={texts.templateImage(templateName(template))}
                />
              </span>
              {templateName(template)}
              <small>{template === chosen && texts.chosen}</small>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
