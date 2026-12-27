import {
  toExchangeError,
  type Exchange,
  type ExchangeErrorCode,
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
    save: ({ name, text }) =>
      attempt(() => {
        refuse()
        if (!outcome) {
          download(name, text)
        }
        return !outcome
      }),
    share: ({ name, text }) =>
      attempt(() => {
        refuse()
        download(`shared ${name}`, text)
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

function download(name: string, text: string) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(
    new Blob([text], { type: 'application/json' })
  )
  link.click()
}
