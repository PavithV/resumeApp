import type { Library, LibraryState } from '../storage/library'
import type { Exchange } from '../exchange/exchange'
import { useLanguage, useTexts } from '../i18n'
import { ImportResume } from './ImportResume'
import { Icon } from './Icon'
import { ListItem, TitledItem } from './ListItem'
import { navigate } from './route'
import { TopBar } from './TopBar'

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
      <TopBar isFirst title={<h1 tabIndex={-1}>{texts.resumes}</h1>} />
      <ImportResume library={library} exchange={exchange}>
        <button
          type="button"
          className="primary"
          onClick={() => {
            navigate({
              screen: 'edit',
              id: library.create(language, texts.resume)
            })
          }}
        >
          <Icon name="plus" />
          {texts.newResume}
        </button>
      </ImportResume>
      <div className="card">
        {!documents.length && !unreadable.length ? (
          <p>{texts.noResumes}</p>
        ) : (
          <ul className="rows ordered resumes" aria-label={texts.resumes}>
            {documents.map((document) => {
              const title = document.title || texts.untitled
              return (
                <li key={document.id}>
                  <div className="content">
                    <TitledItem
                      name={title}
                      details={texts.changed(
                        texts.languages[document.language],
                        formatDate(document.updatedAt, texts.locale)
                      )}
                      onOpen={() => {
                        navigate({ screen: 'edit', id: document.id })
                      }}
                    />
                  </div>
                  <div className="tools">
                    <button
                      type="button"
                      className="bare"
                      aria-label={texts.duplicateItem(title)}
                      onClick={() => {
                        library.duplicate(document, texts.copy)
                      }}
                    >
                      <Icon name="copy" />
                    </button>
                    <DeleteButton
                      id={document.id}
                      label={texts.deleteItem(title)}
                    />
                  </div>
                </li>
              )
            })}
            {unreadable.map(({ id, code }) => (
              <li key={id}>
                <div className="content fixed-item">
                  <p>{texts.unreadable}</p>
                  <p className="hint">
                    {code === 'newer_version'
                      ? texts.newerVersion
                      : texts.damaged}
                  </p>
                </div>
                <div className="tools">
                  <DeleteButton id={id} label={texts.deleteUnreadable} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card">
        <div className="rows">
          <ListItem
            name={texts.about}
            onOpen={() => {
              navigate({ screen: 'about' })
            }}
          />
        </div>
      </div>
    </>
  )
}

function DeleteButton({ id, label }: { id: string; label: string }) {
  return (
    <button
      type="button"
      className="bare"
      aria-label={label}
      onClick={() => {
        navigate({ screen: 'delete', id })
      }}
    >
      <Icon name="delete" />
    </button>
  )
}
