/**
 * Everything the app knows about turning LaTeX into a PDF. The user interface
 * depends only on this file, so the compiler behind it can be replaced.
 */

export const COMPILER_ERROR_CODES = [
  'not_ready',
  'cancelled',
  'timeout',
  'out_of_space',
  'out_of_memory',
  'latex_error',
  'crashed'
] as const

export type CompilerErrorCode = (typeof COMPILER_ERROR_CODES)[number]

export class CompilerError extends Error {
  constructor(
    readonly code: CompilerErrorCode,
    /** technical details, only shown on request */
    readonly details = ''
  ) {
    super(code)
    this.name = 'CompilerError'
  }
}

export function toCompilerError(error: unknown): CompilerError {
  if (error instanceof CompilerError) {
    return error
  }
  const { code, message } = (error ?? {}) as {
    code?: unknown
    message?: unknown
  }
  const known = COMPILER_ERROR_CODES.find((item) => item === code)
  return new CompilerError(known ?? 'crashed', String(message ?? error))
}

export interface CompileJob {
  /** a complete LaTeX document */
  texDoc: string
  /** files the document needs, as paths inside the app's web folder */
  inputs: string[]
  /** like inputs, but placed in the `fonts` folder next to the document */
  fonts: string[]
}

export interface CompileResult {
  /** location of the PDF on the device */
  path: string
  pages: number
  /** characters that no font could show */
  missingCharacters: number
  /** time for the whole job as seen by the app */
  millis: number
  /** highest memory use of the compiler */
  peakKb: number
}

export interface Compiler {
  /**
   * Unpacks the TeX files. Does nothing when they are already there. Another
   * call may come at any time and waits for this one.
   */
  prepare(): Promise<{ millis: number }>
  /**
   * Replaces the last PDF, but only when everything went well. A job that is
   * still running is cancelled.
   */
  compile(job: CompileJob): Promise<CompileResult>
  /** Makes a running compile call fail with the code cancelled */
  cancel(): Promise<void>
  /** Address of an image of a page in the last PDF, the first one is 0 */
  drawPage(page: number): Promise<string>
}
