/**
 * Where the resumes are kept: one text file for each. The rest of the app
 * depends only on this file.
 */

export type StorageErrorCode = 'out_of_space' | 'failed'

export class StorageError extends Error {
  constructor(
    readonly code: StorageErrorCode,
    /** technical details */
    readonly details = ''
  ) {
    super(code)
    this.name = 'StorageError'
  }
}

export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) {
    return error
  }
  const { code, message } = (error ?? {}) as {
    code?: unknown
    message?: unknown
  }
  return new StorageError(
    code === 'out_of_space' ? code : 'failed',
    String(message ?? error)
  )
}

export interface StoredFile {
  id: string
  text: string
}

export interface ResumeStorage {
  readAll(): Promise<StoredFile[]>
  /** Replaces the file as a whole. When this fails, the old one stays. */
  write(id: string, text: string): Promise<void>
  delete(id: string): Promise<void>
}
