package org.example.cvset.compiler

import android.annotation.SuppressLint
import android.content.Context
import android.os.storage.StorageManager
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.nio.file.Files
import java.util.zip.ZipInputStream

/** The unpacked TeX files, see tex/pack.py for how they are made. */
class TexFiles(
    folder: File,
) {
    val bundle = File(folder, "bundle")
    val formats = File(folder, "formats")
}

/**
 * Unpacks the TeX files that ship with the app. Each version gets its own
 * folder, which only appears under its final name when it is complete.
 */
class TexInstaller(
    private val home: File,
    /** Makes room for so many bytes or throws an [IOException]. */
    private val reserve: (Long) -> Unit,
    private val openAsset: (String) -> InputStream,
) {
    fun install(): TexFiles {
        val version = openAsset("tex.version").use { it.readBytes().decodeToString().trim() }
        val target = File(home, version)
        if (!target.isDirectory) {
            unpack(target)
        }
        return TexFiles(target)
    }

    private fun unpack(target: File) {
        // Older versions and the rest of an interrupted attempt
        home.deleteRecursively()
        val partial = File(home, "partial")
        partial.mkdirs()
        try {
            reserve(NEEDED_BYTES)
        } catch (e: IOException) {
            throw CompilerException(ErrorCode.OUT_OF_SPACE, e.toString(), e)
        }
        try {
            openAsset("tex.zip").use { copyEntries(it, partial) }
            Files.move(partial.toPath(), target.toPath())
        } catch (e: IOException) {
            home.deleteRecursively()
            val code = codeOf(e).takeIf { it == ErrorCode.OUT_OF_SPACE } ?: ErrorCode.NOT_READY
            throw CompilerException(code, e.toString(), e)
        }
    }

    private fun copyEntries(
        input: InputStream,
        folder: File,
    ) {
        val zip = ZipInputStream(input.buffered())
        generateSequence { zip.nextEntry }.forEach { entry ->
            val file = File(folder, entry.name)
            if (!file.canonicalPath.startsWith(folder.canonicalPath + File.separator)) {
                throw IOException("path leaves the folder: ${entry.name}")
            }
            file.parentFile?.mkdirs()
            file.outputStream().use { zip.copyTo(it) }
        }
    }

    companion object {
        // Asks for allocateBytes, which comes first here
        @SuppressLint("UsableSpace")
        fun forApp(
            context: Context,
            folder: String = "tex",
        ): TexInstaller {
            val storage = context.getSystemService(StorageManager::class.java)
            return TexInstaller(
                home = File(context.filesDir, folder),
                reserve = { bytes ->
                    try {
                        // Clears cached data of other apps when space is short
                        storage.allocateBytes(storage.getUuidForPath(context.filesDir), bytes)
                    } catch (e: IOException) {
                        // Android refuses early, it keeps up to 500 MB for itself
                        if (context.filesDir.usableSpace < bytes) throw e
                    }
                },
                openAsset = context.assets::open,
            )
        }

        /** The files need about 50 MB */
        const val NEEDED_BYTES = 80L * 1024 * 1024
    }
}
