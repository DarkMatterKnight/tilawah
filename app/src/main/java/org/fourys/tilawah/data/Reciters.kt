package org.fourys.tilawah.data

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonPrimitive

const val ALAFASY = 123

data class Narration(
    val id: Int,
    val english: String,
    val arabic: String,
    val styleEnglish: String,
    val styleArabic: String,
    val server: String,
    val surahs: Set<Int>,
    /** Uses the same verse numbering as the Hafs text shown in the app. */
    val hafsNumbering: Boolean,
) {
    fun label(ar: Boolean) = listOf(if (ar) arabic else english, if (ar) styleArabic else styleEnglish).filter { it.isNotEmpty() }.joinToString(if (ar) "، " else ", ")
    fun url(surah: Int) = server + surah.toString().padStart(3, '0') + ".mp3"
}

data class Reciter(val id: Int, val english: String, val arabic: String, val narrations: List<Narration>) {
    fun name(ar: Boolean) = if (ar) arabic else english
}

object Reciters {
    private val everySurah = (1..114).toSet()

    val all: List<Reciter> by lazy {
        Json.parseToJsonElement(Quran.asset("reciters.json")).jsonArray.map { r ->
            val a = r.jsonArray
            Reciter(a[0].jsonPrimitive.int, a[1].jsonPrimitive.content, a[2].jsonPrimitive.content, a[3].jsonArray.map { n ->
                val m = n.jsonArray
                fun text(i: Int) = m[i].jsonPrimitive.content
                val surahs = (m[6] as? JsonArray)?.map { it.jsonPrimitive.int }?.toSet() ?: everySurah
                Narration(m[0].jsonPrimitive.int, text(1), text(2), text(3), text(4), text(5).replace("http://", "https://"), surahs, m[7].jsonPrimitive.int == 1)
            })
        }
    }
    private val byNarration by lazy { all.flatMap { r -> r.narrations.map { it.id to (r to it) } }.toMap() }
    private val byId by lazy { all.associateBy { it.id } }

    fun find(narration: Int) = byNarration[narration]
    fun reciter(id: Int) = byId[id]

    /** The chosen recording if it has the surah, else the same reciter's, else Alafasy's. */
    fun withSurah(narration: Int, surah: Int): Narration {
        val (reciter, chosen) = find(narration) ?: find(ALAFASY)!!
        if (surah in chosen.surahs) return chosen
        return reciter.narrations.firstOrNull { surah in it.surahs } ?: find(ALAFASY)!!.second
    }
}
