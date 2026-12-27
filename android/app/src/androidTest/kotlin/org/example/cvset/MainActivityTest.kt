package org.example.cvset

import android.app.Activity
import android.content.Intent
import android.os.SystemClock
import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry
import androidx.test.runner.lifecycle.Stage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNotSame
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

@RunWith(AndroidJUnit4::class)
class MainActivityTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    /** Android ends the process that draws the page when memory is short. */
    @Test
    fun showsThePageAgainAfterItsProcessIsGone() {
        startApp()
        val first = waitForPage(except = null)
        assertNotNull("the page does not appear", first)

        instrumentation.runOnMainSync { webView(first!!).loadUrl("chrome://crash") }

        val second = waitForPage(except = first)
        assertNotNull("the page does not come back", second)
        assertNotSame(first, second)
        instrumentation.runOnMainSync { second!!.finish() }
    }

    /** In the background Android may end the app at any time, without telling it. */
    @Test
    fun savesWhenTheAppGoesToTheBackground() {
        val title = "Unterwegs ${System.currentTimeMillis()}"
        startApp()
        run(
            """
            const buttons = [...document.querySelectorAll('button')];
            buttons.find(button => button.innerText === 'Neuer Lebenslauf').click();
            """,
        )
        assertNotNull("the resume is not saved", waitForPage(text = "Gespeichert"))

        // Without timers only going to the background can save the title
        run("window.setTimeout = () => 0")
        run(
            """
            const input = document.querySelector('input');
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '$title');
            input.dispatchEvent(new Event('input', { bubbles: true }));
            """,
        )
        val first = waitForPage(text = "Noch nicht gespeichert")
        assertNotNull("the page does not notice the new title", first)
        assertEquals(emptyList<File>(), filesWith(title))

        instrumentation.runOnMainSync { first!!.moveTaskToBack(true) }
        val end = SystemClock.uptimeMillis() + LIMIT_MILLIS
        while (filesWith(title).isEmpty() && SystemClock.uptimeMillis() < end) {
            SystemClock.sleep(PAUSE_MILLIS)
        }
        assertEquals("the title is not saved", 1, filesWith(title).size)

        instrumentation.runOnMainSync { first!!.finish() }
        startApp()
        val second = waitForPage(except = first, text = title)
        assertNotNull("the resume is not in the list", second)
        instrumentation.runOnMainSync { second!!.finish() }
        filesWith(title).forEach { it.delete() }
    }

    private fun startApp() {
        val intent =
            Intent(instrumentation.targetContext, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        instrumentation.startActivitySync(intent)
        assertNotNull("the page does not appear", waitForPage())
    }

    private fun filesWith(text: String) =
        File(instrumentation.targetContext.filesDir, "resumes")
            .listFiles()
            .orEmpty()
            .filter { it.extension == "json" && text in it.readText() }

    private fun run(script: String) {
        val activity = checkNotNull(visibleActivity()) { "the app is not visible" }
        instrumentation.runOnMainSync { webView(activity).evaluateJavascript("{ $script }", null) }
    }

    /** Waits for an activity whose page shows the text, normally that of a button. */
    private fun waitForPage(
        except: Activity? = null,
        text: String = "PDF erstellen",
    ): MainActivity? {
        val end = SystemClock.uptimeMillis() + LIMIT_MILLIS
        while (SystemClock.uptimeMillis() < end) {
            val activity = visibleActivity()
            if (activity != null && activity !== except && text in textOf(activity)) {
                return activity
            }
            SystemClock.sleep(PAUSE_MILLIS)
        }
        return null
    }

    private fun visibleActivity(): MainActivity? {
        val found = AtomicReference<MainActivity>()
        instrumentation.runOnMainSync {
            ActivityLifecycleMonitorRegistry
                .getInstance()
                .getActivitiesInStage(Stage.RESUMED)
                .filterIsInstance<MainActivity>()
                .firstOrNull()
                .let(found::set)
        }
        return found.get()
    }

    private fun textOf(activity: MainActivity): String {
        val text = AtomicReference("")
        val answered = CountDownLatch(1)
        instrumentation.runOnMainSync {
            webView(activity).evaluateJavascript("document.body.innerText") {
                text.set(it)
                answered.countDown()
            }
        }
        answered.await(1, TimeUnit.SECONDS)
        return text.get()
    }

    private fun webView(activity: MainActivity): WebView = activity.bridge.webView

    private companion object {
        const val LIMIT_MILLIS = 30_000L
        const val PAUSE_MILLIS = 200L
    }
}
