import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import type { Compiler } from './compiler/compiler'
import './style.css'

async function loadCompiler(): Promise<Compiler> {
  if (import.meta.env.DEV) {
    const { createFakeCompiler } = await import('./compiler/fake')
    return createFakeCompiler(new URLSearchParams(location.search).get('fail'))
  }
  const { nativeCompiler } = await import('./compiler/native')
  return nativeCompiler
}

const root = document.getElementById('root')
if (!root) {
  throw new Error('index.html has no #root')
}

void loadCompiler().then((compiler) => {
  createRoot(root).render(
    <StrictMode>
      <App compiler={compiler} />
    </StrictMode>
  )
})
