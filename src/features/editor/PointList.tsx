import { useEffect, useRef, useState } from 'react'
import { useTexts } from '../../i18n'
import { Icon } from '../Icon'
import { getList, insertItem, moveItem } from './edit'
import type { Editor } from './editor'
import { Field } from './Field'
import { OrderedList, SortButton } from './OrderedList'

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
  const [isSorting, setSorting] = useState(false)

  useEffect(() => {
    if (added.current) {
      added.current = false
      const inputs = list.current?.querySelectorAll('textarea')
      inputs?.[inputs.length - 1]?.focus()
    }
  })

  return (
    <div className="card points" ref={list}>
      <div className="head">
        <h3>{label}</h3>
        <SortButton
          list={label}
          count={points.length}
          isSorting={isSorting}
          onChange={setSorting}
        />
      </div>
      {points.length > 0 && (
        <OrderedList
          label={label}
          isSorting={isSorting}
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
              button: (
                <button
                  type="button"
                  className="bare"
                  aria-label={texts.deleteItem(name)}
                  onClick={() => {
                    editor.remove(path, i, name)
                  }}
                >
                  <Icon name="delete" />
                </button>
              )
            }
          })}
        />
      )}
      <button
        type="button"
        className="full"
        onClick={() => {
          added.current = true
          editor.change((resume) =>
            insertItem(resume, path, getList(resume, path).length, '')
          )
        }}
      >
        <Icon name="plus" />
        {texts.addPoint}
      </button>
    </div>
  )
}
