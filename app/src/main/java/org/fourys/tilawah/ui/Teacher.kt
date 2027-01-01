package org.fourys.tilawah.ui

import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Lesson
import org.fourys.tilawah.data.Mark
import org.fourys.tilawah.data.Mistake
import org.fourys.tilawah.data.Passing
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Slip
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.Student
import org.fourys.tilawah.data.suggestMark
import org.fourys.tilawah.data.wordsOf
import org.fourys.tilawah.player.Plan
import org.fourys.tilawah.system.shareText
import java.time.LocalDate

val Mark.title get() = when (this) {
    Mark.Excellent -> R.string.mark_excellent
    Mark.VeryGood -> R.string.mark_very_good
    Mark.Good -> R.string.mark_good
    Mark.Again -> R.string.mark_again
}

@Composable
fun Field(value: String, hint: String, modifier: Modifier = Modifier, lines: Int = 1, done: () -> Unit = {}, change: (String) -> Unit) = BasicTextField(
    value, change, modifier.semantics { contentDescription = hint }, textStyle = Body.copy(color = tones.ink), singleLine = lines == 1, minLines = lines, cursorBrush = SolidColor(tones.accent),
    keyboardOptions = KeyboardOptions(imeAction = if (lines == 1) ImeAction.Done else ImeAction.Default), keyboardActions = KeyboardActions(onDone = { done() }),
    decorationBox = { field ->
        Box(Modifier.heightIn(min = 52.dp).clip(RoundedCornerShape(12.dp)).background(tones.raised).padding(14.dp), Alignment.CenterStart) {
            if (value.isEmpty()) Txt(hint, color = tones.soft)
            field()
        }
    },
)

@Composable
private fun Initial(s: Student, size: Int = 48) {
    val palette = Palettes.ofReciter((s.id % 97).toInt())
    Box(Modifier.size(size.dp).clip(CircleShape).background(if (tones.dark) palette.dark[2] else palette.light[2]), Alignment.Center) {
        Txt(s.name.trim().take(1), style = Strong.copy(fontSize = (size * 0.4f).sp), color = palette.onCover(tones.dark))
    }
}

@Composable
fun Students(go: (String) -> Unit, pad: PaddingValues) {
    val all by Store.students.flow.collectAsStateWithLifecycle()
    var name by rememberSaveable { mutableStateOf("") }
    fun add() {
        val clean = name.trim().take(60)
        if (clean.isEmpty()) return
        Store.students.update { it + Student(System.currentTimeMillis(), clean) }
        name = ""
    }
    LazyColumn(contentPadding = pad) {
        item {
            Row(Modifier.padding(horizontal = 20.dp, vertical = 8.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
                Field(name, t(R.string.student_name), Modifier.weight(1f), done = ::add) { name = it }
                Action(t(R.string.add), icon = R.drawable.ic_addperson, onClick = ::add)
            }
        }
        if (all.isEmpty()) item { Empty(t(R.string.notebook_empty)) }
        items(all.sortedBy { it.name }, { it.id }) { s ->
            Entry(onClick = { go("student/${s.id}") }) {
                Initial(s)
                Column(Modifier.weight(1f)) {
                    Txt(s.name, style = Strong, lines = 1)
                    val last = s.lessons.maxByOrNull { it.day }
                    Txt(if (last == null) t(R.string.no_lessons) else t(R.string.last_lesson, dayName(LocalDate.ofEpochDay(last.day))), style = Small, color = tones.soft, lines = 1)
                }
                s.lessons.lastOrNull()?.let { Txt(t(it.mark.title), style = Small, color = if (it.mark == Mark.Again) Red else tones.soft) }
            }
        }
    }
}

private val Red: Color @Composable get() = if (tones.dark) Color(0xFFFFB4A9) else Color(0xFFB3261E)
private val Amber: Color @Composable get() = if (tones.dark) Color(0xFFF2C14E) else Color(0xFF8A5A00)

@Composable
fun StudentScreen(id: Long, go: (String) -> Unit, back: () -> Unit, pad: PaddingValues) {
    val all by Store.students.flow.collectAsStateWithLifecycle()
    val s = all.find { it.id == id } ?: return
    val context = LocalContext.current
    val ar = arabic
    var choosing by remember { mutableStateOf<String?>(null) }
    var removing by remember { mutableStateOf(false) }
    fun change(f: (Student) -> Student) = Store.students.update { list -> list.map { if (it.id == id) f(it) else it } }
    LazyColumn(contentPadding = pad) {
        item {
            Row(Modifier.padding(horizontal = 20.dp, vertical = 8.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) { Initial(s, 64); Txt(s.name, style = Title.copy(fontSize = 24.sp)) }
            Column(Modifier.padding(16.dp).fillMaxWidth().raised().padding(18.dp)) {
                Txt(t(R.string.homework), style = Small, color = tones.soft)
                val h = s.homework
                if (h == null) Action(t(R.string.set_homework), Modifier.padding(top = 10.dp).fillMaxWidth(), R.drawable.ic_plus) { choosing = "homework" }
                else {
                    Txt(nameOf(h.surah, h.from, h.to), Modifier.padding(top = 2.dp, bottom = 14.dp), Heading)
                    Action(t(R.string.hear_student), Modifier.fillMaxWidth(), R.drawable.ic_listen) { go("hear/$id/${h.surah}/${h.from}/${h.to}") }
                    Row(Modifier.padding(top = 8.dp), Arrangement.spacedBy(8.dp)) {
                        Action(t(R.string.send_homework), Modifier.weight(1f), R.drawable.ic_share, Kind.Quiet, back = tones.pressed) { shareText(context, Plan(h.surah, h.from, h.to).link(Store.settings.value.narration, ar)) }
                        Action(t(R.string.change), kind = Kind.Quiet, back = tones.pressed) { choosing = "homework" }
                    }
                }
            }
            if (s.homework == null) Action(t(R.string.hear_student), Modifier.padding(horizontal = 16.dp).fillMaxWidth(), R.drawable.ic_listen, Kind.Quiet) { choosing = "hear" }
        }
        val weak = s.weak().filter { it.second > 1 }
        if (weak.isNotEmpty()) {
            item { Section(t(R.string.weak_words), Modifier.padding(top = 12.dp)) }
            items(weak) { (at, times) ->
                val (surah, ayah, word) = at
                Entry(onClick = { go("surah/$surah?ayah=$ayah") }) {
                    Txt(wordsOf(Quran.text(surah).arabic[ayah - 1]).getOrElse(word) { "" }, Modifier.weight(1f), verseStyle(24.sp))
                    Column(horizontalAlignment = Alignment.End) {
                        Txt(nameOf(surah, ayah, ayah), style = Small, color = tones.soft)
                        Txt(n("$times×"), style = Small, color = Red)
                    }
                }
            }
        }
        item { Section(t(R.string.lessons), Modifier.padding(top = 12.dp)) }
        if (s.lessons.isEmpty()) item { Empty(t(R.string.no_lessons)) }
        items(s.lessons.reversed()) { l ->
            Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 8.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Txt(nameOf(l.passage.surah, l.passage.from, l.passage.to), style = Strong)
                    Txt(listOf(t(l.mark.title), mistakesOf(l.mistakes.size), dayName(LocalDate.ofEpochDay(l.day))).joinToString(if (ar) "، " else ", "), style = Small, color = tones.soft)
                    if (l.note.isNotEmpty()) Txt(l.note, Modifier.padding(top = 2.dp), Small)
                }
                IconAction(R.drawable.ic_share, t(R.string.send_report), color = tones.soft, size = 20.dp) { shareText(context, report(context, s, l, ar)) }
            }
        }
        item { Box(Modifier.padding(horizontal = 12.dp, vertical = 24.dp)) { LinkText(t(R.string.remove_student)) { removing = true } } }
    }
    when (val what = choosing) {
        null -> Unit
        else -> PartSheet({ choosing = null }, whole = false) { surah, a, b -> if (what == "homework") change { it.copy(homework = Passing(surah, a, b)) } else go("hear/$id/$surah/$a/$b") }
    }
    if (removing) Ask(t(R.string.remove_student_ask), t(R.string.delete), { removing = false }) { back(); Store.students.update { list -> list.filterNot { it.id == id } } }
}

@Composable
private fun mistakesOf(n: Int) = if (n == 0) t(R.string.no_mistakes) else count(R.plurals.n_mistakes, n)

/** What a parent receives: plain words, with the homework as a link their child can press. */
fun report(context: Context, s: Student, l: Lesson, ar: Boolean): String {
    val comma = if (ar) "، " else ", "
    fun text(id: Int, vararg a: Any) = context.getString(id, *a.map { it.toString() }.toTypedArray())
    val surah = Quran.surah(l.passage.surah)
    val count = if (l.mistakes.isEmpty()) text(R.string.no_mistakes) else context.resources.getQuantityString(R.plurals.n_mistakes, l.mistakes.size, l.mistakes.size.toString())
    val words = l.mistakes.map { m ->
        wordsOf(Quran.text(l.passage.surah).arabic[m.ayah - 1]).getOrElse(m.word) { "" } + " (${m.ayah}${if (m.slip == Slip.Vowel) comma + text(R.string.vowels) else ""})"
    }
    val body = listOfNotNull(
        text(R.string.report_title, s.name),
        text(R.string.surah_name, surah.name(ar)) + comma + text(R.string.verses_from_to, l.passage.from, l.passage.to),
        text(l.mark.title) + comma + count,
        words.takeIf { it.isNotEmpty() }?.let { text(R.string.report_words, it.joinToString(comma)) },
        l.note.ifEmpty { null },
    ).joinToString("\n").digits(ar)
    val link = s.homework?.let { "\n\n" + text(R.string.homework) + ":\n" + Plan(it.surah, it.from, it.to).link(Store.settings.value.narration, ar) }.orEmpty()
    return body + link
}

/** The student recites; the teacher touches each word that was missed. */
@Composable
fun HearScreen(id: Long, surah: Int, from: Int, to: Int, back: () -> Unit, pad: PaddingValues) {
    val student = Store.students.flow.collectAsStateWithLifecycle().value.find { it.id == id } ?: return
    val day = today().toEpochDay()
    val verses = remember(surah, from, to) { (from..to).map { wordsOf(Quran.text(surah).arabic[it - 1]) } }
    var slips by remember { mutableStateOf(emptyMap<Pair<Int, Int>, Slip>()) }
    var finishing by remember { mutableStateOf(false) }
    val touch = LocalHapticFeedback.current
    fun press(ayah: Int, word: Int) {
        val at = ayah to word
        slips = when (slips[at]) { null -> slips + (at to Slip.Word); Slip.Word -> slips + (at to Slip.Vowel); Slip.Vowel -> slips - at }
        touch.performHapticFeedback(HapticFeedbackType.SegmentTick)
    }
    Column(Modifier.fillMaxSize().padding(pad)) {
        LazyColumn(Modifier.weight(1f)) {
            item {
                Column(Modifier.padding(horizontal = 20.dp, vertical = 4.dp)) {
                    Txt(student.name + (if (arabic) "، " else ", ") + nameOf(surah, from, to), style = Strong)
                    Txt(t(R.string.hear_hint), Modifier.padding(bottom = 8.dp), Small, tones.soft)
                }
            }
            items(verses.size) { i -> Marked(verses[i], from + i, { slips[(from + i) to it] }) { press(from + i, it) } }
        }
        Line()
        Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 16.dp, top = 12.dp, bottom = 12.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            Txt(mistakesOf(slips.size), Modifier.weight(1f), Heading)
            Action(t(R.string.finish_lesson), icon = R.drawable.ic_check) { finishing = true }
        }
    }
    if (finishing) Sheet({ finishing = false }) {
        var mark by remember { mutableStateOf(suggestMark(slips.size, verses.size)) }
        var note by remember { mutableStateOf("") }
        Column(Modifier.padding(horizontal = 20.dp)) {
            Txt(t(R.string.mark), Modifier.padding(vertical = 8.dp), Heading)
            for (row in Mark.entries.chunked(2)) Row(Modifier.padding(bottom = 8.dp), Arrangement.spacedBy(8.dp)) { for (m in row) Choice(t(m.title), m == mark, Modifier.weight(1f)) { mark = m } }
            Field(note, t(R.string.note), Modifier.fillMaxWidth().padding(top = 4.dp), 2) { note = it.take(500) }
            Action(t(R.string.save), Modifier.padding(top = 14.dp).fillMaxWidth(), R.drawable.ic_check) {
                val lesson = Lesson(day, Passing(surah, from, to), slips.entries.sortedWith(compareBy({ it.key.first }, { it.key.second })).map { Mistake(it.key.first, it.key.second, it.value) }, mark, note.trim())
                Store.students.update { list ->
                    list.map { s ->
                        if (s.id != id) s
                        // Passed homework is done; what needs repeating stays.
                        else s.copy(lessons = s.lessons + lesson, homework = s.homework?.takeIf { it != lesson.passage || mark == Mark.Again } ?: lesson.passage.takeIf { mark == Mark.Again })
                    }
                }
                finishing = false
                back()
            }
        }
    }
}

@Composable
private fun Marked(words: List<String>, ayah: Int, slip: (Int) -> Slip?, press: (Int) -> Unit) {
    val starts = remember(words) { words.runningFold(0) { at, w -> at + w.length + 1 } }
    var layout by remember { mutableStateOf<TextLayoutResult?>(null) }
    val wrong = SpanStyle(Red, background = Red.copy(alpha = 0.16f))
    val vowel = SpanStyle(Amber, background = Amber.copy(alpha = 0.16f), textDecoration = TextDecoration.Underline)
    val text = buildAnnotatedString {
        words.forEachIndexed { i, w ->
            when (slip(i)) { Slip.Word -> withStyle(wrong) { append(w) }; Slip.Vowel -> withStyle(vowel) { append(w) }; null -> append(w) }
            append(" ")
        }
        append("﴿" + ayah.toString().digits(true) + "﴾")
    }
    Text(
        text,
        Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp)
            .pointerInput(words) { detectTapGestures { at -> layout?.getOffsetForPosition(at)?.let { o -> starts.indexOfLast { it <= o }.takeIf { it in words.indices }?.let(press) } } }
            // With a screen reader each word is an action on the verse.
            .semantics { customActions = words.mapIndexed { i, w -> CustomAccessibilityAction(w) { press(i); true } } },
        tones.ink, style = verseStyle(28.sp), onTextLayout = { layout = it },
    )
}
