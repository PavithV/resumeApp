import {
  CompilerError,
  toCompilerError,
  type CompileJob,
  type CompileResult,
  type Compiler
} from './compiler'

/**
 * Stands in for the real compiler in the browser. `?fail=<code>` in the
 * address makes every compile run fail with that code, `slow` makes it wait
 * until it is cancelled, and `pages` keeps the pages from being drawn.
 */
export function createFakeCompiler(failWith: string | null): Compiler {
  let cancel: (() => void) | undefined
  let job = ''

  return {
    prepare: () => Promise.resolve({ millis: 1 }),
    compile({ texDoc }: CompileJob): Promise<CompileResult> {
      if (failWith === 'slow') {
        return new Promise((_, reject) => {
          cancel = () => {
            reject(new CompilerError('cancelled'))
          }
        })
      }
      if (failWith && failWith !== 'pages') {
        return Promise.reject(
          toCompilerError({ code: failWith, message: 'fake failure' })
        )
      }
      job = texDoc
      return Promise.resolve({
        path: `/fake/${texDoc.length}.pdf`,
        pages: 2,
        missingCharacters: 0,
        millis: 1234,
        peakKb: 200 * 1024
      })
    },
    cancel: () => {
      cancel?.()
      return Promise.resolve()
    },
    drawPage: (page) =>
      failWith === 'pages'
        ? Promise.reject(new CompilerError('crashed'))
        : Promise.resolve(drawFake(`${page + 1}: ${job.length}`))
  }
}

function drawFake(text: string) {
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297">
    <rect width="210" height="297" fill="#fff"/>
    <text x="20" y="40" font-size="16">${text}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(image)}`
}
