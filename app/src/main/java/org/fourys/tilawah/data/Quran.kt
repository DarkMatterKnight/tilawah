package org.fourys.tilawah.data

import android.content.res.AssetManager
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.util.concurrent.ConcurrentHashMap

const val PAGES = 604
const val BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"

data class Surah(
    val number: Int,
    val arabic: String,
    val meaning: String,
    val latin: String,
    val verses: Int,
    val meccan: Boolean,
    val juz: Int,
    val palette: String,
    val aliases: List<String>,
) {
    fun name(ar: Boolean) = if (ar) arabic else latin

    /** Al-Fatihah counts the basmala as its first verse; At-Tawbah has none. */
    val opensWithBasmala get() = number != 1 && number != 9
}

data class Verse(val surah: Int, val ayah: Int) : Comparable<Verse> {
    override fun compareTo(other: Verse) = compareValuesBy(this, other, Verse::surah, Verse::ayah)
}

class SurahText(val arabic: List<String>, val english: List<String>)

/** One line of a Mushaf page. */
sealed interface Row {
    data class Name(val surah: Int) : Row
    data object Basmala : Row
    data class Words(val parts: List<Part>) : Row
}

data class Part(val surah: Int, val ayah: Int, val text: String)

data class Passage(val english: String, val arabic: String, val parts: List<Triple<Int, Int, Int>>, val aliases: List<String>) {
    fun name(ar: Boolean) = if (ar) arabic else english
}

data class Photo(val id: Int, val file: String, val author: String, val license: String)

/** The text and its divisions. All of it is inside the app, so reading never needs a connection. */
object Quran {
    private lateinit var assets: AssetManager
    private val texts = ConcurrentHashMap<Int, SurahText>()
    private val rows = ConcurrentHashMap<Int, List<Row>>()

    fun open(assets: AssetManager) {
        this.assets = assets
    }

    fun asset(path: String) = assets.open(path).bufferedReader().use { it.readText() }
    private fun json(path: String) = Json.parseToJsonElement(asset(path))

    val surahs: List<Surah> by lazy {
        json("surahs.json").jsonArray.mapIndexed { i, e ->
            val a = e.jsonArray
            fun text(n: Int) = a[n].jsonPrimitive.content
            Surah(i + 1, text(0), text(1), text(2), a[3].jsonPrimitive.int, a[4].jsonPrimitive.int == 1, a[5].jsonPrimitive.int, text(6), a[7].jsonArray.map { it.jsonPrimitive.content })
        }
    }

    fun surah(n: Int) = surahs[n - 1]

    private fun verses(path: String) = json(path).jsonArray.map { Verse(it.jsonArray[0].jsonPrimitive.int, it.jsonArray[1].jsonPrimitive.int) }
    private val pageStarts by lazy { verses("pages.json") }
    private val juzStarts by lazy { verses("juz.json") }

    private val picks by lazy { json("picks.json").jsonObject }
    val popular by lazy { picks.getValue("popular").jsonArray.map { it.jsonPrimitive.int } }
    val wellKnown by lazy { picks.getValue("wellKnown").jsonArray.map { it.jsonPrimitive.int } }
    val daily by lazy { picks.getValue("daily").jsonArray.map { it.jsonArray[0].jsonPrimitive.int to it.jsonArray[1].jsonPrimitive.int } }
    val passages by lazy {
        picks.getValue("passages").jsonArray.map { p ->
            val o = p.jsonObject
            val name = o.getValue("name").jsonObject
            Passage(
                name.getValue("en").jsonPrimitive.content,
                name.getValue("ar").jsonPrimitive.content,
                o.getValue("parts").jsonArray.map { part ->
                    fun n(key: String) = part.jsonObject.getValue(key).jsonPrimitive.int
                    Triple(n("surah"), n("from"), n("to"))
                },
                o["aliases"]?.jsonArray.orEmpty().map { it.jsonPrimitive.content },
            )
        }
    }
    val photos by lazy {
        picks.getValue("photos").jsonObject.map { (id, p) ->
            fun text(key: String) = p.jsonObject.getValue(key).jsonPrimitive.content
            Photo(id.toInt(), text("file"), text("author"), text("license"))
        }.associateBy { it.id }
    }

    /** Reciters whose photo is on the website. Taken down there, it is gone here too. */
    val sharedPhotos by lazy { json("portraits.json").jsonArray.map { it.jsonPrimitive.int }.toSet() }

    fun text(surah: Int): SurahText = texts.getOrPut(surah) {
        val o = json("surah/$surah.json").jsonObject
        fun list(key: String) = o.getValue(key).jsonArray.map { it.jsonPrimitive.content }
        SurahText(list("ar"), list("en"))
    }

    /** The page of the Madinah Mushaf that a verse is on. No verse crosses pages. */
    fun pageOf(surah: Int, ayah: Int): Int {
        val at = pageStarts.binarySearch(Verse(surah, maxOf(1, ayah)))
        return if (at >= 0) at + 1 else -at - 1
    }

    fun firstOn(page: Int) = pageStarts[page - 1]

    fun versesOn(page: Int): List<Verse> = buildList {
        var v = pageStarts[page - 1]
        val end = pageStarts.getOrNull(page) ?: Verse(115, 1)
        while (v < end) {
            add(v)
            v = if (v.ayah < surah(v.surah).verses) v.copy(ayah = v.ayah + 1) else Verse(v.surah + 1, 1)
        }
    }

    fun juzOf(surah: Int, ayah: Int): Int {
        val at = juzStarts.binarySearch(Verse(surah, maxOf(1, ayah)))
        return if (at >= 0) at + 1 else -at - 1
    }

    fun juzStart(juz: Int) = juzStarts[juz - 1]

    fun juzPages(juz: Int): IntRange {
        val first = juzStart(juz)
        val last = juzStarts.getOrNull(juz)?.let { if (it.ayah > 1) it.copy(ayah = it.ayah - 1) else Verse(it.surah - 1, surah(it.surah - 1).verses) } ?: Verse(114, 6)
        return pageOf(first.surah, first.ayah)..pageOf(last.surah, last.ayah)
    }

    /** The printed lines of a page; the letters need that page's own font. */
    fun rows(page: Int): List<Row> = rows.getOrPut(page) {
        json("page/$page.json").jsonArray.map { row ->
            when (row) {
                is JsonPrimitive -> if (row.int == 0) Row.Basmala else Row.Name(row.int)
                is JsonArray -> Row.Words(row.map { p ->
                    val a = p.jsonArray
                    Part(a[0].jsonPrimitive.int, a[1].jsonPrimitive.int, (a[2].jsonPrimitive.content + (a.getOrNull(3)?.jsonPrimitive?.content ?: "")).replace(" ", ""))
                })
                else -> error("Page $page")
            }
        }
    }
}
