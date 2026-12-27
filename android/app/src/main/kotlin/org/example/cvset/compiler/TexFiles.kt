package org.example.cvset.compiler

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
        val free = home.usableSpace
        if (free < NEEDED_BYTES) {
            throw CompilerException(ErrorCode.OUT_OF_SPACE, "$free bytes are free")
        }
        try {
            openAsset("tex.zip").use { copyEntries(it, partial) }
            Files.move(partial.toPath(), target.toPath())
        } catch (e: IOException) {
            home.deleteRecursively()
            throw CompilerException(ErrorCode.NOT_READY, e.toString(), e)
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
        /** The files need about 50 MB */
        const val NEEDED_BYTES = 80L * 1024 * 1024
    }
}
