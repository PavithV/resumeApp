import { useEffect, useRef, useState } from 'react'
import {
  toExchangeError,
  type Exchange,
  type OutgoingFile
} from '../exchange/exchange'
import { useTexts } from '../i18n'
import { Icon } from './Icon'

type Outcome = { text: string; isProblem: boolean }

/** Two buttons for a file, and below them how it went */
export function SaveAndShare({
  exchange,
  file,
  save,
  share,
  isMain = false
}: {
  exchange: Exchange
  /** only called when a button is used */
  file: () => OutgoingFile
  save: string
  share: string
  /** Saving is what the screen is for */
  isMain?: boolean
}) {
  const texts = useTexts()
  const [outcome, setOutcome] = useState<Outcome>()
  const message = useRef<HTMLDivElement>(null)

  // Appears at the end of the screen, where the bar for the PDF would hide it
  useEffect(() => {
    if (outcome) {
      message.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [outcome])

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
      <div className="pair by-content">
        <button
          type="button"
          className={isMain ? 'primary' : undefined}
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
          {isMain && <Icon name="save" />}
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
      <div className="outcome" ref={message}>
        <p role="status">{!outcome?.isProblem && outcome?.text}</p>
        {outcome?.isProblem && (
          <p role="alert" className="problem">
            {outcome.text}
          </p>
        )}
      </div>
    </div>
  )
}
