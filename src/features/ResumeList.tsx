import type { Library, LibraryState } from '../storage/library'
import { open } from './route'

export const UNTITLED = 'Ohne Titel'

const LANGUAGES = { de: 'Deutsch', en: 'Englisch' }

// Chrome 69 does not know dateStyle and timeStyle
const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('de', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

export function ResumeList({
  state: { documents, unreadable },
  library
}: {
  state: LibraryState
  library: Library
}) {
  return (
    <>
      <h1>Lebensläufe</h1>
      <button
        type="button"
        onClick={() => {
          open('edit', library.create('de'))
        }}
      >
        Neuer Lebenslauf
      </button>
      {!documents.length && !unreadable.length && (
        <p>Du hast noch keinen Lebenslauf angelegt.</p>
      )}
      <ul className="resumes" aria-label="Lebensläufe">
        {documents.map((document) => {
          const title = document.title || UNTITLED
          return (
            <li key={document.id}>
              <button
                type="button"
                className="title"
                onClick={() => {
                  open('edit', document.id)
                }}
              >
                {title}
              </button>
              <p>
                {LANGUAGES[document.language]}, geändert am{' '}
                {formatDate(document.updatedAt)}
              </p>
              <button
                type="button"
                className="quiet"
                aria-label={`${title} duplizieren`}
                onClick={() => {
                  library.duplicate(document)
                }}
              >
                Duplizieren
              </button>
              <button
                type="button"
                className="quiet"
                aria-label={`${title} löschen`}
                onClick={() => {
                  open('delete', document.id)
                }}
              >
                Löschen
              </button>
            </li>
          )
        })}
        {unreadable.map(({ id, code }) => (
          <li key={id}>
            <strong>Nicht lesbarer Lebenslauf</strong>
            <p>
              {code === 'newer_version'
                ? 'Er wurde mit einer neueren Version der App gespeichert. Nach einem Update kannst du ihn wieder öffnen.'
                : 'Die Datei ist beschädigt.'}
            </p>
            <button
              type="button"
              className="quiet"
              aria-label="Nicht lesbaren Lebenslauf löschen"
              onClick={() => {
                open('delete', id)
              }}
            >
              Löschen
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
