import { useEffect, useRef } from 'react'
import { UNTITLED } from './ResumeList'
import { goBack } from './route'

export function DeleteDialog({
  title,
  onDelete
}: {
  title: string
  onDelete: () => void
}) {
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
      <p id="delete-question">
        „{title || UNTITLED}“ löschen? Das lässt sich nicht rückgängig machen.
      </p>
      <button type="button" className="quiet" onClick={goBack}>
        Abbrechen
      </button>
      <button
        type="button"
        className="danger"
        onClick={() => {
          onDelete()
          goBack()
        }}
      >
        Löschen
      </button>
    </dialog>
  )
}
