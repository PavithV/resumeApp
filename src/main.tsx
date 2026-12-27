import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import type { Compiler } from './compiler/compiler'
import { PdfMaker } from './compiler/pdf-maker'
import { restoreScreen } from './features/route'
import { Library } from './storage/library'
import type { ResumeStorage } from './storage/storage'
import './style.css'

async function loadDevice(): Promise<{
  compiler: Compiler
  storage: ResumeStorage
}> {
  if (import.meta.env.DEV) {
    const { createFakeCompiler } = await import('./compiler/fake')
    const { createFakeStorage } = await import('./storage/fake')
    const failing = new URLSearchParams(location.search)
    return {
      compiler: createFakeCompiler(failing.get('fail')),
      storage: createFakeStorage(failing.get('storage'))
    }
  }
  const { nativeCompiler } = await import('./compiler/native')
  const { nativeStorage } = await import('./storage/native')
  return { compiler: nativeCompiler, storage: nativeStorage }
}

const root = document.getElementById('root')
if (!root) {
  throw new Error('index.html has no #root')
}

void loadDevice().then(({ compiler, storage }) => {
  const library = new Library(storage)
  const maker = new PdfMaker(compiler)
  const stop = library.subscribe(() => {
    if (library.getState().status === 'ready') {
      stop()
      restoreScreen(library.getState())
    }
  })
  void library.load()

  // Android may end an app in the background without telling it
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void library.save()
    }
  })

  createRoot(root).render(
    <StrictMode>
      <App compiler={compiler} maker={maker} library={library} />
    </StrictMode>
  )
})
