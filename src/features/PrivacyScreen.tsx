import { useTexts } from '../i18n'
import { goBack } from './route'

export function PrivacyScreen() {
  const texts = useTexts()
  return (
    <>
      <div className="bar">
        <div className="row">
          <button type="button" className="quiet" onClick={goBack}>
            {texts.back}
          </button>
        </div>
      </div>
      <h1 tabIndex={-1}>{texts.privacy}</h1>
      {texts.privacyText.map(({ heading, paragraphs }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </section>
      ))}
    </>
  )
}
