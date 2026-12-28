import type { PdfMaker } from '../../compiler/pdf-maker'
import { isBlocked } from '../../core/check'
import { MAX_TOTAL_LENGTH } from '../../core/fields'
import {
  addSection,
  movableOrder,
  moveSection,
  MOVABLE_SECTIONS,
  type SectionId
} from '../../core/section-order'
import { templateName } from '../../core/templates'
import type { Exchange } from '../../exchange/exchange'
import { useTexts } from '../../i18n'
import type { ResumeDocument } from '../../storage/document'
import type { Library } from '../../storage/library'
import { ChangingText } from '../ChangingText'
import { CreatePdf } from '../CreatePdf'
import { ExportResume } from '../ExportResume'
import { navigate } from '../route'
import { getList, getText } from './edit'
import { needsAttention, type Editor } from './editor'
import { rootOf } from './form'
import { OrderedList } from './OrderedList'

const MAX_TITLE_LENGTH = 100

/** Title and language, and the way to all sections */
export function Overview({
  document,
  library,
  maker,
  exchange,
  editor,
  open
}: {
  document: ResumeDocument
  library: Library
  maker: PdfMaker
  exchange: Exchange
  editor: Editor
  /** the section next to the overview on a tablet */
  open: SectionId
}) {
  const texts = useTexts()
  const { check, resume, change } = editor
  const order = movableOrder(resume.sections)
  const missing = (['profile', ...MOVABLE_SECTIONS] as const).filter(
    (section) => !resume.sections.includes(section)
  )
  const link = (section: SectionId) => (
    <SectionLink editor={editor} section={section} isOpen={section === open} />
  )

  return (
    <>
      <h1 tabIndex={-1}>{texts.editResume}</h1>
      <label>
        {texts.title}
        <input
          value={document.title}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => {
            const title = event.target.value
            library.change(document.id, () => ({ title }))
          }}
        />
      </label>
      <p className="hint">{texts.titleHint}</p>
      <label>
        {texts.pdfLanguage}
        <select
          value={document.language}
          onChange={(event) => {
            const language = event.target.value === 'en' ? 'en' : 'de'
            library.change(document.id, () => ({ language }))
          }}
        >
          <option value="de">{texts.languages.de}</option>
          <option value="en">{texts.languages.en}</option>
        </select>
      </label>

      <div className="first">
        <button
          type="button"
          className="title"
          onClick={() => {
            navigate({ screen: 'template', id: document.id })
          }}
        >
          {texts.template}
          <small>{templateName(resume.selectedTemplate)}</small>
        </button>
      </div>
      <CreatePdf document={document} check={check} maker={maker} />
      {isBlocked(check) && !check.blank && (
        <p className="hint warning">{texts.pdfBlocked}</p>
      )}

      <h2>{texts.content}</h2>
      <p className="hint">
        <ChangingText>
          {check.blank ? texts.blankResume : texts.contentHint}
        </ChangingText>
      </p>
      {check.length > MAX_TOTAL_LENGTH && (
        <p className="hint warning">
          <ChangingText>
            {texts.tooLongInTotal(
              check.length.toLocaleString(texts.locale),
              MAX_TOTAL_LENGTH.toLocaleString(texts.locale)
            )}
          </ChangingText>
        </p>
      )}
      {resume.sections.includes('profile') && (
        <div className="first">{link('profile')}</div>
      )}
      <OrderedList
        label={texts.content}
        onMove={(index, offset) => {
          const section = order[index]
          if (section) {
            change((latest) => ({
              ...latest,
              sections: moveSection(latest.sections, section, offset)
            }))
          }
        }}
        items={order.map((section) => ({
          key: section,
          name: texts.sections[section],
          content: link(section)
        }))}
      />
      {missing.map((section) => (
        <div className="first" key={section}>
          {link(section)}
          <button
            type="button"
            className="quiet"
            onClick={() => {
              change((latest) => ({
                ...latest,
                sections: addSection(latest.sections, section)
              }))
            }}
          >
            {texts.addToPdf(texts.sections[section])}
          </button>
        </div>
      ))}

      <ExportResume
        document={document}
        isTooLong={isBlocked(check) && !check.blank}
        exchange={exchange}
      />
    </>
  )
}

function SectionLink({
  editor: { id, resume, check },
  section,
  isOpen
}: {
  editor: Editor
  section: SectionId
  isOpen: boolean
}) {
  const texts = useTexts()
  const count = getList(resume, section).length
  const summary =
    section === 'profile'
      ? getText(resume, 'basics.name').trim()
      : count
        ? texts.entries(count)
        : ''
  const isChecked =
    needsAttention(check, rootOf(section)) ||
    needsAttention(check, `headings.${section}`)

  return (
    <button
      type="button"
      className="title"
      data-open={isOpen}
      onClick={() => {
        navigate({ screen: 'edit', id, section })
      }}
    >
      {texts.sections[section]}
      <small>
        {resume.sections.includes(section)
          ? summary || texts.empty
          : texts.notInPdf}
      </small>
      {isChecked && <small className="warning">{texts.pleaseCheck}</small>}
    </button>
  )
}
