import { useTexts } from '../i18n'
import { TopBar } from './TopBar'

export function PrivacyScreen() {
  const texts = useTexts()
  return (
    <>
      <TopBar title={<h1 tabIndex={-1}>{texts.privacy}</h1>} />
      {texts.privacyText.map(({ heading, paragraphs }) => (
        <section className="card" key={heading}>
          <h2>{heading}</h2>
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </section>
      ))}
    </>
  )
}
