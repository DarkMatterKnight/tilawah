package org.fourys.tilawah.player

import android.net.Uri
import org.fourys.tilawah.data.Quran

/** Verses to repeat: each one some number of times, then the whole part again. */
data class Plan(val surah: Int, val from: Int, val to: Int, val each: Int = 3, val rounds: Int = 1, val turn: Boolean = false, val join: Boolean = false) {
    val fits get() = surah in 1..114 && from in 1..to && to <= Quran.surah(surah).verses && each in 1..50 && rounds in 1..50

    fun link(narration: Int, ar: Boolean) =
        "https://quran.4ys.org${if (ar) "/ar" else ""}/memorise/$surah?v=$from-$to&n=$narration&x=$each&r=$rounds${if (turn) "&t=1" else ""}"

    companion object {
        /** Reads a teacher's link. Anything out of range makes it no plan at all, never a wrong one. */
        fun read(uri: Uri): Pair<Plan, Int>? {
            val path = uri.pathSegments.dropWhile { it == "ar" }
            if (path.size != 2 || path[0] != "memorise") return null
            val surah = path[1].toIntOrNull()?.takeIf { it in 1..114 } ?: return null
            val verses = Regex("""(\d{1,3})(?:-(\d{1,3}))?""").matchEntire(uri.getQueryParameter("v") ?: return null) ?: return null
            val from = verses.groupValues[1].toInt()
            fun number(key: String, otherwise: Int) = uri.getQueryParameter(key).let { if (it == null) otherwise else it.toIntOrNull() ?: -1 }
            val plan = Plan(surah, from, verses.groupValues[2].toIntOrNull() ?: from, number("x", 3), number("r", 1), uri.getQueryParameter("t") == "1")
            return if (plan.fits) plan to maxOf(0, number("n", 0)) else null
        }
    }
}

/** Where a plan is now. In a silent step the verse plays muted, leaving its time to the listener. */
data class Step(
    val ayah: Int,
    val time: Int = 1,
    val round: Int = 1,
    val silent: Boolean = false,
    /** When joining, the verse learned last: everything up to it is heard once in one go. */
    val joining: Int = 0,
)

fun Plan.first() = Step(from)
fun Plan.after(s: Step): Step? = when {
    turn && !s.silent -> s.copy(silent = true)
    s.joining > 0 && s.ayah < s.joining -> s.copy(ayah = s.ayah + 1, silent = false)
    s.joining > 0 -> beyond(s.joining, s.round)
    s.time < each -> s.copy(time = s.time + 1, silent = false)
    join && s.ayah > from -> Step(from, 1, s.round, joining = s.ayah)
    else -> beyond(s.ayah, s.round)
}

private fun Plan.beyond(ayah: Int, round: Int): Step? = when {
    ayah < to -> Step(ayah + 1, 1, round)
    round < rounds -> Step(from, 1, round + 1)
    else -> null
}
