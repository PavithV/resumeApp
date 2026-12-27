package org.example.cvset.exchange

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import org.example.cvset.compiler.lastPdf
import org.example.cvset.storage.errorCode
import java.io.File
import java.io.IOException
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * The native side of src/exchange/native.ts. The dialogs of Android give access
 * to exactly the chosen file, so the app needs no permission.
 *
 * Android may end the app while a dialog is open. Capacitor then calls the
 * callback again after the restart, so a file is still saved, although the page
 * that asked for it is gone. That is why the callbacks only use what is on disk
 * and in the arguments of the call.
 */
@CapacitorPlugin(name = "Exchange")
class ExchangePlugin : Plugin() {
    private val outbox by lazy { Outbox.forApp(context) }

    @PluginMethod
    fun open(call: PluginCall) {
        // Not only JSON: many apps give such files another type, and Android
        // would not let the user choose them
        val intent =
            Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("*/*")
        start(call) { startActivityForResult(call, intent, "opened") }
    }

    @ActivityCallback
    fun opened(
        call: PluginCall?,
        result: ActivityResult,
    ) = answer(call) {
        val file =
            chosen(result)?.let { uri ->
                val input =
                    context.contentResolver.openInputStream(uri) ?: throw IOException("no content")
                JSObject().put("name", nameOf(uri)).put("text", input.use(::readText))
            }
        JSObject().apply { if (file != null) put("file", file) }
    }

    /** Puts the file into the app's own storage until the user has chosen a place for it. */
    @PluginMethod
    fun stage(call: PluginCall) =
        answer(call) {
            outbox.put(nameIn(call), requireNotNull(call.getString("text")) { "no text" })
            JSObject()
        }

    /** The same for the PDF that the compiler has made last. */
    @PluginMethod
    fun stagePdf(call: PluginCall) =
        answer(call) {
            outbox.put(nameIn(call), lastPdf(context))
            JSObject()
        }

    @PluginMethod
    fun save(call: PluginCall) =
        start(call) {
            val file = outbox.file(nameIn(call))
            val intent =
                Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(typeOf(file))
                    .putExtra(Intent.EXTRA_TITLE, file.name)
            startActivityForResult(call, intent, "saved")
        }

    @ActivityCallback
    fun saved(
        call: PluginCall?,
        result: ActivityResult,
    ) = answer(call) {
        val uri = chosen(result)
        if (uri != null && call != null) {
            write(outbox.file(nameIn(call)), uri)
        }
        JSObject().put("saved", uri != null)
    }

    @PluginMethod
    fun share(call: PluginCall) =
        start(call) {
            activity.startActivity(shareIntent(context, outbox.file(nameIn(call))))
            call.resolve()
        }

    private fun write(
        file: File,
        target: Uri,
    ) {
        val resolver = context.contentResolver
        runCatching {
            // "t" because the user may have chosen a longer file to replace
            val output = resolver.openOutputStream(target, "wt") ?: throw IOException("no access")
            output.use { file.inputStream().use { input -> input.copyTo(it) } }
        }.onFailure { error ->
            // Better no file than a broken one that looks like a backup
            runCatching { DocumentsContract.deleteDocument(resolver, target) }
            throw error
        }
    }

    private fun chosen(result: ActivityResult) =
        result.data?.data.takeIf { result.resultCode == Activity.RESULT_OK }

    private fun nameOf(uri: Uri): String =
        context.contentResolver
            .query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
            ?.use { if (it.moveToFirst()) it.getString(0) else null }
            .orEmpty()

    private fun nameIn(call: PluginCall) = requireNotNull(call.getString("name")) { "no name" }

    /** An error here would end the app, Capacitor does not catch it. */
    private fun start(
        call: PluginCall,
        work: () -> Unit,
    ) {
        runCatching(work).onFailure { reject(call, it) }
    }

    /** In the background: the file may have to come from the cloud first. */
    private fun answer(
        call: PluginCall?,
        work: () -> JSObject,
    ) = worker.execute {
        runCatching(work).fold({ call?.resolve(it) }) { error -> call?.let { reject(it, error) } }
    }

    private fun reject(
        call: PluginCall,
        error: Throwable,
    ) {
        val code =
            when (error) {
                is ExchangeException -> error.code
                is ActivityNotFoundException -> "no_app"
                else -> errorCode(error)
            }
        call.reject(error.toString(), code)
    }

    private companion object {
        val worker: ExecutorService = Executors.newSingleThreadExecutor()
    }
}
