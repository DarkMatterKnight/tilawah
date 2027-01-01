package org.fourys.tilawah.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.long
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/** Exact verse times, from the same source as the recordings. Saved, so they work offline too. */
object Timings {
    /** Surahs in which every reading breaks the verses at the same places. */
    private val sameInAllReadings = setOf(
        12, 15, 16, 25, 33, 48, 49, 50, 51, 54, 59, 60, 61, 62, 63, 64, 68, 76, 77, 81, 82, 83, 85, 87, 88, 90, 92, 93, 94, 95,
        100, 102, 104, 105, 108, 109, 110, 111, 113,
    )
    private lateinit var folder: File

    fun open(filesDir: File) {
        folder = File(filesDir, "timings").apply { mkdirs() }
    }

    fun canFollow(narration: Narration, surah: Int) = narration.hafsNumbering || surah in sameInAllReadings

    /**
     * Start of each verse in milliseconds, or null when the recording cannot be followed.
     * Throws when there is no connection, which says nothing about the recording.
     */
    suspend fun get(narration: Narration, surah: Int): LongArray? = withContext(Dispatchers.IO) {
        if (!canFollow(narration, surah)) return@withContext null
        val file = File(folder, "${narration.id}-$surah.json")
        val text = if (file.exists()) file.readText() else fetch("https://www.mp3quran.net/api/v3/ayat_timing?surah=$surah&read=${narration.id}")
        val times = parse(text, Quran.surah(surah).verses)
        if (times != null && !file.exists()) file.writeText(text)
        times
    }

    /** Accepted only if it is exactly verses 1..n in order: anything else would mark the wrong verse. */
    fun parse(text: String, verses: Int): LongArray? = runCatching {
        val list = Json.parseToJsonElement(text).jsonArray
            .map { it.jsonObject.getValue("ayah").jsonPrimitive.int to it.jsonObject.getValue("start_time").jsonPrimitive.long }
            .filter { it.first > 0 }.sortedBy { it.first }
        val good = list.size == verses && list.withIndex().all { (i, t) -> t.first == i + 1 && (i == 0 || t.second > list[i - 1].second) }
        if (good) LongArray(verses) { list[it].second } else null
    }.getOrNull()

    private fun fetch(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 10_000
        c.readTimeout = 15_000
        return try {
            if (c.responseCode != 200) throw IOException("Verse times: ${c.responseCode}")
            c.inputStream.bufferedReader().use { it.readText() }
        } finally {
            c.disconnect()
        }
    }
}

/** Verse being recited at a moment, or 0 before the first verse begins. */
fun LongArray.verseAt(position: Long): Int {
    val at = binarySearch(position)
    return if (at >= 0) at + 1 else -at - 1
}
