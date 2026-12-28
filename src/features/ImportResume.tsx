import { useState, type ReactNode } from 'react'
import { toExchangeError, type Exchange } from '../exchange/exchange'
import { useLanguage, useTexts, type Texts } from '../i18n'
import type { Library } from '../storage/library'
import { importResume } from '../storage/transfer'
import { describeFileField } from './editor/editor'

type Result =
  | { status: 'reading' }
  | { status: 'done'; title: string; unused: string[] }
  | { status: 'failed'; code: keyof Texts['importErrors']; fields: string[] }

const MAX_FIELDS = 10

/** Always makes a new resume, so that no file can replace what is there */
export function ImportResume({
  library,
  exchange,
  children
}: {
  library: Library
  exchange: Exchange
  /** a button next to the one for the import */
  children: ReactNode
}) {
  const texts = useTexts()
  const language = useLanguage()
  const [result, setResult] = useState<Result>()

  const start = async (): Promise<Result | undefined> => {
    const file = await exchange.open()
    if (!file) {
      return undefined
    }
    const read = importResume(file.name, file.text)
    if (!read.ok) {
      const fields = 'fields' in read ? read.fields : []
      return { status: 'failed', code: read.code, fields }
    }
    const id = library.create(
      read.language ?? language,
      read.title || texts.resume,
      read.resume
    )
    // Not that of the file, which may be taken already
    const title =
      library.getState().documents.find((document) => document.id === id)
        ?.title ?? ''
    return { status: 'done', title, unused: read.unused }
  }

  return (
    <>
      <div className="pair by-content">
        {children}
        <button
          type="button"
          disabled={result?.status === 'reading'}
          onClick={() => {
            setResult({ status: 'reading' })
            start().then(setResult, (error: unknown) => {
              const { code } = toExchangeError(error)
              setResult({ status: 'failed', code, fields: [] })
            })
          }}
        >
          {texts.importResume}
        </button>
      </div>
      <div role="status">
        {result?.status === 'reading' && (
          <p className="card">{texts.importing}</p>
        )}
        {result?.status === 'done' && (
          <div className="card message">
            <p>{texts.imported(result.title)}</p>
            <Fields intro={texts.unusedFields} paths={result.unused} />
          </div>
        )}
      </div>
      {result?.status === 'failed' && (
        <div role="alert" className="problem">
          <p>{texts.notImported}</p>
          {result.fields.length ? (
            <Fields
              intro={texts.importErrors[result.code]}
              paths={result.fields}
            />
          ) : (
            <p>{texts.importErrors[result.code]}</p>
          )}
        </div>
      )}
    </>
  )
}

function Fields({ intro, paths }: { intro: string; paths: string[] }) {
  const texts = useTexts()
  const names = [
    ...new Set(paths.map((path) => describeFileField(path, texts)))
  ]
  const hidden = names.length - MAX_FIELDS
  return names.length ? (
    <>
      <p>{intro}</p>
      <ul>
        {names.slice(0, MAX_FIELDS).map((name) => (
          <li key={name}>{name}</li>
        ))}
        {hidden > 0 && <li>{texts.more(hidden)}</li>}
      </ul>
    </>
  ) : null
}
