package org.fourys.tilawah.data

import android.graphics.Typeface
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.nio.ByteBuffer
import java.util.concurrent.ConcurrentHashMap
import java.util.zip.Inflater
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Each page of the Madinah Mushaf has its own font, made by the King Fahd
 * Complex. It is fetched once (about 45 KB) and then kept.
 */
object PageFonts {
    private lateinit var folder: File
    private val ready = ConcurrentHashMap<Int, Typeface>()

    fun open(filesDir: File) {
        folder = File(filesDir, "mushaf").apply { mkdirs() }
    }

    fun ready(page: Int) = ready[page]
    fun saved(page: Int) = file(page).exists()
    private fun file(page: Int) = File(folder, "p$page.ttf")

    suspend fun load(page: Int): Typeface? = ready[page] ?: withContext(Dispatchers.IO) {
        runCatching {
            val file = file(page)
            if (!file.exists()) {
                val temporary = File(folder, "p$page.new")
                temporary.writeBytes(unpackWoff(download(page)))
                check(temporary.renameTo(file))
            }
            Typeface.createFromFile(file).also { ready[page] = it }
        }.getOrNull()
    }

    private fun download(page: Int): ByteArray {
        val c = URL("https://verses.quran.foundation/fonts/quran/hafs/v2/woff/p$page.woff").openConnection() as HttpURLConnection
        c.connectTimeout = 10_000
        c.readTimeout = 20_000
        return try {
            check(c.responseCode == 200)
            c.inputStream.use { it.readBytes() }
        } finally {
            c.disconnect()
        }
    }
}

/** Android can't open web fonts, but this kind is an ordinary font with each table zipped. */
fun unpackWoff(woff: ByteArray): ByteArray {
    val b = ByteBuffer.wrap(woff)
    require(b.getInt(0) == 0x774F4646) { "Not a WOFF font" }
    val count = b.getShort(12).toInt()
    class Table(val tag: Int, val data: ByteArray, val checksum: Int)
    // Left out: widths fixed for old screens, which Android obeys and then words overlap, and a stray
    // spacing rule (GPOS) that pushes the first two words of every page into each other.
    val outdated = setOf("hdmx", "VDMX", "LTSH", "GPOS").map { ByteBuffer.wrap(it.toByteArray()).int }
    val tables = (0 until count).map { 44 + it * 20 }.filter { b.getInt(it) !in outdated }.map { at ->
        val offset = b.getInt(at + 4)
        val packed = b.getInt(at + 8)
        val size = b.getInt(at + 12)
        val data = if (packed == size) woff.copyOfRange(offset, offset + size) else ByteArray(size).also { out ->
            val inflater = Inflater()
            inflater.setInput(woff, offset, packed)
            var n = 0
            while (n < size) {
                val got = inflater.inflate(out, n, size - n)
                check(got > 0) { "Damaged font" }
                n += got
            }
            inflater.end()
        }
        Table(b.getInt(at), data, b.getInt(at + 16))
    }
    val kept = tables.size
    val log = 31 - Integer.numberOfLeadingZeros(kept)
    val head = ByteBuffer.allocate(12 + 16 * kept)
    head.putInt(b.getInt(4)).putShort(kept.toShort()).putShort((16 shl log).toShort()).putShort(log.toShort()).putShort((kept * 16 - (16 shl log)).toShort())
    var offset = head.capacity()
    for (t in tables) {
        head.putInt(t.tag).putInt(t.checksum).putInt(offset).putInt(t.data.size)
        offset += (t.data.size + 3) and -4
    }
    val out = ByteArrayOutputStream(offset)
    out.write(head.array())
    for (t in tables) {
        out.write(t.data)
        repeat(((t.data.size + 3) and -4) - t.data.size) { out.write(0) }
    }
    return out.toByteArray()
}
