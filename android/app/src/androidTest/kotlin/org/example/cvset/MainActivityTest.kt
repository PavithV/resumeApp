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

/** The emulators are set to English, so the texts are those of src/i18n/en.ts. */
@RunWith(AndroidJUnit4::class)
class MainActivityTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    /** Android ends the process that draws the page when memory is short. */
    @Test
    fun showsThePageAgainAfterItsProcessIsGone() {
        startApp()
        val first = waitForPage(except = null)
        assertNotNull("the page does not appear", first)
        val before = resumes()
        run(CREATE_RESUME)
        assertNotNull("the editor does not open", waitForPage(text = EDITOR))

        instrumentation.runOnMainSync { webView(first!!).loadUrl("chrome://crash") }

        val second = waitForPage(except = first, text = EDITOR)
        assertNotNull("the editor does not come back", second)
        assertNotSame(first, second)

        // Nobody has touched the new page yet
        instrumentation.runOnMainSync { second!!.onBackPressedDispatcher.onBackPressed() }
        assertNotNull("the back button does not lead to the list", waitForPage())
        instrumentation.runOnMainSync { second!!.finish() }
        (resumes() - before).forEach { it.delete() }
    }

    /** In the background Android may end the app at any time, without telling it. */
    @Test
    fun savesWhenTheAppGoesToTheBackground() {
        val title = "Unterwegs ${System.currentTimeMillis()}"
        startApp()
        run(CREATE_RESUME)
        assertNotNull("the resume is not saved", waitForPage(text = "Saved"))

        // Without timers only going to the background can save the title
        run("window.setTimeout = () => 0")
        run(
            """
            const input = document.querySelector('input');
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '$title');
            input.dispatchEvent(new Event('input', { bubbles: true }));
            """,
        )
        val first = waitForPage(text = "Not saved yet")
        assertNotNull("the page does not notice the new title", first)
        assertEquals(emptyList<File>(), filesWith(title))

        instrumentation.runOnMainSync { first!!.moveTaskToBack(true) }
        val end = SystemClock.uptimeMillis() + LIMIT_MILLIS
        while (filesWith(title).isEmpty() && SystemClock.uptimeMillis() < end) {
            SystemClock.sleep(PAUSE_MILLIS)
        }
        assertEquals("the title is not saved", 1, filesWith(title).size)

        instrumentation.runOnMainSync { first!!.finish() }
        startApp(EDITOR)
        val second = waitForPage(except = first, text = EDITOR)
        assertNotNull("the editor does not open again", second)
        instrumentation.runOnMainSync { second!!.onBackPressedDispatcher.onBackPressed() }
        assertNotNull("the resume is not in the list", waitForPage(text = title))
        instrumentation.runOnMainSync { second!!.finish() }
        filesWith(title).forEach { it.delete() }
    }

    /** Typing works at once, and the first PDF does not have to wait for this. */
    @Test
    fun setsUpLatexInTheBackground() {
        val home = File(instrumentation.targetContext.filesDir, "tex")
        home.deleteRecursively()
        startApp()
        val end = SystemClock.uptimeMillis() + LIMIT_MILLIS
        while (!File(finished(home), "formats").exists() && SystemClock.uptimeMillis() < end) {
            SystemClock.sleep(PAUSE_MILLIS)
        }
        assertNotNull("the files are not there", finished(home))
        val activity = checkNotNull(visibleActivity())
        instrumentation.runOnMainSync { activity.finish() }
    }

    private fun finished(home: File) = home.listFiles()?.firstOrNull { it.name != "partial" }

    @Test
    fun aJobGoesOnInTheBackground() {
        startApp()
        compile(COUNT_FOR_SECONDS)
        val activity = checkNotNull(visibleActivity())
        instrumentation.runOnMainSync { activity.moveTaskToBack(true) }
        SystemClock.sleep(LIMIT_MILLIS / 10)
        // Not startApp, which waits for a new activity
        instrumentation.targetContext.startActivity(intent())
        assertNotNull("the job is not finished", waitForPage(text = "Pages: 1"))
        instrumentation.runOnMainSync { activity.finish() }
    }

    /** Nobody waits for the old job, and it must not keep the new page from working. */
    @Test
    fun aNewPageCanCompileWhileAnOldJobRuns() {
        startApp()
        val first = visibleActivity()
        compile("\\\\loop\\\\iftrue\\\\repeat")
        instrumentation.runOnMainSync { webView(first!!).loadUrl("chrome://crash") }
        val second = waitForPage(except = first)
        assertNotNull("the page does not come back", second)
        compile("x")
        assertNotNull("the new job is not finished", waitForPage(text = "Pages: 1"))
        instrumentation.runOnMainSync { second!!.finish() }
    }

    /** Writes the number of pages at the end of the page. */
    private fun compile(body: String) =
        run(
            """
            const texDoc =
              '\\documentclass{article}\\begin{document}$body\\end{document}';
            Capacitor.nativePromise('Compiler', 'compile', { texDoc, inputs: [], fonts: [] })
              .then(({ pages }) => document.body.append('Pages: ' + pages));
            """,
        )

    private fun intent() =
        Intent(instrumentation.targetContext, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    private fun startApp(text: String = LIST) {
        instrumentation.startActivitySync(intent())
        assertNotNull("the page does not appear", waitForPage(text = text))
    }

    private fun resumes() =
        File(instrumentation.targetContext.filesDir, "resumes")
            .listFiles()
            .orEmpty()
            .filter { it.extension == "json" }

    private fun filesWith(text: String) = resumes().filter { text in it.readText() }

    private fun run(script: String) {
        val activity = checkNotNull(visibleActivity()) { "the app is not visible" }
        instrumentation.runOnMainSync { webView(activity).evaluateJavascript("{ $script }", null) }
    }

    /** Waits for an activity whose page shows the text, normally that of a button. */
    private fun waitForPage(
        except: Activity? = null,
        text: String = LIST,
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
        const val LIST = "New resume"
        const val EDITOR = "Edit resume"

        /** LaTeX, escaped for a text in JavaScript */
        const val COUNT_FOR_SECONDS =
            "\\\\newcount\\\\n\\\\loop\\\\advance\\\\n1 \\\\ifnum\\\\n<5000000 \\\\repeat x"
        const val CREATE_RESUME = """
            const buttons = [...document.querySelectorAll('button')];
            buttons.find(button => button.innerText === 'New resume').click();
        """
    }
}
