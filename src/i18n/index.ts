import { useSyncExternalStore } from 'react'
import { de, type Texts } from './de'
import { en } from './en'

export type { Texts }

/** Android allows to change the language while the app is open */
function subscribe(listener: () => void) {
  window.addEventListener('languagechange', listener)
  return () => {
    window.removeEventListener('languagechange', listener)
  }
}

/** Language of the app, taken from the device. The PDF has its own. */
export function useLanguage(): 'de' | 'en' {
  return useSyncExternalStore(subscribe, () =>
    /^de\b/i.test(navigator.language) ? 'de' : 'en'
  )
}

export function useTexts(): Texts {
  return { de, en }[useLanguage()]
}
