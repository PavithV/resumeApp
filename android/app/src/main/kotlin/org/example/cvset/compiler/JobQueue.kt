package org.example.cvset.compiler

import java.util.concurrent.Executor
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference

/**
 * Runs one job after the other. A new job ends the one before: the page that
 * wanted it has either changed its mind or is gone, because Android has ended
 * it, and then nobody else could stop it.
 */
class JobQueue(
    private val worker: Executor = Executors.newSingleThreadExecutor(),
) {
    private val latest = AtomicReference<Cancellation>()

    fun startJob(work: (Cancellation) -> Unit) {
        val cancellation = Cancellation()
        latest.getAndSet(cancellation)?.request()
        worker.execute { work(cancellation) }
    }

    /** Does nothing when the job is done by now. */
    fun cancelJob() {
        latest.get()?.request()
    }

    /** Waits for its turn, but neither ends a job nor is ended by one. */
    fun run(work: () -> Unit) = worker.execute(work)
}
