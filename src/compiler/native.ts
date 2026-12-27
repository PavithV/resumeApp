import { Capacitor, registerPlugin } from '@capacitor/core'
import {
  toCompilerError,
  type CompileJob,
  type CompileResult,
  type Compiler
} from './compiler'

/** Implemented by CompilerPlugin.kt */
interface CompilerPlugin {
  prepare(): Promise<{ millis: number }>
  compile(job: CompileJob): Promise<CompileResult>
  cancel(): Promise<void>
  drawPage(options: { page: number }): Promise<{ path: string }>
}

const plugin = registerPlugin<CompilerPlugin>('Compiler')

async function withKnownErrors<T>(call: Promise<T>): Promise<T> {
  try {
    return await call
  } catch (error) {
    throw toCompilerError(error)
  }
}

export const nativeCompiler: Compiler = {
  prepare: () => withKnownErrors(plugin.prepare()),
  compile: (job) => withKnownErrors(plugin.compile(job)),
  cancel: () => withKnownErrors(plugin.cancel()),
  drawPage: async (page) => {
    const { path } = await withKnownErrors(plugin.drawPage({ page }))
    return Capacitor.convertFileSrc(path)
  }
}
