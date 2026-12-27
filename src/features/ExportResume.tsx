import { useState } from 'react'
import { toExchangeError, type Exchange } from '../exchange/exchange'
import { useTexts } from '../i18n'
import type { ResumeDocument } from '../storage/document'
import { exportResume, fileName } from '../storage/transfer'

type Outcome = { text: string; isProblem: boolean }

/** The only backup there is, because nothing leaves the device by itself */
export function ExportResume({
  document,
  isTooLong,
  exchange
}: {
  document: ResumeDocument
  isTooLong: boolean
  exchange: Exchange
}) {
  const texts = useTexts()
  const [outcome, setOutcome] = useState<Outcome>()
  const name = fileName(document.title, texts.resume)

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
    <>
      <h2>{texts.backup}</h2>
      <p className="hint">{texts.backupHint}</p>
      {isTooLong && <p className="hint warning">{texts.backupTooLong}</p>}
      <button
        type="button"
        className="quiet"
        onClick={() => {
          const file = { name, text: exportResume(document) }
          run(
            exchange
              .save(file)
              .then((saved) => (saved ? texts.fileSaved(name) : undefined)),
            texts.fileNotSaved
          )
        }}
      >
        {texts.saveJson}
      </button>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          const file = { name, text: exportResume(document) }
          run(
            exchange.share(file).then(() => undefined),
            texts.fileNotShared
          )
        }}
      >
        {texts.shareJson}
      </button>
      <p role="status">{!outcome?.isProblem && outcome?.text}</p>
      {outcome?.isProblem && (
        <p role="alert" className="problem">
          {outcome.text}
        </p>
      )}
    </>
  )
}
