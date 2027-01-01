package org.fourys.tilawah

import android.content.Context
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import org.fourys.tilawah.data.Finder
import org.fourys.tilawah.data.Found
import org.fourys.tilawah.data.Hifz
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.KhatamPlan
import org.fourys.tilawah.data.KhatamState
import org.fourys.tilawah.data.Method
import org.fourys.tilawah.data.PageFollower
import org.fourys.tilawah.data.Passing
import org.fourys.tilawah.data.Piece
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Recall
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Review
import org.fourys.tilawah.data.Row
import org.fourys.tilawah.data.Run
import org.fourys.tilawah.data.Similar
import org.fourys.tilawah.data.Timings
import org.fourys.tilawah.data.Verse
import org.fourys.tilawah.data.adding
import org.fourys.tilawah.data.count
import org.fourys.tilawah.data.prayerTimes
import org.fourys.tilawah.data.removing
import org.fourys.tilawah.data.unpackWoff
import org.fourys.tilawah.data.verseAt
import org.fourys.tilawah.data.wordsOf
import org.fourys.tilawah.data.Lesson
import org.fourys.tilawah.data.Mark
import org.fourys.tilawah.data.Mistake
import org.fourys.tilawah.data.Slip
import org.fourys.tilawah.data.Student
import org.fourys.tilawah.player.Plan
import org.fourys.tilawah.player.Step
import org.fourys.tilawah.player.after
import org.fourys.tilawah.player.first
import org.fourys.tilawah.system.Reminder
import org.fourys.tilawah.ui.report
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.security.MessageDigest
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime

@RunWith(RobolectricTestRunner::class)
class LogicTest {
    private val context get() = ApplicationProvider.getApplicationContext<Context>()

    // ── the text ───────────────────────────────────────────────────────────

    /** The text was checked against two published sources on the website. One changed mark fails here. */
    @Test fun `the Quran text is exactly the verified one`() {
        val sha = MessageDigest.getInstance("SHA-256")
        var verses = 0
        for (s in 1..114) for (v in Quran.text(s).arabic) { sha.update((v + "\n").toByteArray()); verses++ }
        assertEquals(6236, verses)
        assertEquals(javaClass.getResource("/text.sha256")!!.readText().trim(), sha.digest().joinToString("") { "%02x".format(it) })
    }

    @Test fun `every verse is on one page and every page has all its verses`() {
        val onPages = (1..604).flatMap(Quran::versesOn)
        assertEquals(6236, onPages.toSet().size)
        for (p in 1..604) {
            assertEquals(Quran.versesOn(p), Quran.rows(p).filterIsInstance<Row.Words>().flatMap { r -> r.parts.map { Verse(it.surah, it.ayah) } }.distinct())
            assertTrue(Quran.versesOn(p).all { Quran.pageOf(it.surah, it.ayah) == p })
        }
        assertEquals(1..21, Quran.juzPages(1)); assertEquals(582..604, Quran.juzPages(30))
    }

    // ── the khatam ─────────────────────────────────────────────────────────

    @Test fun `read every day, it ends exactly on time`() {
        for (days in listOf(3, 7, 10, 15, 29, 30, 60, 90, 365)) {
            var s = KhatamState(plan = KhatamPlan(100, days))
            for (day in 100L until 100 + days) {
                s = Khatam.onDay(s, day)
                s.today?.let { s = Khatam.mark(s, it.from, it.to) }
                if (s.finished == 1) break
            }
            assertEquals("$days days", 1, s.finished)
            assertEquals(0, s.pages.count())
        }
    }

    @Test fun `a missed day is shared over the rest, and a finished day stays finished`() {
        val plan = KhatamPlan(100, 30)
        assertEquals(1..21, Khatam.portion(plan, emptyList(), 100)!!.pages)
        assertEquals(1..31, Khatam.portion(plan, emptyList(), 110)!!.pages)
        assertEquals(101..121, Khatam.portion(plan, listOf(Run(1, 100)), 190)!!.pages)
        assertNull(Khatam.portion(plan, emptyList(), 99))
        var s = Khatam.onDay(KhatamState(plan = plan), 100)
        s = Khatam.mark(s, 1, 21)
        assertEquals(1..21, Khatam.onDay(s, 100).today!!.pages)
        assertEquals(22, Khatam.onDay(s, 101).today!!.from)
    }

    @Test fun `runs join and split`() {
        assertEquals(listOf(Run(1, 9)), listOf(Run(1, 3), Run(7, 9)).adding(4, 6))
        assertEquals(listOf(Run(1, 3), Run(7, 9)), listOf(Run(1, 9)).removing(4, 6))
    }

    @Test fun `Ramadan is found in this year and the next`() {
        assertEquals(KhatamPlan(LocalDate.of(2027, 2, 8).toEpochDay(), 29), Khatam.ramadan(LocalDate.of(2027, 1, 1)))
        assertEquals(KhatamPlan(LocalDate.of(2027, 2, 8).toEpochDay(), 29), Khatam.ramadan(LocalDate.of(2027, 2, 20)))
        assertEquals(LocalDate.of(2028, 1, 28).toEpochDay(), Khatam.ramadan(LocalDate.of(2027, 3, 9)).start)
    }

    @Test fun `a page counts when heard whole, never when skipped into`() {
        val f = PageFollower()
        val heard = (1..14).mapNotNull { f.at(Verse(67, it)) }
        assertEquals(listOf(562), heard)
        f.reset()
        assertTrue((listOf(1, 2, 3) + (9..14)).mapNotNull { f.at(Verse(67, it)) }.isEmpty())
        f.reset()
        // From one surah into the next, through its basmala.
        val run = (1..6).map { Verse(109, it) } + (0..3).map { Verse(110, it) } + (0..5).map { Verse(111, it) } + Verse(112, 0) + Verse(112, 1)
        assertEquals(listOf(603), run.mapNotNull(f::at))
    }

    @Test fun `short surahs that share a page count once all were heard`() {
        var s = Khatam.heard(KhatamState(), 112)
        assertEquals(0, s.pages.count())
        s = Khatam.heard(Khatam.heard(s, 113), 114)
        assertEquals(listOf(Run(604, 604)), s.pages)
    }

    // ── repeating ──────────────────────────────────────────────────────────

    private fun steps(p: Plan) = generateSequence(p.first()) { p.after(it) }.toList()

    @Test fun `verses repeat in order, and the listener gets a turn`() {
        assertEquals(listOf(2, 2, 3, 3), steps(Plan(112, 2, 3, 2)).map { it.ayah })
        assertEquals(listOf(1 to false, 1 to true, 1 to false, 1 to true), steps(Plan(112, 1, 1, 2, turn = true)).map { it.ayah to it.silent })
        assertEquals(8, steps(Plan(112, 1, 2, 2, 2)).size)
        assertEquals(Step(1, 1, 2), steps(Plan(112, 1, 2, 1, 2))[2])
    }

    @Test fun `joining goes back over everything learned so far`() {
        assertEquals(listOf(1, 2, 1, 2, 3, 1, 2, 3), steps(Plan(112, 1, 3, 1, join = true)).map { it.ayah })
        assertEquals(listOf(1, 1, 2, 2, 1, 2), steps(Plan(112, 1, 2, 2, join = true)).map { it.ayah })
    }

    @Test fun `a teacher's link is read exactly or not at all`() {
        fun read(s: String) = Plan.read(Uri.parse("https://quran.4ys.org$s"))
        assertEquals(Plan(18, 1, 10, 3, 2, true) to 118, read("/memorise/18?v=1-10&n=118&x=3&r=2&t=1&h=1"))
        assertEquals(Plan(112, 2, 2) to 0, read("/ar/memorise/112?v=2"))
        for (bad in listOf("/memorise/115?v=1", "/memorise/112?v=1-9", "/memorise/112?v=3-2", "/memorise/112?v=1&x=0", "/memorise/112?v=1&x=abc", "/memorise/112", "/surah/112?v=1")) assertNull(bad, read(bad))
        val plan = Plan(2, 255, 257, 5, 2, true)
        assertEquals(plan to 123, Plan.read(Uri.parse(plan.link(123, true))))
    }

    @Test fun `links to the website open the right screen`() {
        fun route(s: String) = routeFor(Uri.parse("https://quran.4ys.org$s"))
        assertEquals("surah/2?ayah=255", route("/ar/surah/2#v255")); assertEquals("surah/18?n=112", route("/surah/18?n=112"))
        assertEquals("page/582", route("/juz/30")); assertEquals("page/604", route("/page/604"))
        assertNull(route("/surah/999")); assertNull(route("/reciter/99999")); assertNull(route("/"))
    }

    // ── following the recitation ───────────────────────────────────────────

    @Test fun `verse times are used only when complete and in order`() {
        val real = javaClass.getResource("/timings/123-67.json")!!.readText()
        val times = Timings.parse(real, 30)!!
        assertEquals(30, times.size)
        assertEquals(0, times.verseAt(times[0] - 1)); assertEquals(1, times.verseAt(times[0])); assertEquals(30, times.verseAt(Long.MAX_VALUE))
        assertNull(Timings.parse(real, 29)); assertNull(Timings.parse("[]", 30)); assertNull(Timings.parse("<html>", 30))
    }

    // ── learning ───────────────────────────────────────────────────────────

    @Test fun `what is firm comes back rarely and what is weak comes back soon`() {
        val p = Piece(67, 562)
        var h = Review.add(Hifz(), listOf(p), 100)
        assertEquals(listOf(p), h.due(100).map { it.piece })
        h = Review.answer(h, p, Recall.Solid, 100); assertEquals(114, h.cards.single().due)
        h = Review.answer(h, p, Recall.Solid, 114); assertEquals(144, h.cards.single().due)
        h = Review.answer(h, p, Recall.Forgot, 144); assertEquals(145, h.cards.single().due)
        h = Review.answer(h, p, Recall.Shaky, 145); assertEquals(146, h.cards.single().due)
    }

    @Test fun `marking a lot at once never makes one impossible day`() {
        val all = (1..30).flatMap(Piece::ofJuz).distinct()
        val h = Review.add(Hifz(), all, 100)
        assertEquals(all.size, h.cards.size)
        assertTrue(h.cards.groupBy { it.due }.values.maxOf { it.size } <= all.size / 14 + 1)
        assertEquals(h, Review.add(h, all, 120))
        assertEquals(6236, all.sumOf { it.verses.count() })
    }

    @Test fun `similar verses are found in the text`() {
        assertTrue(Verse(7, 19) in Similar.to(Verse(2, 35)))
        assertTrue(Verse(5, 69) in Similar.to(Verse(2, 62)))
        assertTrue(Similar.to(Verse(112, 1)).isEmpty())
    }

    @Test fun `words keep every mark and pause signs stay with their word`() {
        for (s in 1..114) for (v in Quran.text(s).arabic) {
            val words = wordsOf(v)
            assertEquals(v, words.joinToString(" "))
            assertTrue(words.all { w -> w.any(Char::isLetter) })
        }
    }

    @Test fun `a lesson's report names the words and carries the homework`() {
        val lesson = Lesson(1, Passing(112, 1, 4), listOf(Mistake(3, 1, Slip.Word), Mistake(4, 0, Slip.Vowel)), Mark.Good, "بارك الله فيه")
        val text = report(context, Student(1, "مريم", listOf(lesson), Passing(113, 1, 5)), lesson, true)
        assertTrue(text, "مريم" in text && "يَلِدْ (٣)" in text && "خطآن" in text && "/ar/memorise/113?v=1-5" in text)
    }

    // ── the rest ───────────────────────────────────────────────────────────

    @Test fun `search understands how people write`() {
        fun surah(q: String) = (Finder.find(q).first { it is Found.OfSurah } as Found.OfSurah).surah
        assertEquals(36, surah("yaseen")); assertEquals(112, surah("الاخلاص")); assertEquals(18, surah("سورة الكهف مكتوبة كاملة")); assertEquals(55, surah("rahman"))
        val said = Finder.find("سورة الكهف بصوت ماهر المعيقلي").first() as Found.Recording
        assertEquals(18, said.surah); assertEquals("ماهر المعيقلي", said.reciter.arabic)
        assertEquals(Found.OfVerse(Verse(2, 255)), Finder.find("٢:٢٥٥").single())
        assertEquals(Verse(2, 255), (Finder.find("آية الكرسي").first() as Found.OfVerse).verse)
        assertTrue(Finder.find("zzzz").isEmpty())
    }

    @Test fun `every recording uses a safe address`() {
        assertTrue(Reciters.all.size > 200)
        assertTrue(Reciters.all.flatMap { it.narrations }.all { it.url(1).startsWith("https://") && it.url(1).endsWith("/001.mp3") })
        assertEquals(18 in Reciters.withSurah(123, 18).surahs, true)
    }

    @Test fun `web fonts are unpacked into fonts Android can open`() {
        val font = unpackWoff(javaClass.getResource("/woff/p604.woff")!!.readBytes())
        val file = java.io.File(context.cacheDir, "f.ttf").apply { writeBytes(font) }
        val paint = android.graphics.Paint().apply { typeface = android.graphics.Typeface.createFromFile(file); textSize = 100f }
        assertTrue(paint.hasGlyph("ﱁ")); assertFalse(paint.typeface == android.graphics.Typeface.DEFAULT)
    }

    /** Makkah on 1 January 2027 against the published Umm al-Qura times, give or take two minutes. */
    @Test fun `prayer times are right for Makkah`() {
        val times = prayerTimes(21.42, 39.83, LocalDate.of(2027, 1, 1), Method.UmmAlQura, ZoneId.of("Asia/Riyadh")).map { it.toSecondOfDay() / 60 }
        val published = listOf(5 * 60 + 37, 12 * 60 + 24, 15 * 60 + 28, 17 * 60 + 50, 19 * 60 + 20)
        times.zip(published).forEach { (ours, theirs) -> assertTrue("$times", kotlin.math.abs(ours - theirs) <= 2) }
    }

    @Test fun `the reminder is today if there is still time, else tomorrow`() {
        val noon = ZonedDateTime.of(2027, 2, 8, 12, 0, 0, 0, ZoneId.of("Asia/Muscat"))
        assertEquals(8, Reminder.next(noon, 20 * 60 + 30).dayOfMonth); assertEquals(9, Reminder.next(noon, 5 * 60).dayOfMonth); assertEquals(9, Reminder.next(noon, 12 * 60).dayOfMonth)
    }
}
