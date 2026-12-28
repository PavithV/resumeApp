import { useEffect, useState } from 'react'
import { useTexts } from '../i18n'
import { GROUPS, type Licenses, type Part } from './licenses'
import { Icon } from './Icon'
import { TopBar } from './TopBar'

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
      <TopBar title={<h1 tabIndex={-1}>{texts.licenses}</h1>} />
      <p className="card">{texts.licensesText}</p>
      {licenses === 'failed' ? (
        <p role="alert" className="problem">
          {texts.licensesFailed}
        </p>
      ) : (
        licenses &&
        GROUPS.map((group) => (
          <section className="card" key={group}>
            <h2>{texts.licenseGroups[group]}</h2>
            <ul className="rows ordered licenses">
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
        <span className="content">
          {name} {version} <small>{license}</small>
        </span>
        <Icon name="down" isSmall />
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
