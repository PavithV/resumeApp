import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import { App } from './App'
import type { Compiler } from './compiler/compiler'
import { PdfMaker } from './compiler/pdf-maker'
import type { Exchange } from './exchange/exchange'
import { watchKeyboard } from './features/keyboard'
import { restoreScreen } from './features/route'
import { Library } from './storage/library'
import type { ResumeStorage } from './storage/storage'
import './style.css'

async function loadDevice(): Promise<{
  compiler: Compiler
  storage: ResumeStorage
  exchange: Exchange
}> {
  if (import.meta.env.DEV) {
    const { createFakeCompiler } = await import('./compiler/fake')
    const { createFakeStorage } = await import('./storage/fake')
    const { createFakeExchange } = await import('./exchange/fake')
    const failing = new URLSearchParams(location.search)
    return {
      compiler: createFakeCompiler(failing.get('fail')),
      storage: createFakeStorage(failing.get('storage')),
      exchange: createFakeExchange(failing.get('exchange'))
    }
  }
  const { nativeCompiler } = await import('./compiler/native')
  const { nativeStorage } = await import('./storage/native')
  const { nativeExchange } = await import('./exchange/native')
  return {
    compiler: nativeCompiler,
    storage: nativeStorage,
    exchange: nativeExchange
  }
}

const root = document.getElementById('root')
if (!root) {
  throw new Error('index.html has no #root')
}

watchKeyboard()
void loadDevice().then(({ compiler, storage, exchange }) => {
  const library = new Library(storage)
  const maker = new PdfMaker(compiler)
  const stop = library.subscribe(() => {
    if (library.getState().status === 'ready') {
      stop()
      restoreScreen(library.getState())
    }
  })
  // The first PDF is ready sooner. When it fails, the next attempt says why.
  void library.load().then(() => compiler.prepare().catch(() => undefined))

  // Android may end an app in the background without telling it
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void library.save()
    }
  })

  createRoot(root).render(
    <StrictMode>
      <App
        compiler={compiler}
        maker={maker}
        library={library}
        exchange={exchange}
      />
    </StrictMode>
  )
})
