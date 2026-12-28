import { useEffect, useSyncExternalStore, type MouseEvent } from 'react'
import type { PdfMaker } from './compiler/pdf-maker'
import type { Compiler } from './compiler/compiler'
import type { Exchange } from './exchange/exchange'
import { AboutScreen } from './features/AboutScreen'
import { DeleteDialog } from './features/DeleteDialog'
import { LicensesScreen } from './features/LicensesScreen'
import { PrivacyScreen } from './features/PrivacyScreen'
import { ResumeList } from './features/ResumeList'
import { ResumeScreen } from './features/ResumeScreen'
import { PdfScreen } from './features/PdfScreen'
import { TemplateScreen } from './features/TemplateScreen'
import { closest, useRoute, useScreenChange } from './features/route'
import { useLanguage, useTexts } from './i18n'
import type { Library, LibraryState } from './storage/library'

export function App({
  compiler,
  maker,
  library,
  exchange
}: {
  compiler: Compiler
  maker: PdfMaker
  library: Library
  exchange: Exchange
}) {
  const state = useSyncExternalStore(library.subscribe, library.getState)
  const route = closest(useRoute(), state)
  const texts = useTexts()
  const language = useLanguage()
  useScreenChange(route)
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  if (state.status === 'loading') {
    return (
      <main>
        <p className="loading">{texts.loading}</p>
      </main>
    )
  }
  if (state.status === 'failed') {
    return (
      <main>
        <div className="problem">
          <p role="alert">{texts.loadFailed}</p>
          <button type="button" onClick={() => void library.load()}>
            {texts.tryAgain}
          </button>
        </div>
      </main>
    )
  }

  const open =
    'id' in route
      ? state.documents.find(({ id }) => id === route.id)
      : undefined
  return (
    <main
      className={open && route.screen !== 'delete' ? 'wide' : undefined}
      onMouseDown={keepFocus}
    >
      <Problem state={state} library={library} />
      {route.screen === 'edit' && open ? (
        <ResumeScreen
          key={open.id}
          document={open}
          saved={state.saved}
          library={library}
          maker={maker}
          exchange={exchange}
          section={route.section}
          entry={route.entry}
        />
      ) : route.screen === 'template' && open ? (
        <TemplateScreen document={open} library={library} maker={maker} />
      ) : route.screen === 'pdf' && open ? (
        <PdfScreen
          document={open}
          maker={maker}
          compiler={compiler}
          exchange={exchange}
        />
      ) : route.screen === 'about' ? (
        <AboutScreen />
      ) : route.screen === 'licenses' ? (
        <LicensesScreen />
      ) : route.screen === 'privacy' ? (
        <PrivacyScreen />
      ) : (
        <ResumeList state={state} library={library} exchange={exchange} />
      )}
      {route.screen === 'delete' && (
        <DeleteDialog
          title={open ? open.title || texts.untitled : texts.unreadable}
          onDelete={() => void library.delete(route.id)}
        />
      )}
    </main>
  )
}

/**
 * A tap on a button must not move the focus. It would close the keyboard, and
 * old WebViews scroll a button at the edge of the screen into view before the
 * click, which then hits something else.
 */
function keepFocus(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('button')) {
    event.preventDefault()
  }
}

function Problem({
  state: { problem },
  library
}: {
  state: LibraryState
  library: Library
}) {
  const texts = useTexts()
  if (!problem) {
    return null
  }
  return (
    <div role="alert" className="problem">
      <p>
        {problem.action === 'save' ? texts.saveFailed : texts.deleteFailed}{' '}
        {texts.storageErrors[problem.code]}
      </p>
      {problem.action === 'save' && (
        <button type="button" onClick={() => void library.save()}>
          {texts.tryAgain}
        </button>
      )}
    </div>
  )
}
