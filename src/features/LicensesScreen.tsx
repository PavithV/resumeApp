import { useEffect, useState } from 'react'
import { useTexts } from '../i18n'
import { GROUPS, type Licenses, type Part } from './licenses'
import { goBack } from './route'

/** Everything the app consists of. The list is a file inside the app. */
export function LicensesScreen() {
  const texts = useTexts()
  const [licenses, setLicenses] = useState<Licenses | 'failed'>()
  useEffect(() => {
    fetch('/licenses.json')
      .then((response) => response.json())
      .then(
        (value) => {
          setLicenses(value as Licenses)
        },
        () => {
          setLicenses('failed')
        }
      )
  }, [])

  return (
    <>
      <div className="bar">
        <div className="row">
          <button type="button" className="quiet" onClick={goBack}>
            {texts.back}
          </button>
        </div>
      </div>
      <h1 tabIndex={-1}>{texts.licenses}</h1>
      <p>{texts.licensesText}</p>
      {licenses === 'failed' ? (
        <p role="alert">{texts.licensesFailed}</p>
      ) : (
        licenses &&
        GROUPS.map((group) => (
          <section key={group}>
            <h2>{texts.licenseGroups[group]}</h2>
            <ul className="licenses">
              {licenses.groups[group].map((part) => (
                <li key={`${part.name} ${part.version ?? ''} ${part.license}`}>
                  <PartLicense part={part} texts={licenses.texts} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  )
}

function PartLicense({
  part: { name, version, license, url, notice, texts },
  texts: all
}: {
  part: Part
  texts: string[]
}) {
  // Hundreds of long texts would make the page slow
  const [isOpen, setOpen] = useState(false)
  return (
    <details
      onToggle={(event) => {
        setOpen(event.currentTarget.open)
      }}
    >
      <summary>
        {name} {version} <small>{license}</small>
      </summary>
      {isOpen && (
        <>
          {url && (
            <p>
              <a href={url}>{url}</a>
            </p>
          )}
          {notice && <p className="notice">{notice}</p>}
          {texts.map((text) => (
            <pre key={text} lang="en">
              {all[text]}
            </pre>
          ))}
        </>
      )}
    </details>
  )
}
