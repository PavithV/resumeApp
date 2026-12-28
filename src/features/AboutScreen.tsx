import { version } from '../../package.json'
import { useTexts } from '../i18n'
import { ListItem } from './ListItem'
import { navigate } from './route'
import { TopBar } from './TopBar'

export const SOURCE_CODE = 'https://github.com/PavithV/resumeApp'

export function AboutScreen() {
  const texts = useTexts()
  return (
    <>
      <TopBar title={<h1 tabIndex={-1}>{texts.about}</h1>} />
      <div className="card">
        <p>{texts.aboutText}</p>
        <p className="hint">{texts.version(version)}</p>
      </div>
      <div className="card">
        <div className="rows">
          {(['licenses', 'privacy'] as const).map((screen) => (
            <div className="first" key={screen}>
              <ListItem
                name={texts[screen]}
                onOpen={() => {
                  navigate({ screen })
                }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>{texts.sourceCode}</h2>
        <p>{texts.freeSoftware}</p>
        <p>
          <a href={SOURCE_CODE}>{SOURCE_CODE}</a>
        </p>
      </div>
    </>
  )
}
