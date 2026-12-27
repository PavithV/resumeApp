package org.example.cvset

import android.app.Activity
import android.content.Intent
import android.os.SystemClock
import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry
import androidx.test.runner.lifecycle.Stage
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNotSame
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

@RunWith(AndroidJUnit4::class)
class MainActivityTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    /** Android ends the process that draws the page when memory is short. */
    @Test
    fun showsThePageAgainAfterItsProcessIsGone() {
        val intent =
            Intent(instrumentation.targetContext, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        instrumentation.startActivitySync(intent)
        val first = waitForPage(except = null)
        assertNotNull("the page does not appear", first)

        instrumentation.runOnMainSync { webView(first!!).loadUrl("chrome://crash") }

        val second = waitForPage(except = first)
        assertNotNull("the page does not come back", second)
        assertNotSame(first, second)
        instrumentation.runOnMainSync { second!!.finish() }
    }

    /** Waits for an activity whose page shows the button. */
    private fun waitForPage(except: Activity?): MainActivity? {
        val end = SystemClock.uptimeMillis() + LIMIT_MILLIS
        while (SystemClock.uptimeMillis() < end) {
            val activity = visibleActivity()
            if (activity != null && activity !== except && "PDF erstellen" in textOf(activity)) {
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
