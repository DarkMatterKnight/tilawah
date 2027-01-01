package org.fourys.tilawah.data

import java.text.Normalizer

sealed interface Found {
    data class OfSurah(val surah: Int) : Found
    data class OfReciter(val reciter: Reciter) : Found
    /** `name` is a passage's own name, in the language of the search. */
    data class OfVerse(val verse: Verse, val name: String? = null) : Found
    data class Recording(val surah: Int, val reciter: Reciter, val narration: Int) : Found
}

/** The same search rules as the website: spelling, hamza, "al-" and extra words don't matter. */
object Finder {
    private val marks = Regex("[\u064B-\u065F\u0670\u0640]")
    private val accents = Regex("[\u0300-\u036f'’‘`-]")
    private val spaces = Regex("\\s+")

    fun simplify(text: String): String {
        val s = text.lowercase().map { if (it in '٠'..'٩') '0' + (it - '٠') else it }.joinToString("")
            .replace(marks, "").replace(Regex("[أإآٱ]"), "ا").replace('ة', 'ه').replace('ى', 'ي').replace('ؤ', 'و').replace('ئ', 'ي').replace(Regex("عبد (?=ال)"), "عبد")
        return Normalizer.normalize(s, Normalizer.Form.NFD).replace(accents, "").replace(spaces, " ").trim()
    }

    private fun joined(text: String) = simplify(text).replace(" ", "")
    private fun bare(text: String) = simplify(text.replace('-', ' ')).replace(Regex("^(al|ar|as|ash|ad|adh|an|at|az|aal) (e )?(?=\\S{2})"), "").replace(" ", "")

    private val index by lazy { Quran.surahs.map { s -> s.number to (listOf(s.latin, s.meaning, s.arabic) + s.aliases).flatMap { listOf(joined(it), bare(it)) } } }
    private val noise = Regex(
        "(^|\\s)(كم عدد (ايات|آيات)|كم صفح[ةه]|في اي جزء|في أي جزء|مكتوب[ةه]?|كامل[ةه]?|كاملا|كاملاً|بالتشكيل|تحميل|استماع|قراء[ةه]|تلاو[ةه]|mp3|full|download|audio|recitation|listen( to)?)(?=\\s|$)",
        RegexOption.IGNORE_CASE,
    )
    private val surahWord = Regex("^(surah|surat|sura|سورة|سوره)\\s+", RegexOption.IGNORE_CASE)

    private fun clean(query: String) = query.replace(noise, " ").replace(noise, " ").replace(spaces, " ").trim().ifEmpty { query.trim() }

    fun surahs(query: String): List<Int> {
        val q = clean(query).replace(surahWord, "")
        val simple = simplify(q)
        if (simple.isEmpty()) return emptyList()
        if (simple.all { it in '0'..'9' }) return Quran.surahs.map { it.number }.filter { it.toString().startsWith(simple) }
        val wanted = listOf(joined(q), bare(q)).filter { it.isNotEmpty() }
        return index.mapNotNull { (n, names) ->
            when {
                names.any { it in wanted } -> n to 0
                names.any { name -> wanted.any { name.startsWith(it) } } -> n to 1
                names.any { it.contains(wanted[0]) } -> n to 2
                else -> null
            }
        }.sortedBy { it.second }.map { it.first }
    }

    private fun exact(name: String): Int? {
        val q = name.trim().replace(surahWord, "")
        val wanted = listOf(joined(q), bare(q)).filter { it.length > 1 }
        return index.firstOrNull { (_, names) -> names.any { it in wanted } }?.first
    }

    fun reciters(query: String): List<Reciter> {
        val words = simplify(query.trim().replace(Regex("^(الشيخ|القارئ|sheikh|shaikh)\\s+", RegexOption.IGNORE_CASE), "")).split(' ').filter { it.isNotEmpty() }
        if (words.isEmpty()) return emptyList()
        val known = Quran.wellKnown.mapNotNull { Reciters.find(it)?.first?.id }.withIndex().associate { it.value to it.index }
        return Reciters.all.filter { r -> simplify("${r.english} ${r.arabic}").let { text -> words.all { it in text } } }.sortedBy { known[it.id] ?: 99 }
    }

    /** "سورة الكهف بصوت المعيقلي", "kahf by sudais" or just "الكهف المعيقلي". */
    fun recordings(query: String): List<Found.Recording> {
        val q = clean(query)
        val said = Regex("^(.+?)\\s+(?:بصوت|by|للشيخ|للقارئ|القارئ|الشيخ)\\s+(.+)$", RegexOption.IGNORE_CASE).matchEntire(q)
        val words = q.split(' ')
        val pairs = if (said != null) listOf(said.groupValues[1] to said.groupValues[2])
        else (1 until words.size).flatMap { i -> (words.take(i).joinToString(" ") to words.drop(i).joinToString(" ")).let { listOf(it, it.second to it.first) } }
        for ((left, right) in pairs) {
            if (simplify(right).length < 3) continue
            val surah = exact(left) ?: continue
            val found = reciters(right).mapNotNull { r -> r.narrations.firstOrNull { surah in it.surahs }?.let { Found.Recording(surah, r, it.id) } }
            if (found.isNotEmpty()) return found.take(4)
        }
        return emptyList()
    }

    fun find(query: String): List<Found> {
        if (query.isBlank()) return emptyList()
        Regex("^(\\d{1,3})\\s*[:\\s]\\s*(\\d{1,3})$").matchEntire(simplify(query))?.let { m ->
            val (s, a) = m.destructured
            if (s.toInt() in 1..114 && a.toInt() in 1..Quran.surah(s.toInt()).verses) return listOf(Found.OfVerse(Verse(s.toInt(), a.toInt())))
        }
        val q = joined(clean(query))
        val ar = query.any { it in '\u0600'..'\u06FF' }
        val named = if (q.length < 3 || exact(clean(query)) != null) emptyList()
        else Quran.passages.filter { p -> (p.aliases + p.english + p.arabic).any { q in joined(it) } }.map { p -> Found.OfVerse(Verse(p.parts[0].first, p.parts[0].second), p.name(ar)) }
        return recordings(query) + named + surahs(query).map(Found::OfSurah) + reciters(query).take(40).map(Found::OfReciter)
    }
}
