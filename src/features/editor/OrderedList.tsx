import { useEffect, useRef, type ReactNode } from 'react'
import { useTexts } from '../../i18n'

export type OrderedItem = {
  key: string
  /** for the labels of the buttons */
  name: string
  content: ReactNode
  /** next to the arrows */
  buttons?: ReactNode
}

/** A list whose items can be moved up and down */
export function OrderedList({
  label,
  items,
  onMove
}: {
  label: string
  items: OrderedItem[]
  onMove: (index: number, offset: -1 | 1) => void
}) {
  const texts = useTexts()
  const list = useRef<HTMLUListElement>(null)
  const moved = useRef<string>(undefined)

  // The focus stays with the item, so that it can be moved further
  useEffect(() => {
    if (moved.current) {
      list.current
        ?.querySelector<HTMLElement>(`[data-arrow="${moved.current}"]`)
        ?.focus()
      moved.current = undefined
    }
  })

  const arrow = (index: number, offset: -1 | 1, name: string) => {
    const possible = index + offset in items
    return (
      <button
        type="button"
        className="quiet arrow"
        data-arrow={`${index}:${offset}`}
        aria-label={offset < 0 ? texts.moveUp(name) : texts.moveDown(name)}
        // Unlike disabled, this keeps the focus at the end of the list
        aria-disabled={!possible}
        onClick={() => {
          if (possible) {
            moved.current = `${index + offset}:${offset}`
            onMove(index, offset)
          }
        }}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d={offset < 0 ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
        </svg>
      </button>
    )
  }

  return (
    <ul className="ordered" aria-label={label} ref={list}>
      {items.map(({ key, name, content, buttons }, index) => (
        <li key={key}>
          <div className="content">{content}</div>
          <div className="tools">
            {items.length > 1 && (
              <>
                {arrow(index, -1, name)}
                {arrow(index, 1, name)}
              </>
            )}
            {buttons}
          </div>
        </li>
      ))}
    </ul>
  )
}
