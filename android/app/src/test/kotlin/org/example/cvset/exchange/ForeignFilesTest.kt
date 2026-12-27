package org.example.cvset.exchange

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.InputStream

class ForeignFilesTest {
    @Test
    fun `reads text up to the limit`() {
        assertEquals("Jörg 😀", readText("Jörg 😀".byteInputStream()))
        assertEquals("", readText("".byteInputStream()))
        assertEquals(
            MAX_BYTES,
            readText(ByteArray(MAX_BYTES) { 'x'.code.toByte() }.inputStream()).length,
        )
    }

    @Test
    fun `stops at a file that is too large`() {
        var read = 0L
        val endless =
            object : InputStream() {
                override fun read() = 'x'.code.also { read++ }
            }
        assertEquals("too_large", codeOf { readText(endless) })
        assertTrue("$read bytes read", read < 2L * MAX_BYTES)
    }

    @Test
    fun `other files are not taken for text`() {
        val latin1 = "Jörg".toByteArray(Charsets.ISO_8859_1)
        assertEquals("not_text", codeOf { readText(latin1.inputStream()) })
    }

    private fun codeOf(work: () -> Unit) =
        assertThrows(ExchangeException::class.java) { work() }.code
}
