import {
  toExchangeError,
  type Exchange,
  type ExchangeErrorCode,
  type OutgoingFile,
  type TextFile
} from './exchange'

/**
 * Stands in for the dialogs of Android in the browser: files are chosen with
 * those of the browser, and what is saved or shared is downloaded.
 * `?exchange=<code>` in the address makes every call fail, and
 * `?exchange=cancel` is a user who closes every dialog.
 */
export function createFakeExchange(outcome: string | null): Exchange {
  const refuse = () => {
    if (outcome && outcome !== 'cancel') {
      throw toExchangeError({ code: outcome as ExchangeErrorCode })
    }
  }
  return {
    open: async () => {
      refuse()
      return outcome ? undefined : choose()
    },
    save: (file) =>
      attempt(() => {
        refuse()
        if (!outcome) {
          download(file)
        }
        return !outcome
      }),
    share: (file) =>
      attempt(() => {
        refuse()
        download({ ...file, name: `shared ${file.name}` })
      })
  }
}

const attempt = <T>(work: () => T) =>
  new Promise<T>((resolve) => {
    resolve(work())
  })

function choose() {
  return new Promise<TextFile | undefined>((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (file) {
        file
          .text()
          .then((text) => {
            resolve({ name: file.name, text })
          })
          .catch(reject)
      } else {
        resolve(undefined)
      }
    })
    input.click()
  })
}

function download(file: OutgoingFile) {
  const [content, type] =
    'text' in file
      ? [file.text, 'application/json']
      : [`%PDF ${file.pdf.path}`, 'application/pdf']
  const link = document.createElement('a')
  link.download = file.name
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.click()
}
