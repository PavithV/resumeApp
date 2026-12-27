package org.example.cvset.storage

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.nio.file.Files
import java.nio.file.StandardCopyOption

/** One text file per resume. A file is always complete, either the old or the new one. */
class ResumeFiles(
    private val folder: File,
) {
    private val partial = File(folder, "partial")

    /** The texts by ID. A file that cannot be read has an empty text, so that the user sees it. */
    fun readAll(): Map<String, String> =
        synchronized(LOCK) {
            folder.mkdirs()
            // The rest of an interrupted attempt
            partial.delete()
            // An empty list would look as if all resumes were gone
            val files = folder.listFiles() ?: throw IOException("cannot list $folder")
            files
                .filter { it.name.endsWith(SUFFIX) }
                .associateBy({ it.name.removeSuffix(SUFFIX) }) { file ->
                    runCatching { file.readText() }.getOrDefault("")
                }
        }

    fun write(
        id: String,
        text: String,
    ) = synchronized(LOCK) {
        val target = fileOf(id)
        folder.mkdirs()
        try {
            FileOutputStream(partial).use {
                it.write(text.toByteArray())
                // Otherwise the new name may be on the disk before the text
                it.fd.sync()
            }
            Files.move(
                partial.toPath(),
                target.toPath(),
                StandardCopyOption.ATOMIC_MOVE,
                StandardCopyOption.REPLACE_EXISTING,
            )
        } finally {
            partial.delete()
        }
        Unit
    }

    fun delete(id: String) =
        synchronized(LOCK) {
            Files.deleteIfExists(fileOf(id).toPath())
            Unit
        }

    private fun fileOf(id: String): File {
        require(id.matches(ID)) { "not an ID: $id" }
        return File(folder, id + SUFFIX)
    }

    /** Shared, because Android can replace the activity and its plugins during a write. */
    private companion object {
        val LOCK = Any()
        val ID = Regex("[0-9a-z]+")
        const val SUFFIX = ".json"
    }
}
