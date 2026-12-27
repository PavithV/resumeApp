package org.example.cvset.compiler

import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Build
import android.system.Os
import android.system.OsConstants
import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import kotlin.concurrent.thread
import kotlin.time.measureTimedValue

/**
 * Runs the real compiler on Android. PDFs, logs and measurements stay in
 * files/test-output, where the CI collects and checks them.
 */
@RunWith(AndroidJUnit4::class)
class CompilerOnDeviceTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private val app = instrumentation.targetContext
    private val testAssets = instrumentation.context.assets

    private val output = File(app.filesDir, "test-output").apply { mkdirs() }
    private val program = File(app.applicationInfo.nativeLibraryDir, "libcvsettex.so")
    private val runner = TexRunner(program)
    private lateinit var tex: TexFiles

    @Before
    fun install() {
        tex = TexInstaller.forApp(app).install()
    }

    /** Copies a case that scripts/render-cases.ts prepared. */
    private fun case(name: String): File {
        val target = File(app.cacheDir, "cases/$name")
        copy("cases/$name", target)
        return File(target, "main.tex")
    }

    private fun copy(
        asset: String,
        target: File,
    ) {
        val children = testAssets.list(asset).orEmpty()
        if (children.isEmpty()) {
            testAssets.open(asset).use { input -> target.outputStream().use(input::copyTo) }
        } else {
            target.mkdirs()
            children.forEach { copy("$asset/$it", File(target, it)) }
        }
    }

    private fun save(
        name: String,
        values: Map<String, Any?>,
    ) = File(output, "$name.json").writeText(JSONObject(values).toString(2))

    private fun document(body: String) =
        File(app.cacheDir, "document.tex").apply {
            writeText("\\documentclass{article}\\begin{document}$body\\end{document}")
        }

    @Test
    fun compilesEveryCase() {
        val names = testAssets.list("cases").orEmpty()
        assertTrue("no cases in the test app", names.isNotEmpty())

        val results =
            names.associateWith { name ->
                val pdf = File(output, "$name.pdf")
                val result = runner.run(case(name), tex, pdf)
                assertTrue("$name has no pages", result.pages > 0)
                assertEquals("$name lost characters", 0, result.missingCharacters)
                "${result.millis} ms, ${result.peakKb / KB_PER_MB} MB"
            }
        save("cases", results)
    }

    @Test
    fun survivesFiftyRuns() {
        val source = case("demo-t10")
        val runs =
            List(RUNS) {
                measureTimedValue { runner.run(source, tex, File(app.cacheDir, "run.pdf")) }
            }
        val millis = runs.map { it.duration.inWholeMilliseconds }
        val webView = WebView.getCurrentWebViewPackage()
        save(
            "measurements",
            mapOf(
                "api" to Build.VERSION.SDK_INT,
                "device" to "${Build.MODEL} ${Build.SUPPORTED_ABIS.first()}",
                "pageSize" to Os.sysconf(OsConstants._SC_PAGESIZE),
                "webView" to "${webView?.packageName} ${webView?.versionName}",
                "firstMillis" to millis.first(),
                "medianMillis" to millis.sorted()[RUNS / 2],
                "slowestMillis" to millis.max(),
                "peakMb" to runs.maxOf { it.value.peakKb } / KB_PER_MB,
            ),
        )
    }

    /** The first start only unpacks files, the format is already part of them. */
    @Test
    fun measuresTheFirstStart() {
        File(app.filesDir, "first").deleteRecursively()
        val (fresh, unpacking) = measureTimedValue { TexInstaller.forApp(app, "first").install() }

        val shipped = fresh.formats.listFiles().orEmpty()
        assertEquals("one format is shipped", 1, shipped.size)
        runner.run(document("x"), fresh, File(app.cacheDir, "first.pdf"))
        assertEquals(
            "the shipped format was not used",
            shipped.map { it.name },
            fresh.formats.list()?.toList(),
        )

        // For comparison: how long the device needs to make the format itself
        val shippedSize = shipped.first().length()
        fresh.formats.deleteRecursively()
        val own = runner.run(document("x"), fresh, File(app.cacheDir, "first.pdf"))
        save(
            "first-start",
            mapOf(
                "unpackMillis" to unpacking.inWholeMilliseconds,
                "buildFormatMillis" to own.millis,
                "buildFormatPeakMb" to own.peakKb / KB_PER_MB,
                "sameSizeAsShipped" to
                    (
                        fresh.formats
                            .listFiles()
                            ?.first()
                            ?.length() == shippedSize
                    ),
            ),
        )
        File(app.filesDir, "first").deleteRecursively()
    }

    @Test
    fun reportsLatexErrors() {
        val error =
            assertThrows(CompilerException::class.java) {
                runner.run(document("\\unknown"), tex, File(app.cacheDir, "error.pdf"))
            }
        assertEquals(ErrorCode.LATEX_ERROR, error.code)
        assertTrue(error.message, error.message.orEmpty().contains("Undefined control sequence"))
    }

    @Test
    fun stopsAnEndlessDocument() {
        val error =
            assertThrows(CompilerException::class.java) {
                TexRunner(program, limitMillis = 3_000)
                    .run(document("\\loop\\iftrue\\repeat"), tex, File(app.cacheDir, "endless.pdf"))
            }
        assertEquals(ErrorCode.TIMEOUT, error.code)
    }

    @Test
    fun stopsWhenTheUserCancels() {
        val cancellation = Cancellation()
        thread {
            Thread.sleep(CANCEL_MILLIS)
            cancellation.request()
        }
        val (error, time) =
            measureTimedValue {
                assertThrows(CompilerException::class.java) {
                    val pdf = File(app.cacheDir, "cancelled.pdf")
                    runner.run(document("\\loop\\iftrue\\repeat"), tex, pdf, cancellation)
                }
            }
        assertEquals(ErrorCode.CANCELLED, error.code)
        assertTrue("took $time", time.inWholeMilliseconds < TexRunner.LIMIT_MILLIS / 2)
    }

    @Test
    fun drawsThePages() {
        val pdf = File(app.cacheDir, "drawn.pdf")
        runner.run(document("\\rule{5cm}{5cm}\\newpage x"), tex, pdf)
        val folder = File(app.cacheDir, "drawn")
        val pages = PdfPages(folder)

        val images = List(2) { BitmapFactory.decodeFile(pages.draw(pdf, it).path) }
        val dark =
            images.map { image ->
                val pixels = IntArray(image.width * image.height)
                image.getPixels(pixels, 0, image.width, 0, 0, image.width, image.height)
                assertEquals("the paper is not white", Color.WHITE, pixels.first())
                pixels.count { it == Color.BLACK }.toFloat() / pixels.size
            }
        // The black square covers 4 % of the first page
        assertTrue("$dark", dark[0] > 0.03f && dark[0] < 0.06f)
        assertTrue("$dark", dark[1] < 0.01f)

        pages.clear()
        assertFalse(folder.exists())
    }

    private companion object {
        const val CANCEL_MILLIS = 1_500L
        const val RUNS = 50
        const val KB_PER_MB = 1024
    }
}
