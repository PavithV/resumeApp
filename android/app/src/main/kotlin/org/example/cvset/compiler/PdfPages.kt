package org.example.cvset.compiler

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import androidx.core.graphics.createBitmap
import java.io.File

/** Draws the pages of a PDF, so that the app can show them without a PDF viewer. */
class PdfPages(
    private val folder: File,
) {
    /** Images of the last PDF would only take up space. */
    fun clear() {
        folder.deleteRecursively()
    }

    fun draw(
        pdf: File,
        page: Int,
    ): File {
        folder.mkdirs()
        // The page of the app may still remember an image with the same name
        val image = File(folder, "${System.nanoTime()}-$page.png")
        val bitmap =
            ParcelFileDescriptor.open(pdf, ParcelFileDescriptor.MODE_READ_ONLY).use { file ->
                PdfRenderer(file).use { it.openPage(page).use(::toBitmap) }
            }
        image.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 0, it) }
        bitmap.recycle()
        return image
    }

    private fun toBitmap(page: PdfRenderer.Page): Bitmap {
        val height = WIDTH * page.height / page.width
        val bitmap = createBitmap(WIDTH, height)
        // Without this the paper would be transparent
        bitmap.eraseColor(Color.WHITE)
        page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
        return bitmap
    }

    private companion object {
        /** Sharp on a phone, also when the user enlarges the page */
        const val WIDTH = 1440
    }
}
