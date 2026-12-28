import { useEffect, useRef } from 'react'
import { useTexts } from '../i18n'
import { goBack } from './route'

export function DeleteDialog({
  title,
  onDelete
}: {
  title: string
  onDelete: () => void
}) {
  const texts = useTexts()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="delete-question"
      onCancel={(event) => {
        // The address decides whether the dialog is open
        event.preventDefault()
        goBack()
      }}
    >
      <p id="delete-question">{texts.deleteQuestion(title)}</p>
      <div className="pair">
        <button type="button" onClick={goBack}>
          {texts.cancel}
        </button>
        <button
          type="button"
          className="danger"
          onClick={() => {
            onDelete()
            goBack()
          }}
        >
          {texts.delete}
        </button>
      </div>
    </dialog>
  )
}
