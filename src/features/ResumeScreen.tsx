import { useDeferredValue, useMemo, useState } from 'react'
import type { PdfMaker } from '../compiler/pdf-maker'
import { checkResume } from '../core/check'
import type { SectionId } from '../core/section-order'
import type { Exchange } from '../exchange/exchange'
import { useTexts } from '../i18n'
import type { ResumeDocument } from '../storage/document'
import type { Library } from '../storage/library'
import { getList, insertItem, removeItem } from './editor/edit'
import type { Editor } from './editor/editor'
import { Overview } from './editor/Overview'
import { SectionPane } from './editor/SectionPane'
import { Icon } from './Icon'
import { TopBar } from './TopBar'

type Removed = {
  /** the screen where it can be brought back */
  screen: string
  path: string
  index: number
  item: unknown
  name: string
}

/**
 * The editor. Phones show either the overview or one section, tablets both
 * next to each other. The style sheet decides, so that turning the device
 * changes nothing here.
 */
export function ResumeScreen({
  document,
  saved,
  library,
  maker,
  exchange,
  section: chosen,
  entry
}: {
  document: ResumeDocument
  saved: boolean
  library: Library
  maker: PdfMaker
  exchange: Exchange
  section: SectionId | undefined
  entry: number | undefined
}) {
  const texts = useTexts()
  const { id, resume, language } = document
  // Typing in a very long resume must not wait for the check
  const checked = useDeferredValue(resume)
  const check = useMemo(() => checkResume(checked), [checked])
  const [removed, setRemoved] = useState<Removed>()
  // On a tablet the profile is already open next to the overview
  const section = chosen ?? 'profile'
  const screen = [id, section, entry].join('/')

  const change: Editor['change'] = (changeResume) => {
    library.change(id, (latest) => ({ resume: changeResume(latest.resume) }))
  }
  const editor: Editor = {
    id,
    resume,
    language,
    check,
    change,
    remove: (path, index, name) => {
      const item = getList(resume, path)[index]
      setRemoved({ screen, path, index, item, name })
      change((latest) => removeItem(latest, path, index))
    }
  }

  return (
    <div className={chosen ? 'screen section-open' : 'screen'}>
      {/* At the top, the keyboard would cover it below the fields */}
      <TopBar
        title={
          <>
            <h1 className="of-overview" tabIndex={-1}>
              {texts.editResume}
            </h1>
            <h2 className="of-section" tabIndex={-1}>
              {texts.sections[section]}
            </h2>
          </>
        }
        below={
          <div role="status">
            {removed?.screen === screen && (
              <div className="row removed">
                <span className="name">{texts.removed(removed.name)}</span>
                <button
                  type="button"
                  className="text"
                  onClick={() => {
                    const { path, index, item } = removed
                    setRemoved(undefined)
                    change((latest) => insertItem(latest, path, index, item))
                  }}
                >
                  {texts.undo}
                </button>
              </div>
            )}
          </div>
        }
      >
        <span className="state">
          {saved && <Icon name="check" isSmall />}
          {saved ? texts.saved : texts.notSaved}
        </span>
      </TopBar>
      <div className="editor">
        <div className="overview">
          <Overview
            document={document}
            library={library}
            maker={maker}
            exchange={exchange}
            editor={editor}
            open={section}
          />
        </div>
        <div className="section">
          <SectionPane
            key={screen}
            editor={editor}
            section={section}
            entry={entry}
          />
        </div>
      </div>
    </div>
  )
}
