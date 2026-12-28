import type { Exchange } from '../exchange/exchange'
import { useTexts } from '../i18n'
import type { ResumeDocument } from '../storage/document'
import { exportResume, fileName } from '../storage/transfer'
import { SaveAndShare } from './SaveAndShare'

/** The only backup there is, because nothing leaves the device by itself */
export function ExportResume({
  document,
  isTooLong,
  exchange
}: {
  document: ResumeDocument
  isTooLong: boolean
  exchange: Exchange
}) {
  const texts = useTexts()
  return (
    <div className="card">
      <h2>{texts.backup}</h2>
      <p className="hint">{texts.backupHint}</p>
      {isTooLong && <p className="hint warning">{texts.backupTooLong}</p>}
      <SaveAndShare
        exchange={exchange}
        file={() => ({
          name: fileName(document.title, texts.resume, 'json'),
          text: exportResume(document)
        })}
        save={texts.saveJson}
        share={texts.shareJson}
      />
    </div>
  )
}
