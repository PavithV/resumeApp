/**
 * Files outside the app, through the dialogs of Android. The rest of the app
 * depends only on this file.
 */

export type ExchangeErrorCode =
  | 'too_large'
  | 'not_text'
  /** no app on the device can do it */
  | 'no_app'
  | 'out_of_space'
  | 'failed'

const CODES: string[] = [
  'too_large',
  'not_text',
  'no_app',
  'out_of_space'
] satisfies ExchangeErrorCode[]

export class ExchangeError extends Error {
  constructor(
    readonly code: ExchangeErrorCode,
    /** technical details */
    readonly details = ''
  ) {
    super(code)
    this.name = 'ExchangeError'
  }
}

export function toExchangeError(error: unknown): ExchangeError {
  if (error instanceof ExchangeError) {
    return error
  }
  const { code, message } = (error ?? {}) as {
    code?: unknown
    message?: unknown
  }
  return new ExchangeError(
    typeof code === 'string' && CODES.includes(code)
      ? (code as ExchangeErrorCode)
      : 'failed',
    String(message ?? error)
  )
}

export type TextFile = { name: string; text: string }

export interface Exchange {
  /** Lets the user choose a file. Undefined when they do not. */
  open(): Promise<TextFile | undefined>
  /** The user chooses the place. False when they do not. */
  save(file: TextFile): Promise<boolean>
  /** Hands the file to another app the user chooses */
  share(file: TextFile): Promise<void>
}
