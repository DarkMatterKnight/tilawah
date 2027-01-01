package org.fourys.tilawah.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.delay
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Card
import org.fourys.tilawah.data.Piece
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Recall
import org.fourys.tilawah.data.Review
import org.fourys.tilawah.data.Runs
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.adding
import org.fourys.tilawah.data.wordsOf
import org.fourys.tilawah.player.Engine
import org.fourys.tilawah.player.Plan
import org.fourys.tilawah.system.Recorder
import org.fourys.tilawah.system.Recording
import java.io.File
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun nameOf(surah: Int, from: Int, to: Int): String {
    val s = Quran.surah(surah)
    val comma = if (arabic) "، " else ", "
    val which = when {
        from == 1 && to == s.verses -> t(R.string.whole_surah)
        from == to -> t(R.string.verse_n, from)
        else -> t(R.string.verses_from_to, from, to)
    }
    return t(R.string.surah_name, s.name(arabic)) + comma + which
}

fun testRoute(p: Piece) = p.verses.let { "test/${p.surah}/${it.first}/${it.last}?page=${p.page}" }

/** One line on the front page, and only on days that have something to go over. */
@Composable
fun ReviewLine(day: LocalDate, go: (String) -> Unit) {
    val hifz by Store.hifz.flow.collectAsStateWithLifecycle()
    val due = hifz.due(day.toEpochDay())
    if (due.isEmpty()) return
    Row(
        Modifier.padding(horizontal = 16.dp, vertical = 10.dp).fillMaxWidth().raised().clickable { go(testRoute(due.first().piece)) }.padding(horizontal = 18.dp).heightIn(min = 60.dp),
        Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
    ) {
        Glyph(R.drawable.ic_review, color = tones.accent)
        Txt(t(R.string.review_today), Modifier.weight(1f), Strong)
        Txt(count(R.plurals.n_parts, due.size), style = Small, color = tones.soft)
        Glyph(R.drawable.ic_forward, color = tones.soft, size = 18.dp)
    }
}

@Composable
fun Learn(go: (String) -> Unit, pad: PaddingValues) {
    val day = today().toEpochDay()
    val hifz by Store.hifz.flow.collectAsStateWithLifecycle()
    val due = hifz.due(day)
    var choosing by remember { mutableStateOf<String?>(null) }
    LazyColumn(contentPadding = pad) {
        item {
            Box(Modifier.padding(horizontal = 16.dp, vertical = 4.dp)) {
                when {
                    hifz.cards.isEmpty() -> Column(Modifier.fillMaxWidth().raised().padding(22.dp)) {
                        Txt(t(R.string.review_invite), style = Title.copy(fontSize = 24.sp))
                        Txt(t(R.string.review_invite_text), Modifier.padding(top = 6.dp, bottom = 18.dp), color = tones.soft)
                        Action(t(R.string.mark_hifz), icon = R.drawable.ic_check) { go("hifz") }
                    }
                    due.isNotEmpty() -> ReviewPanel(due, go)
                    else -> Column(Modifier.fillMaxWidth().raised().padding(22.dp)) {
                        Txt(t(R.string.review_none), style = Heading)
                        Txt(t(R.string.review_next, count(R.plurals.n_days, (hifz.cards.minOf { it.due } - day).toInt())), Modifier.padding(top = 4.dp), color = tones.soft)
                    }
                }
            }
        }
        if (hifz.cards.isNotEmpty()) item {
            val pages: Runs = remember(hifz) { hifz.cards.map { it.piece.page }.distinct().fold(emptyList()) { runs, p -> runs.adding(p) } }
            Column(Modifier.padding(top = 20.dp).clickable { go("hifz") }.padding(horizontal = 20.dp)) {
                MushafEdge(pages, Modifier.height(104.dp), ribbon = false, label = t(R.string.my_hifz))
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Txt(t(R.string.hifz_pages, count(R.plurals.n_pages, pages.sumOf { it.to - it.from + 1 })), Modifier.weight(1f), Strong)
                    Txt(t(R.string.mark_hifz), style = Small, color = tones.accent)
                }
            }
        }
        item { Spacer(Modifier.height(18.dp)) }
        item { Lead(R.drawable.ic_repeat, t(R.string.learn_new), t(R.string.learn_new_text)) { choosing = "repeat" } }
        item { Lead(R.drawable.ic_hide, t(R.string.test_self), t(R.string.test_text)) { choosing = "test" } }
        item { Lead(R.drawable.ic_mic, t(R.string.my_recordings), t(R.string.recordings_text)) { go("recordings") } }
        if (hifz.cards.isNotEmpty()) item { ReminderSetting(Modifier.padding(horizontal = 20.dp, vertical = 8.dp)) }
        item { Section(t(R.string.for_teachers), Modifier.padding(top = 18.dp)) }
        item { Lead(R.drawable.ic_notebook, t(R.string.notebook), t(R.string.notebook_text)) { go("students") } }
    }
    when (val what = choosing) {
        null -> Unit
        "repeat" -> PartSheet({ choosing = null }, whole = false) { s, a, b -> Engine.memorise(Plan(s, a, b), Store.settings.value.narration); go("surah/$s?ayah=$a") }
        else -> PartSheet({ choosing = null }, whole = true) { s, a, b -> go("$what/$s/$a/$b") }
    }
}

@Composable
private fun ReviewPanel(due: List<Card>, go: (String) -> Unit) {
    val first = due.first().piece
    val front = Palettes.of(first.surah).onCover(tones.dark)
    Cover(first.surah, Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)), moving = true) {
        Column(Modifier.padding(22.dp)) {
            CoverName(first.surah, Modifier.fillMaxWidth())
            Txt(t(R.string.review_today), Modifier.semantics { heading() }, Title, front)
            Txt(nameOf(first.surah, first.verses.first, first.verses.last), Modifier.padding(top = 4.dp), Strong, front)
            Txt(count(R.plurals.n_parts, due.size), style = Small, color = front)
            Row(Modifier.padding(top = 18.dp)) { CoverAction(t(R.string.review_start), R.drawable.ic_hide, true, first.surah) { go(testRoute(first)) } }
        }
    }
}

@Composable
fun Lead(icon: Int, title: String, text: String, onClick: () -> Unit) = Entry(onClick = onClick) {
    Box(Modifier.size(48.dp).clip(RoundedCornerShape(12.dp)).background(tones.raised), Alignment.Center) { Glyph(icon) }
    Column(Modifier.weight(1f)) {
        Txt(title, style = Strong)
        Txt(text, style = Small, color = tones.soft)
    }
    Glyph(R.drawable.ic_forward, color = tones.soft, size = 18.dp)
}

/** A surah, then the verses in it. */
@Composable
fun PartSheet(close: () -> Unit, whole: Boolean, done: (surah: Int, from: Int, to: Int) -> Unit) {
    var surah by remember { mutableIntStateOf(0) }
    if (surah == 0) androidx.compose.material3.ModalBottomSheet(close, containerColor = tones.page, contentColor = tones.ink) {
        Txt(t(R.string.choose_surah), Modifier.padding(horizontal = 20.dp, vertical = 8.dp), Heading)
        // Most people begin with the short ones, so the list opens at the end.
        LazyColumn(state = rememberLazyListState(if (whole) 0 else 77)) { items(Quran.surahs, { it.number }) { s -> SurahRow(s) { surah = s.number } } }
    } else Sheet(close) {
        val last = Quran.surah(surah).verses
        var from by remember { mutableIntStateOf(1) }
        var to by remember { mutableIntStateOf(if (whole) last else minOf(3, last)) }
        Column(Modifier.padding(horizontal = 20.dp)) {
            Txt(t(R.string.choose_part), Modifier.padding(vertical = 8.dp), Heading)
            Txt(t(R.string.surah_name, Quran.surah(surah).name(arabic)), color = tones.soft)
            Stepper(t(R.string.from_verse), from, 1..last) { from = it; to = maxOf(to, it) }
            Stepper(t(R.string.to_verse), to, 1..last) { to = it; from = minOf(from, it) }
            Action(t(R.string.start), Modifier.padding(top = 12.dp).fillMaxWidth()) { close(); done(surah, from, to) }
        }
    }
}

/** Which surahs and juz are known by heart. */
@Composable
fun HifzPicker(pad: PaddingValues) {
    val day = today().toEpochDay()
    val hifz by Store.hifz.flow.collectAsStateWithLifecycle()
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val known = remember(hifz) { hifz.cards.map { it.piece }.toSet() }
    val touch = LocalHapticFeedback.current
    fun set(pieces: List<Piece>, on: Boolean) {
        touch.performHapticFeedback(if (on) HapticFeedbackType.ToggleOn else HapticFeedbackType.ToggleOff)
        Store.hifz.update { if (on) Review.add(it, pieces, day) else Review.remove(it, pieces) }
    }
    LazyColumn(contentPadding = pad) {
        item { Tabs(listOf(t(R.string.by_surah), t(R.string.by_juz)), tab, Modifier.padding(horizontal = 20.dp, vertical = 8.dp)) { tab = it } }
        if (tab == 0) items(Quran.surahs.reversed(), { it.number }) { s ->
            val pieces = remember { Piece.ofSurah(s.number) }
            Known(t(R.string.surah_name, s.name(arabic)), count(R.plurals.n_verses, s.verses), s.number, known.containsAll(pieces)) { set(pieces, it) }
        } else items((1..30).reversed().toList(), { "juz$it" }) { j ->
            val pieces = remember { Piece.ofJuz(j) }
            val pages = Quran.juzPages(j)
            Known(t(R.string.juz_n, j), count(R.plurals.n_pages, pages.count()), Quran.juzStart(j).surah, known.containsAll(pieces)) { set(pieces, it) }
        }
    }
}

@Composable
private fun Known(title: String, detail: String, surah: Int, on: Boolean, change: (Boolean) -> Unit) = Row(
    Modifier.fillMaxWidth().heightIn(min = 64.dp).toggleable(on, role = Role.Checkbox, onValueChange = change).padding(horizontal = 20.dp, vertical = 8.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
) {
    val palette = Palettes.of(surah)
    Box(Modifier.size(32.dp).clip(RoundedCornerShape(9.dp)).background(if (on) palette.strong(tones.dark) else tones.raised), Alignment.Center) {
        if (on) Glyph(R.drawable.ic_check, color = if (tones.dark) palette.ink else Color.White, size = 20.dp)
    }
    Txt(title, Modifier.weight(1f), Strong)
    Txt(detail, style = Small, color = tones.soft)
}

// ── testing oneself ────────────────────────────────────────────────────────

/** The verses, hidden. One recites from memory and uncovers a word or a verse to check. */
@Composable
fun TestScreen(surah: Int, from: Int, to: Int, page: Int, back: () -> Unit, go: (String) -> Unit, pad: PaddingValues) {
    val context = LocalContext.current
    val day = today().toEpochDay()
    val words = remember(surah, from, to) { (from..to).map { wordsOf(Quran.text(surah).arabic[it - 1]) } }
    val total = words.sumOf { it.size }
    var shown by rememberSaveable { mutableIntStateOf(0) }
    var hints by rememberSaveable { mutableIntStateOf(0) }
    val recorder = remember { Recorder(context) }
    var recording by remember { mutableStateOf(false) }
    var mine by remember { mutableStateOf<File?>(null) }
    var blocked by remember { mutableStateOf(false) }
    val touch = LocalHapticFeedback.current
    val list = rememberLazyListState()
    DisposableEffect(Unit) { onDispose { recorder.release() } }
    fun record() {
        if (Engine.now.value.playing) Engine.toggle()
        recording = recorder.start(surah, from, to)
        mine = null
    }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> if (ok) record() else blocked = true }

    val ends = remember(words) { words.runningFold(0) { n, w -> n + w.size }.drop(1) }
    val current = ends.indexOfFirst { shown < it }
    LaunchedEffect(current) { if (current > 0) list.animateScrollToItem(maxOf(0, current - 1)) }

    Column(Modifier.fillMaxSize().padding(pad)) {
        LazyColumn(Modifier.weight(1f), list) {
            item {
                Column(Modifier.padding(horizontal = 20.dp, vertical = 4.dp)) {
                    Txt(nameOf(surah, from, to), style = Strong)
                    Txt(t(R.string.test_hint), style = Small, color = tones.soft)
                }
            }
            items(words.size) { i ->
                val before = if (i == 0) 0 else ends[i - 1]
                val visible = (shown - before).coerceIn(0, words[i].size)
                Veiled(words[i], visible, from + i)
            }
            if (shown >= total) item { Spacer(Modifier.height(8.dp)) }
        }
        Column(Modifier.fillMaxWidth().background(tones.page)) {
            Line()
            if (blocked) Row(Modifier.padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) {
                Txt(t(R.string.mic_blocked), Modifier.weight(1f), Small)
                LinkText(t(R.string.open_settings)) { context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))) }
            }
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
                if (recording) {
                    Loudness(recorder, Modifier.weight(1f))
                    Action(t(R.string.stop), icon = R.drawable.ic_stop) { mine = recorder.finish(); recording = false }
                } else {
                    IconAction(R.drawable.ic_mic, t(R.string.record), Modifier.clip(CircleShape).background(tones.raised)) {
                        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) record() else ask.launch(Manifest.permission.RECORD_AUDIO)
                    }
                    if (shown < total) {
                        Action(t(R.string.hint_word), Modifier.weight(1f), kind = Kind.Quiet) { shown++; hints++; touch.performHapticFeedback(HapticFeedbackType.SegmentTick) }
                        Action(t(R.string.show_verse), Modifier.weight(1.5f), R.drawable.ic_eye) { shown = ends.first { it > shown } }
                    } else Action(t(R.string.hide_again), Modifier.weight(1f), R.drawable.ic_hide, Kind.Quiet) { shown = 0; hints = 0 }
                }
            }
            if (!recording) mine?.let { Compare(it, surah, from, to, recorder, Modifier.padding(horizontal = 16.dp).padding(bottom = 10.dp)) }
            if (shown >= total && !recording) Column(Modifier.padding(horizontal = 16.dp).padding(bottom = 14.dp)) {
                Txt(t(R.string.how_was_it), Modifier.padding(bottom = 8.dp), Strong)
                // What the hints say about it is offered first; only the person knows.
                val guess = if (hints == 0) Recall.Solid else if (hints <= maxOf(2, total / 12)) Recall.Shaky else Recall.Forgot
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for ((r, text) in listOf(Recall.Solid to R.string.solid, Recall.Shaky to R.string.shaky, Recall.Forgot to R.string.forgot)) Action(t(text), Modifier.weight(1f), kind = if (r == guess) Kind.Main else Kind.Quiet) {
                        touch.performHapticFeedback(HapticFeedbackType.Confirm)
                        if (page > 0) {
                            Store.hifz.update { Review.answer(it, Piece(surah, page), r, day) }
                            val next = Store.hifz.value.due(day).firstOrNull()
                            back()
                            if (next != null) go(testRoute(next.piece))
                        } else back()
                    }
                }
            }
        }
    }
}

/** A verse whose words keep their places while hidden, so the page's shape still helps the memory. */
@Composable
private fun Veiled(words: List<String>, visible: Int, ayah: Int) {
    val hidden = SpanStyle(color = Color.Transparent)
    val starts = remember(words) { words.runningFold(0) { at, w -> at + w.length + 1 } }
    val text = buildAnnotatedString {
        words.forEachIndexed { i, w ->
            if (i < visible) append(w) else withStyle(hidden) { append(w) }
            append(" ")
        }
        append("﴿" + ayah.toString().digits(true) + "﴾")
    }
    val said = if (visible == 0) t(R.string.verse_n, ayah) + ". " + t(R.string.test_text) else words.take(visible).joinToString(" ")
    var layout by remember { mutableStateOf<androidx.compose.ui.text.TextLayoutResult?>(null) }
    val bar = if (tones.dark) Color(0xFF34343D) else Color(0xFFDCDCE4)
    androidx.compose.material3.Text(
        text,
        Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp).semantics { contentDescription = said }.drawBehind {
            val l = layout ?: return@drawBehind
            val tall = 12.dp.toPx()
            for (i in visible until words.size) {
                val from = starts[i]
                val box = l.getPathForRange(from, minOf(from + words[i].length, l.layoutInput.text.length)).getBounds()
                val line = l.getLineForOffset(from)
                val middle = (l.getLineTop(line) + l.getLineBottom(line)) / 2 + 2.dp.toPx()
                drawRoundRect(bar, androidx.compose.ui.geometry.Offset(box.left + 2.dp.toPx(), middle - tall / 2), androidx.compose.ui.geometry.Size(maxOf(tall, box.width - 4.dp.toPx()), tall), androidx.compose.ui.geometry.CornerRadius(tall / 2))
            }
        },
        tones.ink, style = verseStyle(26.sp * Store.settings.value.textSize), onTextLayout = { layout = it },
    )
}

/** Shows that the phone hears them: bars that move with the voice, like the app's own mark. */
@Composable
private fun Loudness(recorder: Recorder, modifier: Modifier) {
    val said = t(R.string.recording)
    var levels by remember { mutableStateOf(List(28) { 0f }) }
    LaunchedEffect(Unit) { while (true) { levels = levels.drop(1) + recorder.level(); delay(80) } }
    Row(modifier.height(48.dp).semantics { contentDescription = said }, Arrangement.spacedBy(3.dp, Alignment.CenterHorizontally), Alignment.CenterVertically) {
        for (l in levels) Box(Modifier.width(4.dp).height((4 + 42 * kotlin.math.sqrt(l)).dp).clip(CircleShape).background(Color(0xFFD43A2C)))
    }
}

/** The same verses twice: one's own voice, then the reciter's. */
@Composable
fun Compare(file: File, surah: Int, from: Int, to: Int, recorder: Recorder, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    var playing by remember { mutableStateOf(false) }
    val narration = Store.settings.value.narration
    Row(modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
        Action(t(R.string.me), Modifier.weight(1f), if (playing) R.drawable.ic_stop else R.drawable.ic_play, Kind.Quiet) {
            if (playing) recorder.stopPlaying() else {
                if (Engine.now.value.playing) Engine.toggle()
                recorder.play(file) { playing = false }
            }
            playing = !playing
        }
        Action(t(R.string.the_reciter), Modifier.weight(1f), R.drawable.ic_play, Kind.Quiet) {
            recorder.stopPlaying()
            playing = false
            Engine.memorise(Plan(surah, from, to, each = 1), narration)
        }
        IconAction(R.drawable.ic_share, t(R.string.share)) { Recorder.share(context, file) }
    }
}

@Composable
fun Recordings(pad: PaddingValues) {
    val context = LocalContext.current
    var all by remember { mutableStateOf(Recorder.all(context)) }
    val recorder = remember { Recorder(context) }
    var removing by remember { mutableStateOf<Recording?>(null) }
    DisposableEffect(Unit) { onDispose { recorder.release() } }
    LazyColumn(contentPadding = pad) {
        if (all.isEmpty()) item { Empty(t(R.string.recordings_empty)) }
        items(all, { it.at }) { r ->
            Column(Modifier.padding(horizontal = 20.dp, vertical = 10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Txt(nameOf(r.surah, r.from, r.to), style = Strong)
                        Txt(dayName(Instant.ofEpochMilli(r.at).atZone(ZoneId.systemDefault()).toLocalDate()), style = Small, color = tones.soft)
                    }
                    IconAction(R.drawable.ic_remove, t(R.string.delete), color = tones.soft, size = 20.dp) { removing = r }
                }
                Compare(r.file, r.surah, r.from, r.to, recorder, Modifier.padding(top = 6.dp))
            }
        }
    }
    removing?.let { r -> Ask(nameOf(r.surah, r.from, r.to), t(R.string.delete), { removing = null }) { recorder.stopPlaying(); r.file.delete(); all = Recorder.all(context) } }
}

@Composable
fun dayName(day: LocalDate): String =
    day.format(DateTimeFormatter.ofPattern("EEEE d MMMM", if (arabic) Locale.forLanguageTag("ar-EG") else Locale.ENGLISH)).digits(arabic)
