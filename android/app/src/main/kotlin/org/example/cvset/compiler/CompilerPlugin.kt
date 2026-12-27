package org.example.cvset.compiler

import android.content.Context
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference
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
        inBackground(call) {
            val time = measureTimedValue { installer.install() }.duration
            JSObject().put("millis", time.inWholeMilliseconds)
        }

    @PluginMethod
    fun compile(call: PluginCall) {
        val cancellation = Cancellation()
        inBackground(call, cancellation) {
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
        current.get()?.request()
        call.resolve()
    }

    /** Draws a page of the last PDF, the first one is 0. */
    @PluginMethod
    fun drawPage(call: PluginCall) {
        worker.execute {
            runCatching { pages.draw(pdf, requireNotNull(call.getInt("page")) { "no page" }) }
                .fold({ call.resolve(JSObject().put("path", it.path)) }) { error ->
                    call.reject(error.toString(), ErrorCode.CRASHED.id)
                }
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

    /** Only one job runs at a time, a second one is refused instead of queued. */
    private fun inBackground(
        call: PluginCall,
        cancellation: Cancellation = Cancellation(),
        work: () -> JSObject,
    ) {
        if (!current.compareAndSet(null, cancellation)) {
            call.reject("another job is running", ErrorCode.BUSY.id)
            return
        }
        worker.execute {
            val outcome = runCatching(work)
            current.set(null)
            outcome.fold(call::resolve) { error ->
                val code = (error as? CompilerException)?.code ?: ErrorCode.CRASHED
                call.reject(error.message ?: error.toString(), code.id)
            }
        }
    }

    /** Shared, because a job goes on when Android replaces the activity and its plugins. */
    private companion object {
        val worker: ExecutorService = Executors.newSingleThreadExecutor()

        /** The running job, null when there is none */
        val current = AtomicReference<Cancellation>()
    }
}
