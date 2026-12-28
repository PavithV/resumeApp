import { useEffect, useRef, type ReactNode } from 'react'
import { useTexts } from '../../i18n'
import { Icon } from '../Icon'

export type OrderedItem = {
  key: string
  /** for the labels of the buttons */
  name: string
  content: ReactNode
  /** next to the content, the arrows take its place */
  button?: ReactNode
}

/** Shows and hides the arrows of the list with the same name */
export function SortButton({
  list,
  count,
  isSorting,
  onChange
}: {
  list: string
  /** of the items, a single one has no order */
  count: number
  isSorting: boolean
  onChange: (isSorting: boolean) => void
}) {
  const texts = useTexts()
  if (count < 2) {
    return null
  }
  return (
    <button
      type="button"
      className="text"
      aria-pressed={isSorting}
      aria-label={isSorting ? texts.sortListDone(list) : texts.sortList(list)}
      onClick={({ currentTarget }) => {
        // The arrow that has the focus is about to vanish
        if (document.activeElement?.matches('[data-arrow]')) {
          currentTarget.focus()
        }
        onChange(!isSorting)
      }}
    >
      {isSorting ? texts.sortDone : texts.sort}
    </button>
  )
}

/** A list whose items can be moved up and down */
export function OrderedList({
  label,
  items,
  isSorting,
  onMove
}: {
  label: string
  items: OrderedItem[]
  isSorting: boolean
  onMove: (index: number, offset: -1 | 1) => void
}) {
  const texts = useTexts()
  const list = useRef<HTMLUListElement>(null)
  const moved = useRef<string>(undefined)
  const hasArrows = isSorting && items.length > 1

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
        className="bare"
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
        <Icon name={offset < 0 ? 'up' : 'down'} />
      </button>
    )
  }

  return (
    <ul
      className={hasArrows ? 'ordered sorting' : 'ordered'}
      aria-label={label}
      ref={list}
    >
      {items.map(({ key, name, content, button }, index) => (
        <li key={key}>
          <div className="content">{content}</div>
          {hasArrows ? (
            <div className="tools">
              {arrow(index, -1, name)}
              {arrow(index, 1, name)}
            </div>
          ) : (
            button && <div className="tools">{button}</div>
          )}
        </li>
      ))}
    </ul>
  )
}
