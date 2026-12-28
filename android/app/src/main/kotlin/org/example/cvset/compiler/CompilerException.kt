package org.example.cvset.compiler

import org.example.cvset.storage.errorCode

/** The names are part of the interface in src/compiler/compiler.ts. */
enum class ErrorCode {
    NOT_READY,
    CANCELLED,
    TIMEOUT,
    OUT_OF_SPACE,
    OUT_OF_MEMORY,
    LATEX_ERROR,
    CRASHED,
    ;

    val id = name.lowercase()
}

/** What to tell the page about any error of a job. */
fun codeOf(error: Throwable): ErrorCode =
    when {
        error is CompilerException -> error.code
        errorCode(error) == "out_of_space" -> ErrorCode.OUT_OF_SPACE
        else -> ErrorCode.CRASHED
    }

class CompilerException(
    val code: ErrorCode,
    details: String,
    cause: Throwable? = null,
) : Exception(details, cause)
