import type { Library, LibraryState } from '../storage/library'
import type { Exchange } from '../exchange/exchange'
import { useLanguage, useTexts } from '../i18n'
import { ImportResume } from './ImportResume'
import { navigate } from './route'

// Chrome 69 does not know dateStyle and timeStyle
const formatDate = (iso: string, locale: string) =>
  new Date(iso).toLocaleString(locale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

export function ResumeList({
  state: { documents, unreadable },
  library,
  exchange
}: {
  state: LibraryState
  library: Library
  exchange: Exchange
}) {
  const texts = useTexts()
  const language = useLanguage()
  return (
    <>
      <h1 tabIndex={-1}>{texts.resumes}</h1>
      <button
        type="button"
        onClick={() => {
          navigate({
            screen: 'edit',
            id: library.create(language, texts.resume)
          })
        }}
      >
        {texts.newResume}
      </button>
      <ImportResume library={library} exchange={exchange} />
      {!documents.length && !unreadable.length && <p>{texts.noResumes}</p>}
      <ul className="resumes" aria-label={texts.resumes}>
        {documents.map((document) => {
          const title = document.title || texts.untitled
          return (
            <li key={document.id}>
              <button
                type="button"
                className="title"
                onClick={() => {
                  navigate({ screen: 'edit', id: document.id })
                }}
              >
                {title}
              </button>
              <p>
                {texts.changed(
                  texts.languages[document.language],
                  formatDate(document.updatedAt, texts.locale)
                )}
              </p>
              <button
                type="button"
                className="quiet"
                aria-label={texts.duplicateItem(title)}
                onClick={() => {
                  library.duplicate(document, texts.copy)
                }}
              >
                {texts.duplicate}
              </button>
              <button
                type="button"
                className="quiet"
                aria-label={texts.deleteItem(title)}
                onClick={() => {
                  navigate({ screen: 'delete', id: document.id })
                }}
              >
                {texts.delete}
              </button>
            </li>
          )
        })}
        {unreadable.map(({ id, code }) => (
          <li key={id}>
            <strong>{texts.unreadable}</strong>
            <p>
              {code === 'newer_version' ? texts.newerVersion : texts.damaged}
            </p>
            <button
              type="button"
              className="quiet"
              aria-label={texts.deleteUnreadable}
              onClick={() => {
                navigate({ screen: 'delete', id })
              }}
            >
              {texts.delete}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          navigate({ screen: 'about' })
        }}
      >
        {texts.about}
      </button>
    </>
  )
}
