import { version } from '../../package.json'
import { useTexts } from '../i18n'
import { goBack, navigate } from './route'

export const SOURCE_CODE = 'https://github.com/PavithV/resumeApp'

export function AboutScreen() {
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
      <h1 tabIndex={-1}>{texts.about}</h1>
      <p>{texts.aboutText}</p>
      <p>{texts.version(version)}</p>
      <p>{texts.freeSoftware}</p>
      <p>
        {texts.sourceCode}: <a href={SOURCE_CODE}>{SOURCE_CODE}</a>
      </p>
      {(['licenses', 'privacy'] as const).map((screen) => (
        <button
          key={screen}
          type="button"
          className="quiet"
          onClick={() => {
            navigate({ screen })
          }}
        >
          {texts[screen]}
        </button>
      ))}
    </>
  )
}
