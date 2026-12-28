import type { ReactNode } from 'react'
import { useTexts } from '../i18n'
import { Icon } from './Icon'
import { goBack } from './route'

/** The way back and the title, which stay at the top while the page scrolls */
export function TopBar({
  title,
  isFirst = false,
  children,
  below
}: {
  /** a heading with tabIndex -1, see useScreenChange */
  title: ReactNode
  /** of all screens, there is no way back */
  isFirst?: boolean
  children?: ReactNode
  below?: ReactNode
}) {
  const texts = useTexts()
  return (
    <div className="bar">
      <div className="row">
        {!isFirst && (
          <button
            type="button"
            className="bare"
            aria-label={texts.back}
            onClick={goBack}
          >
            <Icon name="back" />
          </button>
        )}
        {title}
        {children}
      </div>
      {below}
    </div>
  )
}
