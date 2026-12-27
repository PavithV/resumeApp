package org.example.cvset.compiler

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class TexInstallerTest {
    @get:Rule
    val temporary = TemporaryFolder()

    private val home by lazy { File(temporary.root, "tex") }

    private fun zip(vararg files: Pair<String, String>): ByteArray {
        val bytes = ByteArrayOutputStream()
        ZipOutputStream(bytes).use { zip ->
            files.forEach { (name, text) ->
                zip.putNextEntry(ZipEntry(name))
                zip.write(text.toByteArray())
            }
        }
        return bytes.toByteArray()
    }

    private fun installer(
        version: String,
        zip: ByteArray,
        reserve: (Long) -> Unit = {},
    ) = TexInstaller(home, reserve) { name ->
        (if (name == "tex.version") version.toByteArray() else zip).inputStream()
    }

    @Test
    fun `unpacks the bundle and the format`() {
        val files = installer("1", zip("bundle/a.sty" to "A", "formats/x.fmt" to "F")).install()

        assertEquals("A", File(files.bundle, "a.sty").readText())
        assertEquals("F", File(files.formats, "x.fmt").readText())
    }

    @Test
    fun `does not unpack a second time`() {
        installer("1", zip("bundle/a.sty" to "A")).install()
        val files = installer("1", zip("bundle/a.sty" to "changed")).install()

        assertEquals("A", File(files.bundle, "a.sty").readText())
    }

    @Test
    fun `an update replaces the old version`() {
        installer("1", zip("bundle/a.sty" to "A")).install()
        val files = installer("2", zip("bundle/b.sty" to "B")).install()

        assertTrue(File(files.bundle, "b.sty").exists())
        assertEquals(listOf("2"), home.list()?.toList())
    }

    @Test
    fun `starts over after an interrupted attempt`() {
        File(home, "partial/bundle").mkdirs()
        File(home, "partial/bundle/old.sty").writeText("half a file")
        val files = installer("1", zip("bundle/a.sty" to "A")).install()

        assertEquals(listOf("a.sty"), files.bundle.list()?.toList())
    }

    @Test
    fun `leaves nothing behind when the archive is damaged`() {
        val damaged = zip("bundle/a.sty" to "A".repeat(LONG)).copyOf(SHORT)
        val error =
            assertThrows(CompilerException::class.java) { installer("1", damaged).install() }

        assertEquals(ErrorCode.NOT_READY, error.code)
        assertFalse(home.exists())
    }

    @Test
    fun `reports a full device before unpacking`() {
        val error =
            assertThrows(CompilerException::class.java) {
                installer("1", zip("bundle/a.sty" to "A")) { throw IOException("full") }.install()
            }

        assertEquals(ErrorCode.OUT_OF_SPACE, error.code)
    }

    @Test
    fun `refuses paths outside its folder`() {
        assertThrows(CompilerException::class.java) {
            installer("1", zip("../../evil" to "x")).install()
        }
        assertFalse(File(temporary.root, "evil").exists())
    }

    private companion object {
        const val LONG = 10_000
        const val SHORT = 50
    }
}
