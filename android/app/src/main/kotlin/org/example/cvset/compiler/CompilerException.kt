package org.example.cvset.compiler

/** The names are part of the interface in src/compiler/compiler.ts. */
enum class ErrorCode {
    NOT_READY,
    BUSY,
    CANCELLED,
    TIMEOUT,
    OUT_OF_SPACE,
    OUT_OF_MEMORY,
    LATEX_ERROR,
    CRASHED,
    ;

    val id = name.lowercase()
}

class CompilerException(
    val code: ErrorCode,
    details: String,
    cause: Throwable? = null,
) : Exception(details, cause)
