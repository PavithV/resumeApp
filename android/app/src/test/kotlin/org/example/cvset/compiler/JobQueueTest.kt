package org.example.cvset.compiler

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Collections
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class JobQueueTest {
    private val jobs = JobQueue()
    private val events = Collections.synchronizedList(mutableListOf<String>())

    private fun waitForAll() {
        val done = CountDownLatch(1)
        jobs.run { done.countDown() }
        assertTrue(done.await(10, TimeUnit.SECONDS))
    }

    /** Like a compiler that goes on until somebody stops it. */
    private fun endless(cancellation: Cancellation) {
        events += "start"
        while (!cancellation.isRequested) Thread.sleep(1)
        events += "stopped"
    }

    @Test
    fun `a new job ends the one before and waits until it is over`() {
        jobs.startJob(::endless)
        jobs.startJob { events += "next, cancelled: ${it.isRequested}" }
        waitForAll()

        assertEquals("next, cancelled: false", events.last())
        assertEquals(listOf("start", "stopped"), events.dropLast(1))
    }

    @Test
    fun `cancels the running job`() {
        jobs.startJob(::endless)
        jobs.cancelJob()
        waitForAll()

        assertEquals("stopped", events.last())
    }

    @Test
    fun `setting up neither ends a job nor is ended`() {
        val go = CountDownLatch(1)
        jobs.startJob {
            go.await()
            events += "job, cancelled: ${it.isRequested}"
        }
        jobs.run { events += "set up" }
        go.countDown()
        waitForAll()

        assertEquals(listOf("job, cancelled: false", "set up"), events)
    }
}
