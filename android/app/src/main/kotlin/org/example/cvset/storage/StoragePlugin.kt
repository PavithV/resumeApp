package org.example.cvset.storage

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File

/** The native side of src/storage/native.ts. Capacitor calls it outside the main thread. */
@CapacitorPlugin(name = "Storage")
class StoragePlugin : Plugin() {
    private val files by lazy { ResumeFiles(File(context.filesDir, "resumes")) }

    @PluginMethod
    fun readAll(call: PluginCall) =
        answer(call) {
            val list =
                files.readAll().map { (id, text) -> JSObject().put("id", id).put("text", text) }
            JSObject().put("files", JSArray(list))
        }

    @PluginMethod
    fun write(call: PluginCall) =
        answer(call) {
            files.write(idOf(call), requireNotNull(call.getString("text")) { "no text" })
            JSObject()
        }

    @PluginMethod
    fun delete(call: PluginCall) =
        answer(call) {
            files.delete(idOf(call))
            JSObject()
        }

    private fun idOf(call: PluginCall) = requireNotNull(call.getString("id")) { "no ID" }

    private fun answer(
        call: PluginCall,
        work: () -> JSObject,
    ) = runCatching(work).fold(call::resolve) { error ->
        call.reject(error.toString(), errorCode(error))
    }
}

/** The codes are part of the interface in src/storage/storage.ts. */
internal fun errorCode(error: Throwable) =
    // The text of ENOSPC, neither Java nor Android has an exception for it
    if ("No space left on device" in error.message.orEmpty()) "out_of_space" else "failed"
