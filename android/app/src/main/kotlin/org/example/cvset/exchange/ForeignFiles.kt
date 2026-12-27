package org.example.cvset.exchange

import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException

/** More than any resume needs, the same as MAX_JSON_LENGTH in src/core/parse.ts. */
internal const val MAX_BYTES = 2 * 1024 * 1024

/**
 * Reads a file the user chose. It can be anything, for example a video, so it
 * is neither read as a whole nor are broken characters replaced silently.
 */
internal fun readText(input: InputStream): String {
    val bytes = ByteArrayOutputStream()
    val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
    var count = input.read(buffer)
    while (count >= 0) {
        bytes.write(buffer, 0, count)
        if (bytes.size() > MAX_BYTES) throw ExchangeException("too_large")
        count = input.read(buffer)
    }
    return try {
        Charsets.UTF_8
            .newDecoder()
            .decode(ByteBuffer.wrap(bytes.toByteArray()))
            .toString()
    } catch (_: CharacterCodingException) {
        throw ExchangeException("not_text")
    }
}
