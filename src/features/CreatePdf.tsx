import type { PdfMaker } from '../compiler/pdf-maker'
import { checkResume, isBlocked, type ResumeCheck } from '../core/check'
import { useTexts } from '../i18n'
import type { ResumeDocument } from '../storage/document'
import { Icon } from './Icon'
import { navigate } from './route'

/** Starts the PDF, unless the user should first know what will be missing */
export function CreatePdf({
  document,
  check,
  maker,
  className = 'primary'
}: {
  document: ResumeDocument
  /** may be a moment older than the document */
  check: ResumeCheck
  maker: PdfMaker
  className?: string
}) {
  const texts = useTexts()
  return (
    <button
      type="button"
      className={className}
      disabled={isBlocked(check)}
      onClick={() => {
        const latest = checkResume(document.resume)
        if (!isBlocked(latest) && !latest.unsupported.length) {
          void maker.create(document)
        }
        navigate({ screen: 'pdf', id: document.id })
      }}
    >
      <Icon name="pdf" />
      {texts.createPdf}
    </button>
  )
}
