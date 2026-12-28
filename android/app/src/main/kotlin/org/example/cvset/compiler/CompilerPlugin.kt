package org.example.cvset.compiler

import android.content.Context
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import kotlin.time.measureTimedValue

/** Where the compiler leaves its result until the next one is complete. */
fun lastPdf(context: Context) = File(context.cacheDir, "resume.pdf")

/** The native side of src/compiler/native.ts. */
@CapacitorPlugin(name = "Compiler")
class CompilerPlugin : Plugin() {
    private val installer by lazy { TexInstaller.forApp(context) }
    private val runner by lazy {
        TexRunner(File(context.applicationInfo.nativeLibraryDir, "libcvsettex.so"))
    }

    private val pdf by lazy { lastPdf(context) }
    private val pages by lazy { PdfPages(File(context.cacheDir, "pages")) }

    @PluginMethod
    fun prepare(call: PluginCall) =
        jobs.run {
            answer(call) {
                val time = measureTimedValue { installer.install() }.duration
                JSObject().put("millis", time.inWholeMilliseconds)
            }
        }

    @PluginMethod
    fun compile(call: PluginCall) =
        jobs.startJob { cancellation ->
            answer(call) {
                val job = File(context.cacheDir, "job")
                val (result, time) =
                    measureTimedValue {
                        val source = writeJob(job, call)
                        runner.run(source, installer.install(), pdf, cancellation)
                    }
                pages.clear()
                JSObject()
                    .put("path", pdf.path)
                    .put("pages", result.pages)
                    .put("missingCharacters", result.missingCharacters)
                    .put("millis", time.inWholeMilliseconds)
                    .put("peakKb", result.peakKb)
            }
        }

    /** Capacitor calls the methods one after the other, so this never overtakes [compile]. */
    @PluginMethod
    fun cancel(call: PluginCall) {
        jobs.cancelJob()
        call.resolve()
    }

    /** Draws a page of the last PDF, the first one is 0. */
    @PluginMethod
    fun drawPage(call: PluginCall) =
        jobs.run {
            answer(call) {
                val page = requireNotNull(call.getInt("page")) { "no page" }
                JSObject().put("path", pages.draw(pdf, page).path)
            }
        }

    /** Puts the document and its files into an empty folder. */
    private fun writeJob(
        job: File,
        call: PluginCall,
    ): File {
        job.deleteRecursively()
        val fonts = File(job, "fonts").apply { mkdirs() }
        copyAssets(call.getArray("inputs"), job)
        copyAssets(call.getArray("fonts"), fonts)
        return File(job, "main.tex").apply { writeText(call.getString("texDoc").orEmpty()) }
    }

    private fun copyAssets(
        paths: JSArray?,
        folder: File,
    ) {
        paths?.toList<String>().orEmpty().forEach { path ->
            context.assets.open("public$path").use { input ->
                File(folder, path.substringAfterLast('/')).outputStream().use(input::copyTo)
            }
        }
    }

    private fun answer(
        call: PluginCall,
        work: () -> JSObject,
    ) = runCatching(work).fold(call::resolve) { error ->
        call.reject(error.message ?: error.toString(), codeOf(error).id)
    }

    /** Shared, because a job goes on when Android replaces the activity and its plugins. */
    private companion object {
        val jobs = JobQueue()
    }
}
