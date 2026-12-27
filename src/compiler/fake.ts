import {
  toCompilerError,
  type CompileJob,
  type CompileResult,
  type Compiler
} from './compiler'

/**
 * Stands in for the real compiler in the browser. `?fail=<code>` in the
 * address makes every compile run fail with that code.
 */
export function createFakeCompiler(failWith: string | null): Compiler {
  return {
    prepare: () => Promise.resolve({ millis: 1 }),
    compile(job: CompileJob): Promise<CompileResult> {
      if (failWith) {
        return Promise.reject(
          toCompilerError({ code: failWith, message: 'fake failure' })
        )
      }
      return Promise.resolve({
        path: `/fake/${job.texDoc.length}.pdf`,
        pages: 1,
        missingCharacters: 0,
        millis: 1234,
        peakKb: 200 * 1024
      })
    }
  }
}
