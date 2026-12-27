package org.example.cvset.exchange

import android.content.ClipData
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File

/** Holds the one file that the user is saving or sharing. */
class Outbox(
    private val folder: File,
) {
    /** Replaces the last one, so that no old resumes pile up. */
    fun put(
        name: String,
        text: String,
    ): File = replace(name) { it.writeText(text) }

    fun put(
        name: String,
        source: File,
    ): File = replace(name) { source.copyTo(it) }

    private fun replace(
        name: String,
        write: (File) -> Unit,
    ): File {
        val file = file(name)
        folder.deleteRecursively()
        folder.mkdirs()
        write(file)
        return file
    }

    fun file(name: String): File {
        require(
            name.isNotEmpty() && '/' !in name && !name.startsWith("."),
        ) { "not a file name: $name" }
        return File(folder, name)
    }

    companion object {
        /** The folder is also in res/xml/shared_files.xml. */
        fun forApp(context: Context) = Outbox(File(context.cacheDir, "shared"))
    }
}

/** The app hands out nothing but resumes, as PDF or JSON. */
fun typeOf(file: File) = if (file.extension == "pdf") "application/pdf" else "application/json"

/** Opens the list of apps that can take the file. Only the chosen one may read it. */
fun shareIntent(
    context: Context,
    file: File,
): Intent {
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
    val send =
        Intent(Intent.ACTION_SEND)
            .setType(typeOf(file))
            .putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    // Without it the list itself may not show the name of the file
    send.clipData = ClipData.newRawUri(file.name, uri)
    return Intent.createChooser(send, null)
}
