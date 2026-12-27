import { registerPlugin } from '@capacitor/core'
import { toStorageError, type ResumeStorage, type StoredFile } from './storage'

/** Implemented by StoragePlugin.kt */
interface StoragePlugin {
  readAll(): Promise<{ files: StoredFile[] }>
  write(file: StoredFile): Promise<void>
  delete(file: { id: string }): Promise<void>
}

const plugin = registerPlugin<StoragePlugin>('Storage')

async function withKnownErrors<T>(call: Promise<T>): Promise<T> {
  try {
    return await call
  } catch (error) {
    throw toStorageError(error)
  }
}

export const nativeStorage: ResumeStorage = {
  readAll: async () => (await withKnownErrors(plugin.readAll())).files,
  write: (id, text) => withKnownErrors(plugin.write({ id, text })),
  delete: (id) => withKnownErrors(plugin.delete({ id }))
}
