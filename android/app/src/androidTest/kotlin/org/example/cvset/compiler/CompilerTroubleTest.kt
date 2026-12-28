package org.example.cvset.compiler

import android.system.Os
import android.system.OsConstants
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

/** What Android does to the compiler, each time followed by a run that works. */
@RunWith(AndroidJUnit4::class)
class CompilerTroubleTest {
    private val app = InstrumentationRegistry.getInstrumentation().targetContext

    // Not in the cache, which Android may clear when the device is full
    private val folder = File(app.filesDir, "trouble")
    private val pdf = File(folder, "resume.pdf")
    private val filler = File(folder, "filler")
    private val runner =
        TexRunner(File(app.applicationInfo.nativeLibraryDir, "libcvsettex.so"))
    private lateinit var tex: TexFiles

    @Before
    fun install() {
        folder.mkdirs()
        tex = TexInstaller.forApp(app).install()
    }

    @After
    fun cleanUp() {
        folder.deleteRecursively()
    }

    private fun document(body: String) =
        File(folder, "document.tex").apply {
            writeText("\\documentclass{article}\\begin{document}$body\\end{document}")
        }

    private fun failure(work: () -> Unit) =
        assertThrows(CompilerException::class.java) { work() }.code

    /** Leaves only so many bytes free. */
    private fun fillDevice(leave: Long) =
        FileOutputStream(filler, true).use { output ->
            var chunk = LARGEST_CHUNK
            while (chunk >= SMALLEST_CHUNK) {
                if (!grow(output, chunk, leave)) chunk /= 2
            }
        }

    private fun grow(
        output: FileOutputStream,
        bytes: Long,
        leave: Long,
    ) = folder.usableSpace - leave >= bytes &&
        runCatching { Os.posix_fallocate(output.fd, filler.length(), bytes) }.isSuccess

    /**
     * Takes every block that becomes free in the meantime. Android writes and
     * deletes files all the time, and a single block is enough for a small PDF.
     */
    private fun whileFull(work: () -> Unit) {
        fillDevice(leave = 0)
        val isDone = AtomicBoolean()
        val filling = thread { while (!isDone.get()) fillDevice(leave = 0) }
        try {
            work()
        } finally {
            isDone.set(true)
            filling.join()
        }
    }

    @Test
    fun saysWhenTheDeviceIsFull() {
        val source = document("x")
        runner.run(source, tex, pdf)
        val before = pdf.readBytes()
        val home = File(app.filesDir, "full")
        try {
            fillDevice(leave = TexInstaller.NEEDED_BYTES / 2)
            assertEquals(
                ErrorCode.OUT_OF_SPACE,
                failure { TexInstaller.forApp(app, home.name).install() },
            )
            whileFull {
                assertEquals(ErrorCode.OUT_OF_SPACE, failure { runner.run(source, tex, pdf) })
            }
            // The last PDF is still there
            assertEquals(before.size, pdf.readBytes().size)
        } finally {
            filler.delete()
        }
        TexInstaller.forApp(app, home.name).install()
        home.deleteRecursively()
        assertEquals(1, runner.run(source, tex, pdf).pages)
    }

    @Test
    fun survivesTheEndOfTheCompiler() {
        val signals =
            mapOf(
                // How Android gets memory back
                OsConstants.SIGKILL to ErrorCode.OUT_OF_MEMORY,
                OsConstants.SIGABRT to ErrorCode.CRASHED,
            )
        for ((signal, code) in signals) {
            val killer = thread { Os.kill(compiler(), signal) }
            val source = document("\\loop\\iftrue\\repeat")
            assertEquals(code, failure { runner.run(source, tex, pdf) })
            killer.join()
        }
        assertFalse("there is a PDF", pdf.exists())
        assertEquals(1, runner.run(document("x"), tex, pdf).pages)
    }

    /** Waits for the process. An app can only see its own ones. */
    private fun compiler(): Int {
        while (true) {
            Thread.sleep(PAUSE_MILLIS)
            File("/proc")
                .list()
                .orEmpty()
                .mapNotNull(String::toIntOrNull)
                .firstOrNull { pid ->
                    runCatching { "libcvsettex" in File("/proc/$pid/cmdline").readText() }
                        .getOrDefault(false)
                }?.let { return it }
        }
    }

    private companion object {
        const val PAUSE_MILLIS = 300L
        const val LARGEST_CHUNK = 1L shl 30
        const val SMALLEST_CHUNK = 4096L
    }
}
