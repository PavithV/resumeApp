import type { ComponentProps } from 'react'
import { Icon } from '../Icon'

/** A line of a list that opens something */
export function ListItem({
  icon,
  name,
  details,
  warning,
  isOpen,
  onOpen
}: {
  icon?: ComponentProps<typeof Icon>['name']
  name: string
  details: string
  warning: string | undefined
  /** next to the list on a tablet */
  isOpen?: boolean
  onOpen: () => void
}) {
  return (
    <button type="button" className="item" data-open={isOpen} onClick={onOpen}>
      {icon && <Icon name={icon} />}
      <span className="words">
        <span>{name}</span>
        {details && <small>{details}</small>}
        {warning && <small className="warning">{warning}</small>}
      </span>
      <Icon name="next" isSmall />
    </button>
  )
}
