import { useState } from 'react'
import {
  toExchangeError,
  type Exchange,
  type OutgoingFile
} from '../exchange/exchange'
import { useTexts } from '../i18n'

type Outcome = { text: string; isProblem: boolean }

/** Two buttons for a file, and below them how it went */
export function SaveAndShare({
  exchange,
  file,
  save,
  share
}: {
  exchange: Exchange
  /** only called when a button is used */
  file: () => OutgoingFile
  save: string
  share: string
}) {
  const texts = useTexts()
  const [outcome, setOutcome] = useState<Outcome>()

  const run = (work: Promise<string | undefined>, failed: string) => {
    setOutcome(undefined)
    work.then(
      (text) => {
        setOutcome(text ? { text, isProblem: false } : undefined)
      },
      (error: unknown) => {
        const reason = texts.exchangeErrors[toExchangeError(error).code]
        setOutcome({ text: `${failed} ${reason}`, isProblem: true })
      }
    )
  }

  return (
    <div>
      <div className="pair">
        <button
          type="button"
          onClick={() => {
            const saving = file()
            run(
              exchange
                .save(saving)
                .then((saved) =>
                  saved ? texts.fileSaved(saving.name) : undefined
                ),
              texts.fileNotSaved
            )
          }}
        >
          {save}
        </button>
        <button
          type="button"
          onClick={() => {
            run(
              exchange.share(file()).then(() => undefined),
              texts.fileNotShared
            )
          }}
        >
          {share}
        </button>
      </div>
      <p role="status">{!outcome?.isProblem && outcome?.text}</p>
      {outcome?.isProblem && (
        <p role="alert" className="problem">
          {outcome.text}
        </p>
      )}
    </div>
  )
}
