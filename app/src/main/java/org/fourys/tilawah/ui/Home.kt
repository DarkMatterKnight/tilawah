package org.fourys.tilawah.ui

import android.content.Context
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.delay
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.MINUTES_A_PAGE
import org.fourys.tilawah.data.Portion
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciter
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.count
import org.fourys.tilawah.data.has
import org.fourys.tilawah.data.removing
import org.fourys.tilawah.player.Engine
import java.time.DayOfWeek
import java.time.LocalDate
import kotlin.math.roundToInt

/** The listener's calendar day. It moves on at midnight and when they come back. */
@Composable
fun today(): LocalDate {
    var day by remember { mutableLongStateOf(LocalDate.now().toEpochDay()) }
    LifecycleResumeEffect(Unit) {
        day = LocalDate.now().toEpochDay()
        onPauseOrDispose { }
    }
    LaunchedEffect(Unit) { while (true) { delay(60_000); day = LocalDate.now().toEpochDay() } }
    LaunchedEffect(day) { Store.khatam.update { Khatam.onDay(it, day) } }
    return LocalDate.ofEpochDay(day)
}

@Composable
fun Home(go: (String) -> Unit, pad: PaddingValues) {
    val day = today()
    val khatam by Store.khatam.flow.collectAsStateWithLifecycle()
    LazyColumn(contentPadding = pad) {
        item {
            Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Txt(t(R.string.greeting), Modifier.weight(1f), color = tones.soft)
                IconAction(R.drawable.ic_search, t(R.string.search)) { go("search") }
                IconAction(R.drawable.ic_settings, t(R.string.settings)) { go("settings") }
            }
            Txt(t(R.string.home_title), Modifier.padding(horizontal = 20.dp).semantics { heading() }, Title)
            Spacer(Modifier.height(18.dp))
        }
        item {
            val part = khatam.today
            Box(Modifier.padding(horizontal = 16.dp)) { if (part != null) TodayPanel(part, day, go) else PlayPanel(day, go) }
        }
        item { Shelf(day) { go("khatam") } }
        item { ReviewLine(day, go) }
        item { Section(t(R.string.popular), Modifier.padding(top = 20.dp)) { LinkText(t(R.string.see_all)) { go("surahs") } } }
        item {
            LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                items(Quran.popular) { s -> SurahTile(Quran.surah(s), 148.dp) { go("surah/$s") } }
            }
        }
        item { Section(t(R.string.reciters), Modifier.padding(top = 20.dp)) { LinkText(t(R.string.see_all)) { go("reciters") } } }
        item { WellKnown(go) }
        item { Section(t(R.string.passages), Modifier.padding(top = 20.dp)) }
        items(Quran.passages.chunked(2)) { pair ->
            Row(Modifier.padding(horizontal = 20.dp), Arrangement.spacedBy(20.dp)) {
                for (p in pair) Column(Modifier.weight(1f).clickable { p.parts.first().let { (s, from) -> go("surah/$s?ayah=$from") } }) {
                    Box(Modifier.heightIn(min = 56.dp).padding(vertical = 8.dp), Alignment.CenterStart) { Txt(p.name(arabic), style = Body.copy(fontSize = 15.sp)) }
                    Line()
                }
                if (pair.size == 1) Spacer(Modifier.weight(1f))
            }
        }
        item { Spacer(Modifier.height(24.dp)) }
    }
}

@Composable
private fun WellKnown(go: (String) -> Unit) = LazyRow(contentPadding = PaddingValues(horizontal = 12.dp)) {
    items(Quran.wellKnown.mapNotNull { Reciters.find(it)?.first }.distinct()) { r -> ReciterTile(r) { go("reciter/${r.id}") } }
}

@Composable
fun ReciterTile(r: Reciter, onClick: () -> Unit) = Column(
    Modifier.width(104.dp).clip(RoundedCornerShape(16.dp)).clickable(onClick = onClick).padding(vertical = 8.dp, horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally,
) {
    Portrait(r, 76.dp)
    Txt(r.name(arabic), Modifier.padding(top = 8.dp), Small, align = TextAlign.Center, lines = 2)
}

/** One clear thing to play: where you left off, or today's recitation. */
@Composable
private fun PlayPanel(day: LocalDate, go: (String) -> Unit) {
    val recent by Store.recent.flow.collectAsStateWithLifecycle()
    val preferred = Store.settings.value.narration
    val last = recent.firstOrNull()
    val friday = day.dayOfWeek == DayOfWeek.FRIDAY
    val (surah, narration) = when {
        friday && last?.surah != 18 -> 18 to preferred
        last != null -> last.surah to last.narration
        else -> Quran.daily[(day.toEpochDay() % Quran.daily.size).toInt()]
    }
    val resuming = last != null && last.surah == surah && last.narration == narration
    val front = Palettes.of(surah).onCover(tones.dark)
    Cover(surah, Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)), moving = true) {
        Column(Modifier.padding(22.dp)) {
            CoverName(surah, Modifier.fillMaxWidth())
            Txt(t(R.string.surah_name, Quran.surah(surah).name(arabic)), style = Title.copy(fontSize = 24.sp), color = front)
            val who = t(R.string.by_reciter, Reciters.withSurah(narration, surah).let { Reciters.find(it.id)!!.first.name(arabic) })
            Txt(listOfNotNull(if (resuming) null else t(if (friday) R.string.for_friday else R.string.for_today), who).joinToString("\n"), color = front)
            Row(Modifier.padding(top = 18.dp), Arrangement.spacedBy(10.dp)) {
                CoverAction(t(if (resuming) R.string.continue_ else R.string.listen), R.drawable.ic_play, true, surah) {
                    Engine.play(narration, surah, if (resuming) last!!.ayah else 0)
                }
                CoverAction(t(R.string.read_along), null, false, surah) { go("surah/$surah") }
            }
        }
    }
}

@Composable
fun CoverAction(text: String, icon: Int?, main: Boolean, surah: Int, onClick: () -> Unit) {
    val dark = tones.dark
    val ink = Palettes.of(surah).ink
    val back = if (main) (if (dark) Color.White else ink) else if (dark) Color(0x59000000) else Color(0x99FFFFFF)
    val front = if (main) (if (dark) Color(0xFF101014) else Color.White) else if (dark) Color.White else ink
    Action(text, icon = icon, back = back, front = front, onClick = onClick)
}

@Composable
fun surahsOf(part: Portion): String {
    val first = Quran.firstOn(part.from).surah
    val last = Quran.versesOn(part.to).last().surah
    return if (first == last) Quran.surah(first).name(arabic) else t(R.string.surahs_from_to, Quran.surah(first).name(arabic), Quran.surah(last).name(arabic))
}

@Composable
fun pagesOf(part: Portion) = if (part.from == part.to) t(R.string.page_n, part.from) else t(R.string.pages_from_to, part.from, part.to)

/** What there is to do today, and the three ways to do it. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TodayPanel(part: Portion, day: LocalDate, go: (String) -> Unit) {
    val khatam by Store.khatam.flow.collectAsStateWithLifecycle()
    val open = part.pages.filterNot { khatam.pages.has(it) }
    val total = part.to - part.from + 1
    val next = open.firstOrNull()
    if (next == null) {
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).then(Modifier.raised()).padding(22.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Glyph(R.drawable.ic_check, color = tones.accent, size = 28.dp)
                Txt(t(R.string.part_finished), style = Heading)
            }
            FlowRow(Modifier.padding(top = 14.dp), Arrangement.spacedBy(8.dp)) {
                val onward = part.to + 1
                if (onward <= org.fourys.tilawah.data.PAGES) Action(t(R.string.next_part, onward), kind = Kind.Quiet, back = tones.page) { go("page/$onward") }
                LinkText(t(R.string.undo)) { Store.khatam.update { it.copy(pages = it.pages.removing(part.from, part.to)) } }
            }
        }
        return
    }
    val at = Quran.firstOn(next)
    val front = Palettes.of(at.surah).onCover(tones.dark)
    val left = khatam.plan?.let { (it.start + it.days - day.toEpochDay()).toInt() } ?: 0
    Cover(at.surah, Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)), moving = true) {
        Column(Modifier.padding(22.dp)) {
            CoverName(at.surah, Modifier.fillMaxWidth())
            Txt(t(R.string.todays_part), Modifier.semantics { heading() }, Title, front)
            Txt(listOf(pagesOf(part), surahsOf(part)).joinToString(if (arabic) "، " else ", "), Modifier.padding(top = 4.dp), Strong, front)
            val doing = if (open.size < total) t(R.string.part_done, total - open.size, total)
            else t(R.string.listen_time, (total * MINUTES_A_PAGE.first).roundToInt(), (total * MINUTES_A_PAGE.second).roundToInt())
            Txt(doing, style = Small, color = front)
            Txt(if (left > 1) t(R.string.days_left, count(R.plurals.n_days, left)) else t(if (left == 1) R.string.last_day else R.string.time_over), style = Small, color = front)
            FlowRow(Modifier.padding(top = 18.dp), Arrangement.spacedBy(10.dp), Arrangement.spacedBy(10.dp)) {
                CoverAction(t(R.string.read), R.drawable.ic_book, true, at.surah) { go("page/$next") }
                CoverAction(t(R.string.listen), R.drawable.ic_listen, false, at.surah) { Engine.play(Store.settings.value.narration, at.surah, at.ayah) }
                CoverAction(t(R.string.finish_part), R.drawable.ic_check, false, at.surah) { Store.khatam.update { Khatam.mark(it, part.from, part.to) } }
            }
        }
    }
}

@Composable
private fun Shelf(day: LocalDate, onClick: () -> Unit) {
    val state by Store.khatam.flow.collectAsStateWithLifecycle()
    val read = state.pages.count()
    val now = day.toEpochDay()
    val ramadan = remember(now) { Khatam.ramadan(day) }
    val until = (ramadan.start - now).toInt()
    fun size(days: Int) = Khatam.portion(org.fourys.tilawah.data.KhatamPlan(now, maxOf(1, days)), state.pages, now)?.let { it.to - it.from + 1 } ?: 0
    val plan = state.plan
    val line = when {
        plan != null && plan.start > now -> t(R.string.starts_in, count(R.plurals.n_days, (plan.start - now).toInt()))
        plan != null -> t(R.string.pages_read, read)
        until in 1..60 -> t(R.string.ramadan_soon, count(R.plurals.n_days, until), count(R.plurals.n_pages, size(ramadan.days)))
        until <= 0 -> t(R.string.ramadan_now, count(R.plurals.n_pages, size(ramadan.days + until)))
        else -> t(R.string.khatam_invite)
    }
    Column(Modifier.padding(top = 20.dp).clickable(onClick = onClick).padding(horizontal = 20.dp, vertical = 8.dp)) {
        MushafEdge(state.pages, Modifier.height(112.dp))
        Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(16.dp), Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Txt(line, style = Strong)
                if (plan == null && read > 0) Txt(t(R.string.pages_read, read), style = Small, color = tones.soft)
            }
            Txt(t(if (plan != null) R.string.khatam else R.string.start_khatam), style = Small, color = tones.accent)
        }
    }
}
