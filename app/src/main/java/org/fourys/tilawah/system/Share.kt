package org.fourys.tilawah.system

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.core.content.res.ResourcesCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Verse
import org.fourys.tilawah.ui.digits
import java.io.File

fun shareText(context: Context, text: String) =
    context.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))

fun copyText(context: Context, text: String, done: String) {
    context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText(null, text))
    // Newer versions of Android say so themselves.
    if (Build.VERSION.SDK_INT < 33) Toast.makeText(context, done, Toast.LENGTH_SHORT).show()
}

/** A verse on its surah's cover, tall enough for a WhatsApp status. */
fun drawVerse(context: Context, v: Verse, ar: Boolean): Bitmap {
    val w = 1080
    val h = 1920
    val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    val cover = context.assets.open("covers/${v.surah}-dark.webp").use(BitmapFactory::decodeStream)
    val side = minOf(cover.width, cover.height * w / h)
    canvas.drawBitmap(cover, Rect((cover.width - side) / 2, 0, (cover.width + side) / 2, cover.height), Rect(0, 0, w, h), Paint(Paint.FILTER_BITMAP_FLAG))
    fun paint(font: Typeface?, size: Float, alpha: Int = 255) = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { typeface = font; textSize = size; color = Color.WHITE; this.alpha = alpha }
    val amiri = ResourcesCompat.getFont(context, R.font.amiri_quran)
    val readex = ResourcesCompat.getFont(context, R.font.readex_medium)
    fun block(text: String, p: TextPaint, spacing: Float) =
        StaticLayout.Builder.obtain(text, 0, text.length, p, w - 180).setAlignment(Layout.Alignment.ALIGN_CENTER).setLineSpacing(0f, spacing).setIncludePad(true).build()
    val words = Quran.text(v.surah)
    // The longest verses fill the picture; they get smaller letters, never fewer words.
    var size = 92f
    var verse = block(words.arabic[v.ayah - 1], paint(amiri, size), 1.05f)
    var meaning = if (ar) null else block(words.english[v.ayah - 1], paint(readex, 40f, 225), 1.25f)
    while (verse.height + (meaning?.height ?: 0) > 1380 && size > 20f) {
        size -= 4f
        verse = block(words.arabic[v.ayah - 1], paint(amiri, size), 1.05f)
        meaning = if (ar) null else block(words.english[v.ayah - 1], paint(readex, minOf(40f, size * 0.62f), 225), 1.25f)
    }
    val tall = verse.height + (meaning?.let { it.height + 50 } ?: 0)
    canvas.save()
    canvas.translate(90f, (h - tall) / 2f - 40)
    verse.draw(canvas)
    meaning?.let { canvas.translate(0f, verse.height + 50f); it.draw(canvas) }
    canvas.restore()
    val s = Quran.surah(v.surah)
    val foot = paint(readex, 38f, 235).apply { textAlign = Paint.Align.CENTER }
    canvas.drawText(if (ar) "سورة ${s.arabic}، الآية ${v.ayah}".digits(true) else "Surah ${s.latin}, verse ${v.ayah}", w / 2f, h - 190f, foot)
    canvas.drawText("quran.4ys.org", w / 2f, h - 125f, paint(readex, 30f, 190).apply { textAlign = Paint.Align.CENTER })
    return out
}

suspend fun shareVerse(context: Context, v: Verse, ar: Boolean) {
    val uri = withContext(Dispatchers.Default) {
        val folder = File(context.cacheDir, "shared").apply { mkdirs() }
        folder.listFiles()?.forEach { it.delete() }
        val file = File(folder, "${v.surah}-${v.ayah}.png")
        file.outputStream().use { drawVerse(context, v, ar).compress(Bitmap.CompressFormat.PNG, 100, it) }
        FileProvider.getUriForFile(context, "${context.packageName}.files", file)
    }
    val send = Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    send.clipData = ClipData.newRawUri(null, uri)
    context.startActivity(Intent.createChooser(send, null))
}
