package org.example.cvset.compiler

/** Lets another thread stop a job, even before the compiler has started. */
class Cancellation {
    private var process: Process? = null

    var isRequested = false
        @Synchronized get
        private set

    @Synchronized
    fun request() {
        isRequested = true
        process?.destroyForcibly()
    }

    @Synchronized
    fun watch(started: Process) {
        process = started
        if (isRequested) {
            started.destroyForcibly()
        }
    }
}
