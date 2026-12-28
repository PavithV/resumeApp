/**
 * Buttons and links show the focus only to someone who uses a keyboard. Chrome
 * 69 does not know :focus-visible, so the style sheet looks for
 * [data-keyboard].
 */
export function watchKeyboard() {
  const { dataset } = document.documentElement
  document.addEventListener(
    'keydown',
    ({ key, target }) => {
      // The keyboard on the screen sends keys as well, but only to inputs
      const isTyping =
        target instanceof Element && target.matches('input, textarea')
      if (key === 'Tab' || !isTyping) {
        dataset.keyboard = ''
      }
    },
    true
  )
  document.addEventListener(
    'mousedown',
    () => {
      delete dataset.keyboard
    },
    true
  )
}
