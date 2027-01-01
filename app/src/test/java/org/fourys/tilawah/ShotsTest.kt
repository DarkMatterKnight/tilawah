package org.fourys.tilawah

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.click
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performTouchInput
import androidx.test.core.app.ApplicationProvider
import coil3.ImageLoader
import coil3.SingletonImageLoader
import com.github.takahirom.roborazzi.captureRoboImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.Lesson
import org.fourys.tilawah.data.Mark
import org.fourys.tilawah.data.Mistake
import org.fourys.tilawah.data.Passing
import org.fourys.tilawah.data.Piece
import org.fourys.tilawah.data.Recall
import org.fourys.tilawah.data.Review
import org.fourys.tilawah.data.Slip
import org.fourys.tilawah.data.Student
import org.fourys.tilawah.data.KhatamPlan
import org.fourys.tilawah.data.KhatamState
import org.fourys.tilawah.data.Listened
import org.fourys.tilawah.data.Look
import org.fourys.tilawah.data.Run
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.unpackWoff
import org.fourys.tilawah.player.Now
import org.fourys.tilawah.player.Plan
import org.fourys.tilawah.player.Step
import org.fourys.tilawah.ui.FullPlayer
import org.fourys.tilawah.ui.NightScreen
import org.fourys.tilawah.ui.Root
import org.fourys.tilawah.ui.TilawahTheme
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import java.io.File
import java.time.LocalDate

/** Photographs every screen, so a change in how one looks is never a surprise. */
@RunWith(ParameterizedRobolectricTestRunner::class)
class ShotsTest(private val name: String, private val route: String?, private val qualifiers: String, private val look: Look, private val busy: Boolean) {
    @get:Rule val rule = createComposeRule()
    private val context get() = ApplicationProvider.getApplicationContext<Context>()

    @Before fun prepare() {
        RuntimeEnvironment.setQualifiers(qualifiers)
        android.provider.Settings.Global.putFloat(context.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 0f)
        SingletonImageLoader.setUnsafe(ImageLoader.Builder(context).coroutineContext(Dispatchers.Unconfined).build())
        File(context.filesDir, "mushaf").mkdirs()
        for (p in listOf(1, 106, 604)) File(context.filesDir, "mushaf/p$p.ttf").writeBytes(unpackWoff(javaClass.getResource("/woff/p$p.woff")!!.readBytes()))
        if ("big-text" in name) RuntimeEnvironment.setFontScale(1.5f)
        Store.settings.update { it.copy(look = look) }
        if (busy) {
            val day = LocalDate.now().toEpochDay()
            Store.khatam.update { Khatam.onDay(KhatamState(pages = listOf(Run(1, 104), Run(440, 445), Run(582, 604)), finished = 1, plan = KhatamPlan(day - 6, 30)), day) }
            Store.remember(Listened(36, 118, 40, 9)); Store.remember(Listened(18, 102, 40, 9)); Store.remember(Listened(67, 123, 24, 3))
            Store.hifz.update { Review.answer(Review.add(it, Piece.ofJuz(30) + Piece.ofSurah(67), day), Piece(112, 604), Recall.Solid, day) }
            Store.students.update { listOf(Student(1, "مريم", listOf(Lesson(day - 7, Passing(67, 1, 5), listOf(Mistake(3, 4, Slip.Word)), Mark.VeryGood), Lesson(day - 2, Passing(67, 1, 12), listOf(Mistake(3, 4, Slip.Word), Mistake(5, 2, Slip.Vowel)), Mark.Good, "تحتاج إلى مراجعة المد")), Passing(67, 13, 20)), Student(2, "يوسف"), Student(3, "عائشة", listOf(Lesson(day - 1, Passing(112, 1, 4), mark = Mark.Excellent)))) }
            Store.favourites.update { it.copy(surahs = listOf(55), reciters = listOf(112)) }
        }
    }

    @Test fun shot() {
        val asked = MutableStateFlow(route)
        // The covers never stop moving, so the clock only moves when told to.
        rule.mainClock.autoAdvance = false
        val now = Now(67, 123, playing = true, ayah = 3)
        rule.setContent {
            TilawahTheme {
                when (route) {
                    "player" -> FullPlayer(now, {}, {}, {})
                    "player-long" -> FullPlayer(now.copy(surah = 2, ayah = 282), {}, {}, {})
                    "player-turn" -> FullPlayer(now.copy(surah = 112, ayah = 2, plan = Plan(112, 1, 4, turn = true), step = Step(2, 1, 1, true)), {}, {}, {})
                    "night" -> NightScreen(now) {}
                    else -> Root(asked)
                }
            }
        }
        rule.mainClock.advanceTimeBy(1500)
        fun press(x: Float, y: Float) {
            rule.onRoot().performTouchInput { click(Offset(width * x, height * y)) }
            rule.mainClock.advanceTimeBy(400)
        }
        // In use, not empty: two slips marked, and the first verse uncovered.
        if ("store" in name && "hear" in name) { press(0.72f, 0.235f); press(0.4f, 0.41f); press(0.4f, 0.41f) }
        if ("store" in name && "test" in name) press(if ("ar" in name) 0.3f else 0.7f, 0.945f)
        rule.onRoot().captureRoboImage("build/shots/$name.png")
    }

    companion object {
        private const val AR = "ar-rEG-w393dp-h852dp-xhdpi"
        private const val EN = "en-rGB-w393dp-h852dp-xhdpi"
        /** The pictures for the store page; store/pictures.cjs puts a line of text above each. */
        private val STORE = listOf("player" to "player", "khatam" to "khatam", "page" to "page/106", "test" to "test/67/1/5?page=562", "learn" to "learn", "hear" to "hear/1/67/1/5", "surah" to "surah/67")
        private val DARK = setOf("player", "khatam")
        private const val WIDE = "ar-rEG-w1000dp-h700dp-land-mdpi"

        @JvmStatic @ParameterizedRobolectricTestRunner.Parameters(name = "{0}")
        fun all(): List<Array<Any?>> = listOf(
            arrayOf("home-ar-dark", null, AR, Look.Dark, true), arrayOf("home-en-light", null, EN, Look.Light, false),
            arrayOf("khatam-ar-light", "khatam", AR, Look.Light, true), arrayOf("khatam-setup-ar-dark", "khatam", AR, Look.Dark, false),
            arrayOf("surah-ar-light", "surah/67", AR, Look.Light, false), arrayOf("surah-en-dark", "surah/67", EN, Look.Dark, false),
            arrayOf("page-ar-light", "page/106", AR, Look.Light, true), arrayOf("page-1-dark", "page/1", AR, Look.Dark, false), arrayOf("page-604-light", "page/604", EN, Look.Light, false),
            arrayOf("surahs-ar-light", "surahs", AR, Look.Light, false), arrayOf("reciters-ar-dark", "reciters", AR, Look.Dark, false),
            arrayOf("reciter-ar-light", "reciter/112", AR, Look.Light, false), arrayOf("library-ar-dark", "library", AR, Look.Dark, true),
            arrayOf("settings-ar-light", "settings", AR, Look.Light, false), arrayOf("prayer-ar-dark", "prayer", AR, Look.Dark, false),
            arrayOf("memorise-ar-light", "memorise?link=https%3A%2F%2Fquran.4ys.org%2Far%2Fmemorise%2F112%3Fv%3D1-4%26n%3D118%26x%3D3%26r%3D1%26t%3D1", AR, Look.Light, false),
            arrayOf("learn-ar-light", "learn", AR, Look.Light, true), arrayOf("learn-first-ar-dark", "learn", AR, Look.Dark, false),
            arrayOf("test-ar-light", "test/67/1/5?page=562", AR, Look.Light, true), arrayOf("hifz-ar-dark", "hifz", AR, Look.Dark, true),
            arrayOf("students-ar-light", "students", AR, Look.Light, true), arrayOf("student-ar-dark", "student/1", AR, Look.Dark, true),
            arrayOf("hear-ar-light", "hear/1/67/1/5", AR, Look.Light, true),
            arrayOf("player-ar-dark", "player", AR, Look.Dark, false), arrayOf("player-en-light", "player", EN, Look.Light, false), arrayOf("player-long-ar-dark", "player-long", AR, Look.Dark, false),
            arrayOf("player-turn-ar-light", "player-turn", AR, Look.Light, false), arrayOf("night-ar", "night", AR, Look.Dark, false),
            arrayOf("surah-wide-light", "surah/67", WIDE, Look.Light, false), arrayOf("home-small-big-text", null, "ar-rEG-w320dp-h640dp-xhdpi", Look.Light, true),
            arrayOf("test-small", "test/67/1/5?page=562", "en-rGB-w320dp-h640dp-xhdpi", Look.Dark, true),
            *STORE.flatMap { (name, route) -> listOf(arrayOf<Any?>("store-ar-$name", route, "ar-rEG-w360dp-h720dp-xxhdpi", if (name in DARK) Look.Dark else Look.Light, true), arrayOf<Any?>("store-en-$name", route, "en-rGB-w360dp-h720dp-xxhdpi", if (name in DARK) Look.Dark else Look.Light, true)) }.toTypedArray(),
            arrayOf("home-wide-dark", null, WIDE, Look.Dark, true),
        )
    }
}
