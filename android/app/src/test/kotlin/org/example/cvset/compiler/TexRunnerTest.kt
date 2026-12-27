package org.example.cvset.compiler

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import kotlin.concurrent.thread

/** Shell scripts take the place of the real compiler. */
class TexRunnerTest {
    @get:Rule
    val temporary = TemporaryFolder()

    private fun run(
        script: String,
        limitMillis: Long = 10_000,
        cancellation: Cancellation = Cancellation(),
    ): TexResult {
        val program = temporary.newFile("program")
        program.writeText("#!/bin/sh\n$script\n")
        program.setExecutable(true)
        val root = temporary.root
        return TexRunner(program, limitMillis)
            .run(File(root, "main.tex"), TexFiles(root), File(root, "resume.pdf"), cancellation)
    }

    private fun failure(
        script: String,
        limitMillis: Long = 10_000,
    ) = assertThrows(CompilerException::class.java) { run(script, limitMillis) }

    @Test
    fun `reads the result after other messages`() {
        val result = run("echo Warning; echo 'result pages=2 missing=1 millis=900 peak_kb=190000'")

        assertEquals(TexResult(2, 1, 900, 190_000), result)
    }

    @Test
    fun `passes all paths`() {
        run(
            "echo \"\$@\" > '${temporary.root}/args'; echo 'result pages=1 missing=0 millis=1 peak_kb=1'",
        )
        val args = File(temporary.root, "args").readText()

        listOf("main.tex", "bundle", "formats", "resume.pdf", "resume.log").forEach {
            assertTrue("$it is not in $args", args.contains("${temporary.root}/$it"))
        }
    }

    @Test
    fun `translates exit codes`() {
        assertEquals(ErrorCode.LATEX_ERROR, TexRunner.errorCode(10))
        assertEquals(ErrorCode.OUT_OF_SPACE, TexRunner.errorCode(11))
        assertEquals(ErrorCode.NOT_READY, TexRunner.errorCode(12))
        assertEquals(ErrorCode.OUT_OF_MEMORY, TexRunner.errorCode(137))
        assertEquals(ErrorCode.CRASHED, TexRunner.errorCode(139))
    }

    @Test
    fun `keeps the messages of a failed run`() {
        val error = failure("echo 'Undefined control sequence'; exit 10")

        assertEquals(ErrorCode.LATEX_ERROR, error.code)
        assertTrue(error.message.orEmpty().contains("Undefined control sequence"))
    }

    @Test
    fun `stops a run that takes too long`() {
        val start = System.nanoTime()
        val error = failure("exec sleep 30", limitMillis = 200)

        assertEquals(ErrorCode.TIMEOUT, error.code)
        assertTrue(System.nanoTime() - start < 10_000_000_000)
    }

    @Test
    fun `stops when the user cancels`() {
        val cancellation = Cancellation()
        val started = File(temporary.root, "started")
        thread {
            while (!started.exists()) Thread.sleep(10)
            cancellation.request()
        }
        val start = System.nanoTime()
        val error =
            assertThrows(CompilerException::class.java) {
                run("touch '$started'; exec sleep 30", cancellation = cancellation)
            }

        assertEquals(ErrorCode.CANCELLED, error.code)
        assertTrue(System.nanoTime() - start < 10_000_000_000)
    }

    @Test
    fun `does not go on when the user cancels before the start`() {
        val cancellation = Cancellation().apply { request() }
        val error =
            assertThrows(CompilerException::class.java) {
                run("exec sleep 30", cancellation = cancellation)
            }

        assertEquals(ErrorCode.CANCELLED, error.code)
    }

    @Test
    fun `a missing result line counts as a crash`() {
        assertEquals(ErrorCode.CRASHED, failure("echo nothing").code)
    }

    @Test
    fun `a missing program is reported`() {
        val root = temporary.root
        val error =
            assertThrows(CompilerException::class.java) {
                TexRunner(File(root, "nowhere")).run(root, TexFiles(root), File(root, "a.pdf"))
            }

        assertEquals(ErrorCode.NOT_READY, error.code)
    }
}
