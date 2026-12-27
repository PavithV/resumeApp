import type { ResumeDocument } from '../storage/document'
import type { Library } from '../storage/library'
import { goBack } from './route'

const MAX_TITLE_LENGTH = 100

/** Step 5 of the plan adds the sections of the resume here */
export function ResumeScreen({
  document,
  saved,
  library
}: {
  document: ResumeDocument
  saved: boolean
  library: Library
}) {
  return (
    <>
      {/* At the top, the keyboard would cover it below the fields */}
      <div className="bar">
        <button type="button" className="quiet" onClick={goBack}>
          Zurück
        </button>
        <span>{saved ? 'Gespeichert' : 'Noch nicht gespeichert'}</span>
      </div>
      <h1>Lebenslauf bearbeiten</h1>
      <label>
        Titel
        <input
          value={document.title}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => {
            library.change(document.id, { title: event.target.value })
          }}
        />
      </label>
      <p className="hint">Nur für dich, der Titel steht nicht im PDF.</p>
      <label>
        Sprache im PDF
        <select
          value={document.language}
          onChange={(event) => {
            library.change(document.id, {
              language: event.target.value === 'en' ? 'en' : 'de'
            })
          }}
        >
          <option value="de">Deutsch</option>
          <option value="en">Englisch</option>
        </select>
      </label>
    </>
  )
}
