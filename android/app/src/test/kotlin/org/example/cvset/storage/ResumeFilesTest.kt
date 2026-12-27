package org.example.cvset.storage

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.io.IOException
import java.nio.file.Files

class ResumeFilesTest {
    @get:Rule
    val temporary = TemporaryFolder()

    private val folder by lazy { File(temporary.root, "resumes") }
    private val files by lazy { ResumeFiles(folder) }

    @Test
    fun `there is nothing at the first start`() {
        assertEquals(emptyMap<String, String>(), files.readAll())
    }

    @Test
    fun `reads what was written`() {
        files.write("a1", "Jörg Großmann-Weiß 😀")
        files.write("b2", "old")
        files.write("b2", "new")

        val expected = mapOf("a1" to "Jörg Großmann-Weiß 😀", "b2" to "new")
        assertEquals(expected, ResumeFiles(folder).readAll())
        assertEquals(setOf("a1.json", "b2.json"), folder.list()?.toSet())
    }

    @Test
    fun `deletes one resume and does not mind when it is gone`() {
        files.write("a1", "A")
        files.write("b2", "B")
        files.delete("a1")
        files.delete("a1")

        assertEquals(mapOf("b2" to "B"), files.readAll())
    }

    @Test
    fun `ignores and removes the rest of an interrupted write`() {
        files.write("a1", "complete")
        File(folder, "partial").writeText("comp")

        assertEquals(mapOf("a1" to "complete"), files.readAll())
        assertEquals(listOf("a1.json"), folder.list()?.toList())
    }

    @Test
    fun `keeps the old text when the device is full`() {
        val full = File("/dev/full")
        assumeTrue("only Linux has a disk that is always full", full.exists())
        files.write("a1", "old")
        Files.createSymbolicLink(File(folder, "partial").toPath(), full.toPath())

        val error = assertThrows(IOException::class.java) { files.write("a1", "new") }

        assertEquals("out_of_space", errorCode(error))
        assertEquals(mapOf("a1" to "old"), files.readAll())
        files.write("a1", "new")
        assertEquals(mapOf("a1" to "new"), files.readAll())
    }

    @Test
    fun `does not take a problem for an empty list`() {
        folder.writeText("not a folder")

        val error = assertThrows(IOException::class.java) { files.readAll() }
        assertEquals("failed", errorCode(error))
    }

    @Test
    fun `an unreadable file does not hide the others`() {
        files.write("a1", "A")
        assertTrue(File(folder, "b2.json").mkdirs())

        assertEquals(mapOf("a1" to "A", "b2" to ""), files.readAll())
    }

    @Test
    fun `refuses names that leave the folder`() {
        listOf("../evil", "", "a/b", "A").forEach { id ->
            assertThrows(IllegalArgumentException::class.java) { files.write(id, "x") }
            assertThrows(IllegalArgumentException::class.java) { files.delete(id) }
        }
        assertEquals(listOf<File>(), temporary.root.listFiles()?.toList())
    }
}
