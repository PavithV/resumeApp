import type { PdfMaker } from '../compiler/pdf-maker'
import { checkResume, isBlocked, type ResumeCheck } from '../core/check'
import { useTexts } from '../i18n'
import type { ResumeDocument } from '../storage/document'
import { ChangingText } from './ChangingText'
import { Icon } from './Icon'
import { navigate } from './route'
import { useBottomBar } from './useBottomBar'

/**
 * The bar at the end of a screen that starts the PDF, unless the user should
 * first know what will be missing
 */
export function CreatePdf({
  document,
  check,
  maker
}: {
  document: ResumeDocument
  /** may be a moment older than the document */
  check: ResumeCheck
  maker: PdfMaker
}) {
  const texts = useTexts()
  const { ref, isFixed } = useBottomBar()
  return (
    <div className={isFixed ? 'actions fixed' : 'actions'} ref={ref}>
      {isBlocked(check) && (
        <p className={check.blank ? 'hint' : 'hint warning'}>
          <ChangingText>
            {check.blank ? texts.blankResume : texts.pdfBlocked}
          </ChangingText>
        </p>
      )}
      <button
        type="button"
        className="primary full"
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
    </div>
  )
}
