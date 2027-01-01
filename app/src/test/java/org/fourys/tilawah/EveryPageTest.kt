package org.fourys.tilawah

import android.graphics.Typeface
import android.text.TextPaint
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Row
import org.fourys.tilawah.data.unpackWoff
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File
import java.nio.ByteBuffer

/**
 * Checks each word on all 604 pages against the widths its font was drawn with.
 * A difference means words overlap or are missing. Needs the fonts in a folder:
 * ./gradlew testDebugUnitTest -PmushafFonts=/folder/with/p1.woff
 */
@RunWith(RobolectricTestRunner::class)
class EveryPageTest {
    private class Widths(font: ByteArray) {
        private val b = ByteBuffer.wrap(font)
        private val tables = (0 until b.getShort(4)).associate { i -> String(font, 12 + i * 16, 4) to b.getInt(12 + i * 16 + 8) }
        val names = tables.keys
        val em = b.getShort(tables.getValue("head") + 18).toInt()
        private val long = b.getShort(tables.getValue("hhea") + 34).toInt()
        private val glyphs = HashMap<Int, Int>().apply {
            val cmap = tables.getValue("cmap")
            val at = (0 until b.getShort(cmap + 2)).map { cmap + b.getInt(cmap + 4 + it * 8 + 4) }.first { b.getShort(it).toInt() == 4 }
            val n = b.getShort(at + 6) / 2
            fun u(o: Int) = b.getShort(o).toInt() and 0xFFFF
            for (s in 0 until n) for (c in u(at + 16 + n * 2 + s * 2)..u(at + 14 + s * 2)) {
                val delta = u(at + 16 + n * 4 + s * 2)
                val range = at + 16 + n * 6 + s * 2
                val g = if (u(range) == 0) (c + delta) and 0xFFFF else u(range + u(range) + (c - u(at + 16 + n * 2 + s * 2)) * 2).let { if (it == 0) 0 else (it + delta) and 0xFFFF }
                if (g != 0) put(c, g)
            }
        }
        fun of(c: Char) = glyphs[c.code]?.let { g -> b.getShort(tables.getValue("hmtx") + minOf(g, long - 1) * 4).toInt() and 0xFFFF }
    }

    @Test fun `no word on any page overlaps or is missing`() {
        val folder = System.getProperty("mushafFonts")?.let(::File)
        assumeTrue("No fonts given", folder?.isDirectory == true)
        val wrong = mutableListOf<String>()
        var words = 0
        for (page in 1..604) {
            val bytes = unpackWoff(File(folder, "p$page.woff").readBytes())
            val widths = Widths(bytes)
            assertTrue("hdmx" !in widths.names && "GPOS" !in widths.names)
            val file = File.createTempFile("page$page", ".ttf").apply { writeBytes(bytes) }
            val paint = TextPaint(TextPaint.LINEAR_TEXT_FLAG or TextPaint.SUBPIXEL_TEXT_FLAG).apply { typeface = Typeface.createFromFile(file); textSize = 61f }
            for (row in Quran.rows(page).filterIsInstance<Row.Words>()) {
                val line = row.parts.joinToString("") { it.text }
                val drawn = FloatArray(line.length).also { paint.getTextRunAdvances(line.toCharArray(), 0, line.length, 0, line.length, true, it, 0) }
                line.forEachIndexed { i, c ->
                    words++
                    val right = widths.of(c)?.let { it * 61f / widths.em }
                    if (right == null || kotlin.math.abs(right - drawn[i]) > 0.6f) wrong += "page $page ${"%04x".format(c.code)}: $right, drawn ${drawn[i]}"
                }
            }
            file.delete()
        }
        println("Checked $words words and signs")
        assertEquals(wrong.take(20).joinToString("\n"), 0, wrong.size)
    }
}
