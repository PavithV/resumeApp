import { useState } from 'react'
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
import { Icon } from '../Icon'
import { navigate } from '../route'
import { useBottomBar } from '../useBottomBar'
import { getList, getText } from './edit'
import { needsAttention, type Editor } from './editor'
import { rootOf } from './form'
import { ListItem } from './ListItem'
import { OrderedList, SortButton } from './OrderedList'

const MAX_TITLE_LENGTH = 100

/** Title, language and template, and the way to all sections */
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
  const { ref: bar, isFixed } = useBottomBar()
  const [isSorting, setSorting] = useState(false)
  const order = movableOrder(resume.sections)
  const missing = (['profile', ...MOVABLE_SECTIONS] as const).filter(
    (section) => !resume.sections.includes(section)
  )
  const link = (section: SectionId) => (
    <SectionLink editor={editor} section={section} isOpen={section === open} />
  )

  return (
    <>
      <div className="card">
        <div>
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
        </div>
        <div className="pair">
          <label>
            {texts.pdfLanguage}
            <span className="choice">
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
              <Icon name="down" isSmall />
            </span>
          </label>
          <button
            type="button"
            className="pick"
            onClick={() => {
              navigate({ screen: 'template', id: document.id })
            }}
          >
            <span className="label">{texts.template}</span>
            <span className="choice">
              <span className="input">
                {templateName(resume.selectedTemplate)}
              </span>
              <Icon name="next" isSmall />
            </span>
          </button>
        </div>
      </div>

      <div className="card">
        <div className="head">
          <h2>{texts.content}</h2>
          <SortButton
            list={texts.content}
            count={order.length}
            isSorting={isSorting}
            onChange={setSorting}
          />
        </div>
        <p className="hint">{texts.contentHint}</p>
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
        <div className="rows">
          {resume.sections.includes('profile') && (
            <div className="first">{link('profile')}</div>
          )}
          <OrderedList
            label={texts.content}
            isSorting={isSorting}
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
                onClick={() => {
                  change((latest) => ({
                    ...latest,
                    sections: addSection(latest.sections, section)
                  }))
                }}
              >
                <Icon name="plus" />
                {texts.addToPdf(texts.sections[section])}
              </button>
            </div>
          ))}
        </div>
      </div>

      <ExportResume
        document={document}
        isTooLong={isBlocked(check) && !check.blank}
        exchange={exchange}
      />

      <div className={isFixed ? 'actions fixed' : 'actions'} ref={bar}>
        {isBlocked(check) && (
          <p className={check.blank ? 'hint' : 'hint warning'}>
            <ChangingText>
              {check.blank ? texts.blankResume : texts.pdfBlocked}
            </ChangingText>
          </p>
        )}
        <CreatePdf
          document={document}
          check={check}
          maker={maker}
          className="primary full"
        />
      </div>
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
    <ListItem
      icon={section}
      name={texts.sections[section]}
      details={
        resume.sections.includes(section)
          ? summary || texts.empty
          : texts.notInPdf
      }
      warning={isChecked ? texts.pleaseCheck : undefined}
      isOpen={isOpen}
      onOpen={() => {
        navigate({ screen: 'edit', id, section })
      }}
    />
  )
}
