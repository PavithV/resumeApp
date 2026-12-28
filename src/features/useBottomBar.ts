import { useEffect, useRef, useState } from 'react'

/** What has to stay free above the bar, in pixels */
const FREE = 400
/** A window that is this much lower than before shares it with a keyboard */
const KEYBOARD = 150

/** The greatest height of the window for each width */
const heights = new Map<number, number>()

function hasKeyboard() {
  const { innerWidth, innerHeight } = window
  const full = Math.max(innerHeight, heights.get(innerWidth) ?? 0)
  heights.set(innerWidth, full)
  return innerHeight < full - KEYBOARD
}

/**
 * Whether a bar may stay at the bottom while the page scrolls. With an open
 * keyboard, in a low window or with very large text it would leave too little
 * of the page, and is only the end of it. The style sheet cannot tell, because
 * the height of the bar depends on its text.
 */
export function useBottomBar() {
  const ref = useRef<HTMLDivElement>(null)
  const [isFixed, setFixed] = useState(false)

  useEffect(() => {
    const bar = ref.current
    if (!bar) {
      return
    }
    const { style } = document.documentElement
    const update = () => {
      const height = bar.offsetHeight
      const fits = !hasKeyboard() && window.innerHeight - height >= FREE
      setFixed(fits)
      // Nothing that gets the focus may be behind the bar
      style.scrollPaddingBottom = fits && height ? `${height}px` : ''
    }
    // Also reports the height at the beginning
    const observer = new ResizeObserver(update)
    observer.observe(bar)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      style.scrollPaddingBottom = ''
    }
  }, [])

  return { ref, isFixed }
}
