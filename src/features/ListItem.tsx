import type { ComponentProps, ReactNode } from 'react'
import { Icon } from './Icon'

/** A line of a list that opens something */
export function ListItem({
  icon,
  name,
  details,
  warning,
  isOpen,
  children,
  onOpen
}: {
  icon?: ComponentProps<typeof Icon>['name']
  name: string
  details?: string
  warning?: string | undefined
  /** next to the list on a tablet */
  isOpen?: boolean
  children?: ReactNode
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
      {children}
      <Icon name="next" isSmall />
    </button>
  )
}

/**
 * The same with details that are not a part of the name. All of it can be
 * tapped, see the style sheet.
 */
export function TitledItem({
  name,
  details,
  onOpen
}: {
  name: string
  details: string
  onOpen: () => void
}) {
  return (
    <div className="titled-item">
      <ListItem name={name} onOpen={onOpen}>
        <span className="cover" aria-hidden />
      </ListItem>
      <p>{details}</p>
    </div>
  )
}
