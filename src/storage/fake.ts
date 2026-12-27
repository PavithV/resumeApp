import { StorageError, type ResumeStorage } from './storage'

const PREFIX = 'resume/'

/**
 * Stands in for the files of the app in the browser. `?storage=<name>` in the
 * address makes the call with that name fail: readAll, write or delete.
 */
export function createFakeStorage(failing: string | null): ResumeStorage {
  const call = <T>(name: keyof ResumeStorage, work: () => T) =>
    failing === name
      ? Promise.reject(new StorageError('out_of_space', 'fake failure'))
      : Promise.resolve(work())

  return {
    readAll: () =>
      call('readAll', () =>
        Object.keys(localStorage)
          .filter((key) => key.startsWith(PREFIX))
          .map((key) => ({
            id: key.slice(PREFIX.length),
            text: localStorage.getItem(key) ?? ''
          }))
      ),
    write: (id, text) =>
      call('write', () => {
        localStorage.setItem(PREFIX + id, text)
      }),
    delete: (id) =>
      call('delete', () => {
        localStorage.removeItem(PREFIX + id)
      })
  }
}
