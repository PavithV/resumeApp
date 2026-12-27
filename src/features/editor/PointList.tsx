import { useEffect, useRef } from 'react'
import { useTexts } from '../../i18n'
import { getList, insertItem, moveItem } from './edit'
import type { Editor } from './editor'
import { Field } from './Field'
import { OrderedList } from './OrderedList'

/** A list of longer texts, such as the tasks in a job */
export function PointList({
  editor,
  path,
  label
}: {
  editor: Editor
  path: string
  label: string
}) {
  const texts = useTexts()
  const points = getList(editor.resume, path)
  const list = useRef<HTMLDivElement>(null)
  const added = useRef(false)

  useEffect(() => {
    if (added.current) {
      added.current = false
      const inputs = list.current?.querySelectorAll('textarea')
      inputs?.[inputs.length - 1]?.focus()
    }
  })

  return (
    <div className="field wide points" ref={list}>
      <h3>{label}</h3>
      {points.length > 0 && (
        <OrderedList
          label={label}
          onMove={(index, offset) => {
            editor.change((resume) => moveItem(resume, path, index, offset))
          }}
          items={points.map((_, i) => {
            const name = texts.point(i + 1)
            return {
              key: `${i}`,
              name,
              content: (
                <Field editor={editor} path={`${path}.${i}`} label={name} />
              ),
              buttons: (
                <button
                  type="button"
                  className="quiet"
                  aria-label={texts.deleteItem(name)}
                  onClick={() => {
                    editor.remove(path, i, name)
                  }}
                >
                  {texts.delete}
                </button>
              )
            }
          })}
        />
      )}
      <button
        type="button"
        className="quiet"
        onClick={() => {
          added.current = true
          editor.change((resume) =>
            insertItem(resume, path, getList(resume, path).length, '')
          )
        }}
      >
        {texts.addPoint}
      </button>
    </div>
  )
}
