package org.fourys.tilawah.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** The verses of one surah on one Mushaf page: how most people memorise and revise. */
@Serializable
data class Piece(val surah: Int, val page: Int) : Comparable<Piece> {
    override fun compareTo(other: Piece) = compareValuesBy(this, other, Piece::page, Piece::surah)
    val verses: IntRange get() = Quran.versesOn(page).filter { it.surah == surah }.let { it.first().ayah..it.last().ayah }

    companion object {
        fun ofSurah(surah: Int) = (Quran.pageOf(surah, 1)..Quran.pageOf(surah, Quran.surah(surah).verses)).map { Piece(surah, it) }
        fun ofJuz(juz: Int) = Quran.juzPages(juz).flatMap { p -> Quran.versesOn(p).filter { Quran.juzOf(it.surah, it.ayah) == juz }.map { Piece(it.surah, p) } }.distinct()
    }
}

enum class Recall { Solid, Shaky, Forgot }

/** How well a piece is known, and the day to go over it again. */
@Serializable
data class Card(val piece: Piece, val level: Int, val due: Long, val last: Long = 0)

@Serializable
data class Hifz(val cards: List<Card> = emptyList()) {
    fun due(day: Long) = cards.filter { it.due <= day }.sortedWith(compareBy({ it.due }, { it.piece }))
    fun knows(surah: Int) = Piece.ofSurah(surah).all { p -> cards.any { it.piece == p } }
}

object Review {
    /** Days until the next review. What is firm comes back rarely, what is weak comes back soon. */
    val GAPS = listOf(1, 3, 7, 14, 30, 60)

    /** Adds pieces already known. Their first reviews are shared over two weeks, never all at once. */
    fun add(h: Hifz, pieces: List<Piece>, day: Long): Hifz {
        val fresh = pieces.distinct().filter { p -> h.cards.none { it.piece == p } }
        val perDay = maxOf(1, (fresh.size + 13) / 14)
        return h.copy(cards = h.cards + fresh.mapIndexed { i, p -> Card(p, 2, day + i / perDay) })
    }

    fun remove(h: Hifz, pieces: List<Piece>) = h.copy(cards = h.cards.filterNot { it.piece in pieces })

    fun answer(h: Hifz, piece: Piece, recall: Recall, day: Long): Hifz {
        val before = h.cards.find { it.piece == piece } ?: Card(piece, 0, day)
        val level = when (recall) {
            Recall.Solid -> minOf(before.level + 1, GAPS.lastIndex)
            Recall.Shaky -> maxOf(0, before.level - 1)
            Recall.Forgot -> 0
        }
        val gap = if (recall == Recall.Solid) GAPS[level] else if (recall == Recall.Shaky) minOf(3, GAPS[level]) else 1
        return h.copy(cards = h.cards.filterNot { it.piece == piece } + Card(piece, level, day + gap, day))
    }
}

/** Other verses with the same wording, where people who memorise tend to slip. Found in the text itself. */
object Similar {
    private val all by lazy { kotlinx.serialization.json.Json.parseToJsonElement(Quran.asset("similar.json")).jsonObject }
    fun to(v: Verse): List<Verse> = all["${v.surah}:${v.ayah}"]?.jsonArray.orEmpty().map { Verse(it.jsonArray[0].jsonPrimitive.int, it.jsonArray[1].jsonPrimitive.int) }
}

// ── the teacher's notebook ─────────────────────────────────────────────────

@Serializable
enum class Slip { Word, Vowel }

/** A word a student missed: `word` counts from 0 within the verse. */
@Serializable
data class Mistake(val ayah: Int, val word: Int, val slip: Slip)

@Serializable
data class Passing(val surah: Int, val from: Int, val to: Int)

@Serializable
enum class Mark { Excellent, VeryGood, Good, Again }

@Serializable
data class Lesson(val day: Long, val passage: Passing, val mistakes: List<Mistake> = emptyList(), val mark: Mark, val note: String = "")

@Serializable
data class Student(val id: Long, val name: String, val lessons: List<Lesson> = emptyList(), val homework: Passing? = null) {
    /** The words missed most often, with how many times. */
    fun weak(): List<Pair<Triple<Int, Int, Int>, Int>> =
        lessons.flatMap { l -> l.mistakes.map { Triple(l.passage.surah, it.ayah, it.word) } }.groupingBy { it }.eachCount().toList().sortedByDescending { it.second }.take(8)
}

/** Only a suggestion; the teacher decides. */
fun suggestMark(mistakes: Int, verses: Int): Mark {
    val each = mistakes.toFloat() / maxOf(1, verses)
    return when {
        mistakes == 0 -> Mark.Excellent
        mistakes <= 2 || each <= 0.15f -> Mark.VeryGood
        mistakes <= 5 || each <= 0.35f -> Mark.Good
        else -> Mark.Again
    }
}

/** The words of a verse. Signs that stand alone, like ۞ and the pause marks, belong to the word beside them. */
fun wordsOf(text: String): List<String> = text.split(' ').fold(emptyList()) { words, w ->
    if (words.isNotEmpty() && (w.none(Char::isLetter) || words.last().none(Char::isLetter))) words.dropLast(1) + (words.last() + " " + w) else words + w
}
