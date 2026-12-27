import { registerPlugin } from '@capacitor/core'
import {
  toExchangeError,
  type Exchange,
  type OutgoingFile,
  type TextFile
} from './exchange'

/** Implemented by ExchangePlugin.kt */
interface ExchangePlugin {
  open(): Promise<{ file?: TextFile }>
  /** Keeps the file ready for the calls below */
  stage(file: TextFile): Promise<void>
  /** The same for the last PDF, which the compiler has left on the device */
  stagePdf(file: { name: string }): Promise<void>
  save(file: { name: string }): Promise<{ saved: boolean }>
  share(file: { name: string }): Promise<void>
}

const plugin = registerPlugin<ExchangePlugin>('Exchange')

async function withKnownErrors<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call()
  } catch (error) {
    throw toExchangeError(error)
  }
}

const stage = (file: OutgoingFile) =>
  'text' in file ? plugin.stage(file) : plugin.stagePdf({ name: file.name })

/**
 * The text goes ahead on its own. Capacitor hands the arguments of a call that
 * opens a dialog to Android, which ends the app when they are too long.
 */
export const nativeExchange: Exchange = {
  open: () => withKnownErrors(async () => (await plugin.open()).file),
  save: (file) =>
    withKnownErrors(async () => {
      await stage(file)
      return (await plugin.save({ name: file.name })).saved
    }),
  share: (file) =>
    withKnownErrors(async () => {
      await stage(file)
      await plugin.share({ name: file.name })
    })
}
