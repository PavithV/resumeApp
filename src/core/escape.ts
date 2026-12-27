import { linkTarget } from './link-target'

const LATEX_SPECIAL_CHARS: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '&': '\\&',
  '%': '\\%',
  $: '\\$',
  '#': '\\#',
  _: '\\_',
  '{': '\\{',
  '}': '\\}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
  // Behind commands such as \\ and \item these would start an option
  '[': '{[}',
  ']': '{]}',
  '*': '{*}'
}

/** TeX would print curly quotes instead of these */
const STRAIGHT_QUOTES: Record<string, string> = {
  "'": '\\textquotesingle{}',
  '"': '\\textquotedbl{}',
  '`': '\\textasciigrave{}'
}

const BREAK = '\\allowbreak{}'

/** Longer words get places where they may wrap, because TeX knows none */
const LONG_WORD = 40
/** The same for the parts of an address between two punctuation marks */
const LONG_PART = 20
const LONG_PIECE = 10

function escapeLatex(text: string) {
  return (
    text
      .replace(/[\\&%$#_{}~^[\]*]/g, (char) => LATEX_SPECIAL_CHARS[char] ?? '')
      // TeX would turn << and >> into « and »
      .replace(/([<>])(?=\1)/g, '$1{}')
  )
}

/** Cuts a word before it is escaped, so that no command is torn apart */
function pieces(word: string) {
  return word.match(new RegExp(`.{1,${LONG_PIECE}}`, 'gsu')) ?? []
}

export function escapeText(text: string) {
  return text
    .split('\n')
    .map((paragraph) =>
      paragraph
        .split(/([ \u00A0])/)
        .map((word) =>
          word.length > LONG_WORD
            ? pieces(word).map(escapeLatex).join(BREAK)
            : escapeLatex(word)
        )
        .join('')
    )
    .join('\\newline{}')
}

/**
 * For addresses and numbers, which have to be printed exactly as typed. TeX
 * turns -- into a dash, << into « and straight quotes into curly ones.
 */
export function escapeVerbatim(text: string) {
  return (
    text
      .replace(/[\\&%$#_{}~^[\]*'"`]/g, (char) => {
        return STRAIGHT_QUOTES[char] ?? LATEX_SPECIAL_CHARS[char] ?? ''
      })
      // Every ligature of these starts with the same character twice
      .replace(/([-<>,])(?=\1)/g, '$1{}')
  )
}

/**
 * A clickable address. It may wrap after a single slash and inside long
 * parts, but never with a hyphen, because that would read like a part of the
 * address. Text that is no address stays plain text.
 */
export function escapeLink(url: string) {
  const target = linkTarget(url)
  if (!target) {
    return escapeText(url)
  }
  const text = url
    .split(/(?<=[^/]\/)(?=[^/])|(?<=[?&])/)
    .flatMap(addressPieces)
    .map(escapeVerbatim)
    .join(BREAK)
  return `\\href{${escapeTarget(target)}}{\\language\\csname l@nohyphenation\\endcsname ${text}}`
}

/** Breaks a long part of an address at a punctuation mark if there is one */
function addressPieces(part: string) {
  return part.length > LONG_WORD
    ? part
        .split(/(?<=[-=])|(?=[.@])/)
        .flatMap((piece) =>
          piece.length > LONG_PART ? pieces(piece) : [piece]
        )
    : [part]
}

/** hyperref knows these commands and writes the plain character */
function escapeTarget(target: string) {
  return target.replace(/[%#&_~$]/g, '\\$&')
}

/**
 * Splits an escaped text after the first letters. What escaping added to a
 * letter stays with it.
 */
export function splitLetters(escaped: string, count: number) {
  const letter = /(?:\\[a-z]+\{\}|\\.|\{.\}|[<>]\{\}|.)/.source
  const [start = ''] =
    new RegExp(`^${letter}{0,${count}}`, 'u').exec(escaped) ?? []
  return [start, escaped.slice(start.length)]
}
