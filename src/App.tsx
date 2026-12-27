import { useEffect, useSyncExternalStore } from 'react'
import type { Compiler } from './compiler/compiler'
import { DeleteDialog } from './features/DeleteDialog'
import { ResumeList } from './features/ResumeList'
import { ResumeScreen } from './features/ResumeScreen'
import { TestPdf } from './features/TestPdf'
import { closest, useRoute, useScreenChange } from './features/route'
import { useLanguage, useTexts } from './i18n'
import type { Library, LibraryState } from './storage/library'

export function App({
  compiler,
  library
}: {
  compiler: Compiler
  library: Library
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
        <p>{texts.loading}</p>
      </main>
    )
  }
  if (state.status === 'failed') {
    return (
      <main>
        <p role="alert">{texts.loadFailed}</p>
        <button type="button" onClick={() => void library.load()}>
          {texts.tryAgain}
        </button>
      </main>
    )
  }

  const open =
    route.screen === 'list'
      ? undefined
      : state.documents.find(({ id }) => id === route.id)
  return (
    <main className={route.screen === 'edit' ? 'wide' : undefined}>
      <Problem state={state} library={library} />
      {route.screen === 'edit' && open ? (
        <ResumeScreen
          key={open.id}
          document={open}
          saved={state.saved}
          library={library}
          section={route.section}
          entry={route.entry}
        />
      ) : (
        <>
          <ResumeList state={state} library={library} />
          <TestPdf compiler={compiler} />
        </>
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
