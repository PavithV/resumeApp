package org.example.cvset.compiler

import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit

data class TexResult(
    val pages: Int,
    val missingCharacters: Int,
    /** Time inside the compiler, without starting the process */
    val millis: Long,
    val peakKb: Long,
)

/**
 * Runs the compiler program (native/) once per document. A separate process
 * keeps crashes and memory peaks away from the app.
 */
class TexRunner(
    private val program: File,
    private val limitMillis: Long = LIMIT_MILLIS,
) {
    /** Writes [pdf] and next to it a log with the same name. */
    fun run(
        source: File,
        tex: TexFiles,
        pdf: File,
        cancellation: Cancellation = Cancellation(),
    ): TexResult {
        val messages = File(pdf.path + ".messages")
        val log = File(pdf.parentFile, pdf.nameWithoutExtension + ".log")
        val now = System.currentTimeMillis() / MILLIS_PER_SECOND
        val command =
            listOf(program.path, "--source", source.path, "--output", pdf.path) +
                listOf("--bundle", tex.bundle.path, "--formats", tex.formats.path) +
                listOf("--log", log.path, "--time", now.toString())

        val exit = execute(command, messages, cancellation)
        val output = messages.readText()
        if (exit != 0) {
            throw CompilerException(errorCode(exit), "exit code $exit\n$output")
        }
        return parse(output)
    }

    private fun execute(
        command: List<String>,
        messages: File,
        cancellation: Cancellation,
    ): Int {
        val process =
            try {
                ProcessBuilder(command)
                    .redirectErrorStream(true)
                    .redirectOutput(messages)
                    .start()
            } catch (e: IOException) {
                throw CompilerException(ErrorCode.NOT_READY, e.toString(), e)
            }
        try {
            cancellation.watch(process)
            val isFinished = process.waitFor(limitMillis, TimeUnit.MILLISECONDS)
            val stopped =
                when {
                    cancellation.isRequested -> ErrorCode.CANCELLED
                    !isFinished -> ErrorCode.TIMEOUT
                    else -> return process.exitValue()
                }
            throw CompilerException(stopped, "stopped, the limit is $limitMillis ms")
        } finally {
            process.destroyForcibly()
        }
    }

    companion object {
        const val LIMIT_MILLIS = 60_000L
        private const val MILLIS_PER_SECOND = 1000

        // Exit codes of native/src/compile.rs
        private const val LATEX_FAILED = 10
        private const val DISK_FULL = 11
        private const val FILE_PROBLEM = 12

        /** 128 + SIGKILL. Android ends processes this way when memory runs out. */
        private const val KILLED = 137

        internal fun errorCode(exit: Int) =
            when (exit) {
                LATEX_FAILED -> ErrorCode.LATEX_ERROR
                DISK_FULL -> ErrorCode.OUT_OF_SPACE
                FILE_PROBLEM -> ErrorCode.NOT_READY
                KILLED -> ErrorCode.OUT_OF_MEMORY
                else -> ErrorCode.CRASHED
            }

        /** Reads the last line: `result pages=1 missing=0 millis=900 peak_kb=190000`. */
        internal fun parse(output: String): TexResult {
            val values =
                output
                    .lineSequence()
                    .lastOrNull { it.startsWith("result ") }
                    ?.split(' ')
                    ?.drop(1)
                    ?.associate { it.substringBefore('=') to it.substringAfter('=').toLongOrNull() }
                    .orEmpty()

            fun value(name: String) =
                values[name] ?: throw CompilerException(ErrorCode.CRASHED, "no $name in: $output")

            return TexResult(
                pages = value("pages").toInt(),
                missingCharacters = value("missing").toInt(),
                millis = value("millis"),
                peakKb = value("peak_kb"),
            )
        }
    }
}
