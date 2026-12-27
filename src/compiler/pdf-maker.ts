import type { ResumeDocument } from '../storage/document'
import getTemplateData from '../core/templates'
import {
  toCompilerError,
  type CompileResult,
  type Compiler,
  type CompilerError
} from './compiler'

export type PdfState =
  | { status: 'none' }
  | { status: 'working'; document: ResumeDocument }
  | { status: 'done'; document: ResumeDocument; pdf: CompileResult }
  | { status: 'failed'; document: ResumeDocument; error: CompilerError }

/** Whether both would give the same PDF. The title is not part of it. */
function isSamePdf(a: ResumeDocument, b: ResumeDocument) {
  return a.id === b.id && a.resume === b.resume && a.language === b.language
}

/**
 * Makes the PDF of one resume at a time and remembers the last one. It lives
 * as long as the page, so that leaving a screen does not end the work.
 */
export class PdfMaker {
  private state: PdfState = { status: 'none' }
  private readonly listeners = new Set<() => void>()
  /** Counts the jobs, because only the latest one matters */
  private latest = 0
  /** The compiler refuses a second job while one is running */
  private queue = Promise.resolve()

  constructor(private readonly compiler: Compiler) {}

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  readonly getState = () => this.state

  /** Does nothing when this PDF is there already or on its way */
  async create(document: ResumeDocument): Promise<void> {
    const { state } = this
    if (
      (state.status === 'working' || state.status === 'done') &&
      isSamePdf(state.document, document)
    ) {
      return
    }
    this.stop()
    const job = ++this.latest
    this.update({ status: 'working', document })
    const result = this.queue.then(() => this.run(document, job))
    this.queue = result.then((next) => {
      if (job === this.latest) {
        this.update(next)
      }
    })
    await this.queue
  }

  /** What was there before does not come back, the user can start again */
  cancel() {
    this.stop()
    this.latest++
    this.update({ status: 'none' })
  }

  private stop() {
    if (this.state.status === 'working') {
      // A job that is done by now does not mind
      this.compiler.cancel().catch(() => undefined)
    }
  }

  private async run(document: ResumeDocument, job: number): Promise<PdfState> {
    try {
      const { texDoc, opts } = getTemplateData(
        document.resume,
        document.language
      )
      await this.compiler.prepare()
      if (job !== this.latest) {
        return { status: 'none' }
      }
      const pdf = await this.compiler.compile({
        texDoc,
        inputs: opts.inputs ?? [],
        fonts: opts.fonts ?? []
      })
      return { status: 'done', document, pdf }
    } catch (error) {
      return { status: 'failed', document, error: toCompilerError(error) }
    }
  }

  private update(state: PdfState) {
    this.state = state
    this.listeners.forEach((listener) => {
      listener()
    })
  }
}

/** The state of the PDF for exactly this content */
export function stateFor(state: PdfState, document: ResumeDocument): PdfState {
  return state.status !== 'none' && isSamePdf(state.document, document)
    ? state
    : { status: 'none' }
}
