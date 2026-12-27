import type { FormValues, Language } from '../core/types'
import {
  copyTitle,
  freeTitle,
  newDocument,
  readDocument,
  writeDocument,
  type ResumeDocument
} from './document'
import {
  toStorageError,
  type ResumeStorage,
  type StorageErrorCode
} from './storage'

/** Changes wait this long at most, so that not every letter is a file */
export const SAVE_DELAY_MILLIS = 500

/** Files that cannot be read stay in the list, nothing is deleted silently */
export type UnreadableFile = { id: string; code: 'damaged' | 'newer_version' }

export type LibraryState = {
  status: 'loading' | 'ready' | 'failed'
  /** last changed first */
  documents: ResumeDocument[]
  unreadable: UnreadableFile[]
  /** false while a change is only in memory */
  saved: boolean
  /** why the last attempt to save or delete failed */
  problem?: { action: 'save' | 'delete'; code: StorageErrorCode }
}

/**
 * All resumes on the device. Every change shows at once and reaches the
 * storage a moment later. Android may end the page at any time, so nothing
 * waits for the user to leave a screen.
 */
export class Library {
  private state: LibraryState = {
    status: 'loading',
    documents: [],
    unreadable: [],
    saved: true
  }
  private readonly listeners = new Set<() => void>()
  private readonly unsaved = new Set<string>()
  private timer: ReturnType<typeof setTimeout> | undefined
  /** Access to the storage happens one after the other */
  private queue = Promise.resolve()

  constructor(private readonly storage: ResumeStorage) {}

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  readonly getState = () => this.state

  async load(): Promise<void> {
    this.update({ status: 'loading' })
    try {
      const documents: ResumeDocument[] = []
      const unreadable: UnreadableFile[] = []
      for (const { id, text } of await this.storage.readAll()) {
        const result = readDocument(id, text)
        if (result.ok) {
          documents.push(result.document)
        } else {
          unreadable.push({ id, code: result.code })
        }
      }
      this.update({ status: 'ready', documents, unreadable })
    } catch {
      this.update({ status: 'failed' })
    }
  }

  /** Returns the ID of the new resume */
  create(language: Language, title: string, resume?: FormValues): string {
    return this.add(
      newDocument(freeTitle(title, this.titles()), language, resume)
    )
  }

  /** copy: the word for it in the language of the app */
  duplicate({ title, language, resume }: ResumeDocument, copy: string) {
    this.add(
      newDocument(copyTitle(title, this.titles(), copy), language, resume)
    )
  }

  /** The function gets the latest state, which the screen may not show yet */
  change(
    id: string,
    change: (
      document: ResumeDocument
    ) => Partial<Pick<ResumeDocument, 'title' | 'language' | 'resume'>>
  ) {
    const document = this.find(id)
    if (!document) {
      return
    }
    const updatedAt = new Date().toISOString()
    this.put({ ...document, ...change(document), updatedAt })
    // Not started again by the next letter: someone who types without a
    // pause would otherwise never be saved
    this.timer ??= setTimeout(() => void this.save(), SAVE_DELAY_MILLIS)
  }

  async delete(id: string): Promise<void> {
    const done = await this.inOrder('delete', async () => {
      await this.storage.delete(id)
      this.unsaved.delete(id)
      this.update({
        documents: this.state.documents.filter((other) => other.id !== id),
        unreadable: this.state.unreadable.filter((other) => other.id !== id)
      })
    })
    // There may be enough space now
    if (done && this.unsaved.size) {
      await this.save()
    }
  }

  /** Writes all changes now. What fails stays unsaved for the next attempt. */
  async save(): Promise<void> {
    clearTimeout(this.timer)
    this.timer = undefined
    if (!this.unsaved.size) {
      return
    }
    await this.inOrder('save', async () => {
      for (const id of [...this.unsaved]) {
        const document = this.find(id)
        // First, so that a change during the write is not taken for saved
        this.unsaved.delete(id)
        try {
          if (document) {
            await this.storage.write(id, writeDocument(document))
          }
        } catch (error) {
          this.unsaved.add(id)
          throw error
        }
      }
    })
  }

  private add(document: ResumeDocument): string {
    this.put(document)
    void this.save()
    return document.id
  }

  private put(document: ResumeDocument) {
    this.unsaved.add(document.id)
    this.update({
      documents: [
        document,
        ...this.state.documents.filter(({ id }) => id !== document.id)
      ]
    })
  }

  private find(id: string) {
    return this.state.documents.find((document) => document.id === id)
  }

  private titles() {
    return this.state.documents.map(({ title }) => title)
  }

  /** Returns whether the work succeeded */
  private inOrder(
    action: 'save' | 'delete',
    work: () => Promise<void>
  ): Promise<boolean> {
    const result = this.queue.then(work).then(
      () => {
        this.update({ problem: undefined })
        return true
      },
      (error: unknown) => {
        const { code } = toStorageError(error)
        this.update({ problem: { action, code } })
        return false
      }
    )
    this.queue = result.then(() => undefined)
    return result
  }

  private update(change: Partial<LibraryState>) {
    const state = { ...this.state, ...change }
    this.state = {
      ...state,
      saved: !this.unsaved.size,
      documents: [...state.documents].sort((a, b) =>
        a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0
      )
    }
    this.listeners.forEach((listener) => {
      listener()
    })
  }
}
