package org.fourys.tilawah.data

import android.icu.util.IslamicCalendar
import android.icu.util.TimeZone
import kotlinx.serialization.Serializable
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.temporal.ChronoUnit
import java.util.Date

@Serializable
data class Run(val from: Int, val to: Int)

/** Pages read, kept as runs in order. */
typealias Runs = List<Run>

operator fun Run.contains(page: Int) = page in from..to
fun Runs.has(page: Int) = any { page in it }
fun Runs.count() = sumOf { it.to - it.from + 1 }
fun Runs.firstUnread() = firstOrNull()?.takeIf { it.from == 1 }?.let { it.to + 1 } ?: 1

fun Runs.adding(from: Int, to: Int = from): Runs {
    val (apart, touching) = partition { it.to < from - 1 || it.from > to + 1 }
    return (apart + Run(minOf(from, touching.minOfOrNull { it.from } ?: from), maxOf(to, touching.maxOfOrNull { it.to } ?: to))).sortedBy { it.from }
}

fun Runs.removing(from: Int, to: Int): Runs = flatMap {
    if (it.to < from || it.from > to) listOf(it)
    else listOfNotNull(Run(it.from, from - 1).takeIf { r -> r.from <= r.to }, Run(to + 1, it.to).takeIf { r -> r.from <= r.to })
}

@Serializable
data class KhatamPlan(val start: Long, val days: Int)

@Serializable
data class Portion(val day: Long, val from: Int, val to: Int) {
    val pages get() = from..to
}

@Serializable
data class KhatamState(
    val pages: Runs = emptyList(),
    /** Surahs heard to the end, for the short ones that share a page. */
    val heard: Set<Int> = emptySet(),
    val finished: Int = 0,
    val plan: KhatamPlan? = null,
    /** Fixed for the day, so finishing it is finishing it. */
    val today: Portion? = null,
    /** Minutes after midnight, or null for no reminder. */
    val reminder: Int? = null,
)

/** Minutes to listen to one page: quick and slow reciters, measured over whole recordings. */
val MINUTES_A_PAGE = 2.1 to 4.3

object Khatam {
    /**
     * What is left, shared equally over the days that are left. A missed day is
     * spread over the rest instead of piling up. Once the time is over, the
     * usual daily amount carries on until the end.
     */
    fun portion(plan: KhatamPlan, pages: Runs, day: Long): Portion? {
        val passed = (day - plan.start).toInt()
        val from = pages.firstUnread()
        if (passed < 0 || from > PAGES) return null
        val left = PAGES - pages.count()
        val remaining = plan.days - passed
        val size = maxOf(1, if (remaining > 0) ceil(left, remaining) else ceil(PAGES, plan.days))
        // Pages already read further on are stepped over, not counted twice.
        var to = from
        var n = 1
        while (n < size && to < PAGES) if (!pages.has(++to)) n++
        while (to > from && pages.has(to)) to--
        return Portion(day, from, to)
    }

    private fun ceil(a: Int, b: Int) = (a + b - 1) / b

    /** Marks pages as read; the last one completes the Quran and begins again. */
    fun mark(s: KhatamState, from: Int, to: Int = from): KhatamState {
        val pages = s.pages.adding(from, to)
        return if (pages.count() < PAGES) s.copy(pages = pages) else KhatamState(finished = s.finished + 1, reminder = s.reminder)
    }

    /** A surah was heard to its end. Short surahs share a page; it counts once all of them were heard. */
    fun heard(s: KhatamState, surah: Int): KhatamState {
        var next = s.copy(heard = s.heard + surah)
        for (p in Quran.pageOf(surah, 1)..Quran.pageOf(surah, Quran.surah(surah).verses)) {
            if (Quran.versesOn(p).all { it.surah in next.heard }) {
                val marked = mark(next, p)
                if (marked.finished > s.finished) return marked
                next = marked
            }
        }
        return next
    }

    /** Today's portion, made once a day and then kept. */
    fun onDay(s: KhatamState, day: Long): KhatamState = when {
        s.plan == null -> if (s.today == null) s else s.copy(today = null)
        s.today?.day == day -> s
        else -> s.copy(today = portion(s.plan, s.pages, day))
    }

    /**
     * This or the coming Ramadan by the Umm al-Qura calendar. Where the moon is
     * sighted it can begin a day later.
     */
    fun ramadan(today: LocalDate): KhatamPlan {
        val utc = TimeZone.getTimeZone("UTC")
        val calendar = IslamicCalendar(utc).apply { calculationType = IslamicCalendar.CalculationType.ISLAMIC_UMALQURA }
        fun month(day: LocalDate): Int {
            calendar.time = Date.from(day.atTime(12, 0).toInstant(ZoneOffset.UTC))
            return calendar.get(IslamicCalendar.MONTH)
        }
        var start = today
        if (month(start) == IslamicCalendar.RAMADAN) while (month(start.minusDays(1)) == IslamicCalendar.RAMADAN) start = start.minusDays(1)
        else while (month(start) != IslamicCalendar.RAMADAN) start = start.plusDays(1)
        var end = start
        while (month(end) == IslamicCalendar.RAMADAN) end = end.plusDays(1)
        return KhatamPlan(start.toEpochDay(), ChronoUnit.DAYS.between(start, end).toInt())
    }
}

/**
 * Counts a Mushaf page as heard when its recitation ran from its first verse to
 * its last without a jump. Skipping ahead never counts.
 */
class PageFollower {
    /** The page being heard from its beginning, or 0. */
    private var whole = 0
    private var last = Verse(0, 0)

    fun reset() {
        whole = 0
        last = Verse(0, 0)
    }

    /** Returns the page that was just completed, if any. */
    fun at(now: Verse): Int? {
        if (now == last) return null
        val was = last
        last = now
        val next = if (now.surah == was.surah) now.ayah == was.ayah + 1
        else now.surah == was.surah + 1 && was.surah > 0 && was.ayah == Quran.surah(was.surah).verses && now.ayah <= 1
        // The basmala before verse 1 belongs to neither page.
        if (now.ayah == 0) {
            if (!next) whole = 0
            return null
        }
        val page = Quran.pageOf(now.surah, now.ayah)
        val done = whole.takeIf { next && it > 0 && page == it + 1 }
        if (Quran.firstOn(page) == now) whole = page else if (!next || (whole > 0 && page != whole)) whole = 0
        return done
    }
}
