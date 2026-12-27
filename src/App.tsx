import { useSyncExternalStore } from 'react'
import type { Compiler } from './compiler/compiler'
import { DeleteDialog } from './features/DeleteDialog'
import { ResumeList } from './features/ResumeList'
import { ResumeScreen } from './features/ResumeScreen'
import { TestPdf } from './features/TestPdf'
import { useRoute } from './features/route'
import type { Library, LibraryState } from './storage/library'

export function App({
  compiler,
  library
}: {
  compiler: Compiler
  library: Library
}) {
  const state = useSyncExternalStore(library.subscribe, library.getState)
  const { screen, id } = useRoute()

  if (state.status === 'loading') {
    return (
      <main>
        <p>Lebensläufe werden geladen …</p>
      </main>
    )
  }
  if (state.status === 'failed') {
    return (
      <main>
        <p role="alert">Die Lebensläufe konnten nicht geladen werden.</p>
        <button type="button" onClick={() => void library.load()}>
          Erneut versuchen
        </button>
      </main>
    )
  }

  const open = state.documents.find((document) => document.id === id)
  return (
    <main>
      <Problem state={state} library={library} />
      {screen === 'edit' && open ? (
        <ResumeScreen document={open} saved={state.saved} library={library} />
      ) : (
        <>
          <ResumeList state={state} library={library} />
          <TestPdf compiler={compiler} />
        </>
      )}
      {screen === 'delete' && id && (
        <DeleteDialog
          title={open ? open.title : 'Nicht lesbarer Lebenslauf'}
          onDelete={() => void library.delete(id)}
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
  if (!problem) {
    return null
  }
  const what =
    problem.action === 'save'
      ? 'Deine Änderungen konnten nicht gespeichert werden.'
      : 'Der Lebenslauf konnte nicht gelöscht werden.'
  return (
    <div role="alert" className="problem">
      <p>
        {what}
        {problem.code === 'out_of_space' &&
          ' Auf dem Gerät ist kein Platz mehr frei.'}
      </p>
      {problem.action === 'save' && (
        <button type="button" onClick={() => void library.save()}>
          Erneut versuchen
        </button>
      )}
    </div>
  )
}
