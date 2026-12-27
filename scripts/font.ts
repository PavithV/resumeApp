/** Reads which characters a TrueType or OpenType font contains. */
export function charactersOf(font: Buffer): Set<number> {
  const table = (tag: string) => {
    for (let i = 0; i < font.readUInt16BE(4); i++) {
      const at = 12 + i * 16
      if (font.toString('latin1', at, at + 4) === tag) {
        return font.readUInt32BE(at + 8)
      }
    }
    throw new Error(`no table ${tag}`)
  }
  const cmap = table('cmap')
  const found = new Set<number>()

  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const at = cmap + font.readUInt32BE(cmap + 4 + i * 8 + 4)
    const platform = font.readUInt16BE(cmap + 4 + i * 8)
    const format = font.readUInt16BE(at)
    // Platform 1 is the Macintosh encoding, the others are Unicode
    if (platform !== 1 && format === 4) {
      addSegments(font, at, found)
    } else if (platform !== 1 && format === 12) {
      for (let group = 0; group < font.readUInt32BE(at + 12); group++) {
        const [start = 0, end = 0, glyph = 0] = [0, 4, 8].map((offset) =>
          font.readUInt32BE(at + 16 + group * 12 + offset)
        )
        for (let code = start; code <= end; code++) {
          if (glyph + code - start) {
            found.add(code)
          }
        }
      }
    }
  }
  return found
}

/** Format 4: ranges of characters below U+FFFF */
function addSegments(font: Buffer, at: number, found: Set<number>) {
  const size = font.readUInt16BE(at + 6)
  const ends = at + 14
  const starts = ends + size + 2
  const deltas = starts + size
  const offsets = deltas + size
  for (let i = 0; i < size; i += 2) {
    const start = font.readUInt16BE(starts + i)
    const offset = font.readUInt16BE(offsets + i)
    for (let code = start; code <= font.readUInt16BE(ends + i); code++) {
      let glyph = code
      if (offset) {
        glyph = font.readUInt16BE(offsets + i + offset + (code - start) * 2)
      }
      if (
        code < 0xffff &&
        (!offset || glyph) &&
        (glyph + font.readUInt16BE(deltas + i)) & 0xffff
      ) {
        found.add(code)
      }
    }
  }
}

/** Writes characters as ranges such as "20-7E A0 A9-AC" */
export function toRanges(characters: Iterable<number>): string {
  const ranges: [number, number][] = []
  for (const code of [...characters].sort((a, b) => a - b)) {
    const last = ranges.at(-1)
    if (last?.[1] === code - 1) {
      last[1] = code
    } else {
      ranges.push([code, code])
    }
  }
  return ranges
    .map((range) =>
      [...new Set(range)].map((code) => code.toString(16)).join('-')
    )
    .join(' ')
    .toUpperCase()
}
