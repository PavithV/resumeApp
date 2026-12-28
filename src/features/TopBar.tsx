import type { ReactNode } from 'react'
import { useTexts } from '../i18n'
import { Icon } from './Icon'
import { goBack } from './route'

/** The way back and the title, which stay at the top while the page scrolls */
export function TopBar({
  title,
  children,
  below
}: {
  /** a heading with tabIndex -1, see useScreenChange */
  title: ReactNode
  children?: ReactNode
  below?: ReactNode
}) {
  const texts = useTexts()
  return (
    <div className="bar">
      <div className="row">
        <button
          type="button"
          className="bare"
          aria-label={texts.back}
          onClick={goBack}
        >
          <Icon name="back" />
        </button>
        {title}
        {children}
      </div>
      {below}
    </div>
  )
}
