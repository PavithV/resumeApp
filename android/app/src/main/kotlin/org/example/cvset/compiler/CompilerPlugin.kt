package org.example.cvset.compiler

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.time.measureTimedValue

/** The native side of src/compiler/native.ts. */
@CapacitorPlugin(name = "Compiler")
class CompilerPlugin : Plugin() {
    private val installer by lazy { TexInstaller.forApp(context) }
    private val runner by lazy {
        TexRunner(File(context.applicationInfo.nativeLibraryDir, "libcvsettex.so"))
    }

    @PluginMethod
    fun prepare(call: PluginCall) =
        inBackground(call) {
            val time = measureTimedValue { installer.install() }.duration
            JSObject().put("millis", time.inWholeMilliseconds)
        }

    @PluginMethod
    fun compile(call: PluginCall) =
        inBackground(call) {
            val job = File(context.cacheDir, "job")
            val pdf = File(context.cacheDir, "resume.pdf")
            val (result, time) =
                measureTimedValue {
                    val source = writeJob(job, call)
                    runner.run(source, installer.install(), pdf)
                }
            JSObject()
                .put("path", pdf.path)
                .put("pages", result.pages)
                .put("missingCharacters", result.missingCharacters)
                .put("millis", time.inWholeMilliseconds)
                .put("peakKb", result.peakKb)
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
        work: () -> JSObject,
    ) {
        if (!busy.compareAndSet(false, true)) {
            call.reject("another job is running", ErrorCode.BUSY.id)
            return
        }
        worker.execute {
            val outcome = runCatching(work)
            busy.set(false)
            outcome.fold(call::resolve) { error ->
                val code = (error as? CompilerException)?.code ?: ErrorCode.CRASHED
                call.reject(error.message ?: error.toString(), code.id)
            }
        }
    }

    /** Shared, because a job goes on when Android replaces the activity and its plugins. */
    private companion object {
        val worker: ExecutorService = Executors.newSingleThreadExecutor()
        val busy = AtomicBoolean()
    }
}
