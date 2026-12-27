package org.example.cvset.exchange

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class OutboxTest {
    @get:Rule
    val temporary = TemporaryFolder()

    private val folder by lazy { File(temporary.root, "shared") }
    private val outbox by lazy { Outbox(folder) }

    @Test
    fun `holds only the last file`() {
        outbox.put("Köln.json", "one")
        outbox.put("Ulm 😀.json", "two")
        assertEquals(listOf("Ulm 😀.json"), folder.list()?.toList())
        assertEquals("two", outbox.file("Ulm 😀.json").readText())
    }

    @Test
    fun `takes a copy of a PDF`() {
        val pdf = temporary.newFile("resume.pdf").apply { writeText("%PDF") }
        outbox.put("Köln.json", "one")
        val copy = outbox.put("Köln.pdf", pdf)
        assertEquals(listOf("Köln.pdf"), folder.list()?.toList())
        pdf.writeText("the next one")
        assertEquals("%PDF", copy.readText())
        assertEquals("application/pdf", typeOf(copy))
        assertEquals("application/json", typeOf(outbox.file("a.pdf.json")))
    }

    @Test
    fun `stays inside its folder`() {
        for (name in listOf("", ".", "..", "../a", "/a", "a/b")) {
            assertThrows(name, IllegalArgumentException::class.java) { outbox.put(name, "x") }
        }
    }
}
