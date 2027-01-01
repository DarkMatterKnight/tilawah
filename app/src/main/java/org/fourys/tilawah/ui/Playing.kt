package org.fourys.tilawah.ui

import android.app.Activity
import android.view.WindowManager
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import kotlinx.coroutines.delay
import org.fourys.tilawah.R
import org.fourys.tilawah.data.BASMALA
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.player.Downloads
import org.fourys.tilawah.player.END_OF_SURAH
import org.fourys.tilawah.player.Engine
import org.fourys.tilawah.player.Now

@Composable
fun rememberPosition(playing: Boolean): Long {
    var at by remember { mutableLongStateOf(Engine.position) }
    LaunchedEffect(playing) { do { at = Engine.position; delay(250) } while (playing); delay(300); at = Engine.position }
    return at
}

@Composable
fun MiniPlayer(now: Now, open: () -> Unit) {
    val narration = Reciters.find(now.narration) ?: return
    val at = rememberPosition(now.playing)
    val accent = Palettes.of(now.surah).strong(tones.dark)
    Column(Modifier.fillMaxWidth().background(tones.raised).clickable(onClick = open)) {
        Box(Modifier.fillMaxWidth().height(2.dp).background(tones.line)) {
            Box(Modifier.fillMaxWidth(if (Engine.duration > 0) (at.toFloat() / Engine.duration).coerceIn(0f, 1f) else 0f).height(2.dp).background(accent))
        }
        Row(Modifier.padding(start = 12.dp, end = 8.dp, top = 8.dp, bottom = 8.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
            Cover(now.surah, Modifier.size(48.dp).clip(RoundedCornerShape(10.dp)))
            Column(Modifier.weight(1f)) {
                Txt(t(R.string.surah_name, Quran.surah(now.surah).name(arabic)), style = Strong, lines = 1)
                Txt(if (now.failed) t(R.string.failed) else planLine(now) ?: narration.first.name(arabic), style = Small, color = tones.soft, lines = 1)
            }
            PlayButton(now, 48, tones.ink, tones.page)
        }
    }
}

@Composable
private fun planLine(now: Now): String? {
    val step = now.step ?: return null
    return if (step.silent) t(R.string.your_turn) else t(R.string.plan_step, step.ayah, step.time, now.plan?.each ?: 1)
}

@Composable
private fun PlayButton(now: Now, size: Int, back: Color, front: Color) {
    val label = t(if (now.failed) R.string.retry else if (now.playing) R.string.pause else R.string.play)
    Box(Modifier.size(size.dp).clip(CircleShape).background(back).clickable(role = Role.Button) { if (now.failed) Engine.retry() else Engine.toggle() }.semantics { contentDescription = label }, Alignment.Center) {
        if (now.loading && !now.failed) CircularProgressIndicator(Modifier.size((size / 2.4f).dp), front, 2.5.dp)
        else Glyph(if (now.failed) R.drawable.ic_retry else if (now.playing) R.drawable.ic_pause else R.drawable.ic_play, color = front, size = (size / 2.4f).dp)
    }
}

/** The verse being recited, over its surah's cover. */
@Composable
fun FullPlayer(now: Now, close: () -> Unit, go: (String) -> Unit, night: () -> Unit) {
    BackHandler(onBack = close)
    var options by remember { mutableStateOf(false) }
    var choosing by remember { mutableStateOf(false) }
    val front = Palettes.of(now.surah).onCover(tones.dark)
    val surah = Quran.surah(now.surah)
    val narration = Reciters.find(now.narration) ?: return
    Cover(now.surah, Modifier.fillMaxSize().pointerInput(Unit) { var pulled = 0f; detectVerticalDragGestures({ pulled = 0f }, { if (pulled > 160) close() }) { _, d -> pulled += d } }, moving = true) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal = 24.dp)) {
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
                IconAction(R.drawable.ic_down, t(R.string.close), color = front, size = 28.dp, onClick = close)
                CoverAction(t(R.string.read_along), R.drawable.ic_book, false, now.surah) { close(); go("surah/${now.surah}?ayah=${now.ayah}") }
            }
            Box(Modifier.weight(1f).fillMaxWidth(), Alignment.Center) {
                val words = when {
                    now.ayah > 0 -> Quran.text(now.surah).arabic[now.ayah - 1]
                    now.followed && surah.opensWithBasmala -> BASMALA
                    else -> null
                }
                AnimatedContent(words, transitionSpec = { fadeIn(tween(420)) togetherWith fadeOut(tween(260)) }, label = "verse") { w ->
                    if (w == null) CoverName(now.surah, Modifier.fillMaxWidth()) else FittedVerse(w, if (arabic || now.ayah == 0) null else Quran.text(now.surah).english[now.ayah - 1], front)
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Txt(t(R.string.surah_name, surah.name(arabic)), style = Title.copy(fontSize = 24.sp), color = front, lines = 1)
                    Txt(narration.first.name(arabic), Modifier.clip(RoundedCornerShape(6.dp)).clickable(onClickLabel = t(R.string.choose_reciter)) { choosing = true }.padding(vertical = 6.dp), color = front, lines = 1)
                }
                IconAction(R.drawable.ic_more, t(R.string.more), color = front) { options = true }
            }
            val note = if (now.failed) t(R.string.failed) else planLine(now) ?: if (now.ayah > 0) t(R.string.verse_n, now.ayah) else ""
            Txt(note, Modifier.heightIn(min = 24.dp), Small, front, lines = 2)
            Seek(now, front)
            Row(Modifier.fillMaxWidth().padding(top = 6.dp, bottom = 24.dp), Arrangement.spacedBy(26.dp, Alignment.CenterHorizontally), Alignment.CenterVertically) {
                IconAction(R.drawable.ic_previous, t(R.string.previous), Modifier.size(56.dp), front, 30.dp) { Engine.previous() }
                PlayButton(now, 80, if (tones.dark) Color.White else Palettes.of(now.surah).ink, if (tones.dark) Color(0xFF101014) else Color.White)
                IconAction(R.drawable.ic_next, t(R.string.next), Modifier.size(56.dp), front, 30.dp) { Engine.next() }
            }
        }
    }
    if (options) PlayerOptions(now, { options = false }, night)
    if (choosing) ReciterSheet(now.surah, now.narration, { choosing = false }) { Engine.switchTo(it) }
}

/** The verse as large as there is room for; the very longest can be scrolled. */
@Composable
private fun FittedVerse(words: String, meaning: String?, colour: Color, most: Float = 38f, follow: Boolean = true) = BoxWithConstraints(Modifier.fillMaxSize(), Alignment.Center) {
    val room = maxWidth.value * maxHeight.value * (if (meaning == null) 0.9f else 0.6f)
    val size = kotlin.math.sqrt(room / (words.count { it.isLetter() || it == ' ' } * 1.15f).coerceAtLeast(1f)).coerceIn(20f, most)
    val scroll = rememberScrollState()
    // A verse longer than the screen moves along with the voice.
    LaunchedEffect(words, scroll.maxValue) {
        while (follow && scroll.maxValue in 1..<Int.MAX_VALUE) {
            val t = Engine.times
            val ayah = Engine.now.value.ayah
            if (t != null && ayah in 1..t.size && !scroll.isScrollInProgress) {
                val from = t[ayah - 1]
                val to = t.getOrNull(ayah) ?: Engine.duration
                if (to > from) scroll.animateScrollTo((((Engine.position - from).toFloat() / (to - from) * 1.25f - 0.15f).coerceIn(0f, 1f) * scroll.maxValue).toInt(), tween(900))
            }
            delay(1200)
        }
    }
    Column(Modifier.verticalScroll(scroll).padding(vertical = 8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Txt(words, Modifier.fillMaxWidth(), verseStyle(size.sp).copy(lineBreak = androidx.compose.ui.text.style.LineBreak.Heading), colour, TextAlign.Center)
        if (meaning != null) Txt(meaning, Modifier.padding(top = 10.dp), color = colour, align = TextAlign.Center)
    }
}

/** Where the recitation is, with one piece for each verse, so a long verse looks long. */
@Composable
private fun Seek(now: Now, front: Color) {
    val at = rememberPosition(now.playing)
    var held by remember { mutableFloatStateOf(-1f) }
    val length = Engine.duration.coerceAtLeast(1)
    val value = if (held >= 0) held else (at.toFloat() / length).coerceIn(0f, 1f)
    val said = n(clock((value * length).toLong()))
    val label = t(R.string.position)
    val verses = Engine.times
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    fun finish() {
        if (held >= 0) Engine.seek((held * length).toLong())
        held = -1f
    }
    Canvas(
        Modifier.fillMaxWidth().height(48.dp)
            .semantics {
                contentDescription = label
                stateDescription = said
                progressBarRangeInfo = ProgressBarRangeInfo(value, 0f..1f)
                setProgress { Engine.seek((it * length).toLong()); true }
            }
            .pointerInput(length, rtl) {
                fun share(x: Float) = (x / size.width).coerceIn(0f, 1f).let { if (rtl) 1 - it else it }
                detectTapGestures { held = share(it.x); finish() }
            }
            .pointerInput(length, rtl) {
                fun share(x: Float) = (x / size.width).coerceIn(0f, 1f).let { if (rtl) 1 - it else it }
                detectHorizontalDragGestures({ held = share(it.x) }, ::finish, ::finish) { change, _ -> change.consume(); held = share(change.position.x) }
            },
    ) {
        val tall = 6.dp.toPx()
        val starts = if (verses == null || verses.size > 120 || length <= 1) listOf(0f) else (listOf(0f) + verses.drop(1).map { it.toFloat() / length }).filter { it < 1f }
        val gap = (if (starts.size > 60) 1.dp else 2.dp).toPx() / size.width
        fun piece(from: Float, to: Float, colour: Color) {
            val w = (to - from) * size.width
            if (w > 0.5f) drawRoundRect(colour, Offset(if (rtl) (1 - to) * size.width else from * size.width, (size.height - tall) / 2), Size(w, tall), CornerRadius(tall / 2))
        }
        starts.forEachIndexed { i, from ->
            val to = starts.getOrNull(i + 1)?.minus(gap) ?: 1f
            piece(from, to, front.copy(alpha = 0.28f))
            if (value > from) piece(from, minOf(to, value), front)
        }
        val thumb = (if (held >= 0) 11.dp else 8.dp).toPx()
        drawCircle(front, thumb, Offset((if (rtl) 1 - value else value) * (size.width - 2 * thumb) + thumb, size.height / 2))
    }
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) {
        Txt(said, style = Small, color = front)
        Txt(n(clock(Engine.duration)), style = Small, color = front)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun PlayerOptions(now: Now, close: () -> Unit, night: () -> Unit) = Sheet(close) {
    Column(Modifier.padding(horizontal = 20.dp)) {
        Txt(t(R.string.speed), Modifier.padding(vertical = 8.dp), Heading)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            for (s in listOf(0.75f, 1f, 1.25f, 1.5f)) Choice(n(if (s % 1f == 0f) "${s.toInt()}×" else "$s×"), now.speed == s) { Engine.speed(s) }
        }
        Txt(t(R.string.sleep), Modifier.padding(top = 20.dp), Heading)
        Txt(t(R.string.sleep_fade), Modifier.padding(bottom = 8.dp), Small, tones.soft)
        var chosen by remember { mutableStateOf<Int?>(null) }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Choice(t(R.string.off), now.sleepAt == 0L) { Engine.stayAwake(); chosen = null }
            for (m in listOf(10, 20, 30, 60)) Choice(count(R.plurals.n_minutes, m), now.sleepAt > END_OF_SURAH && chosen == m) { Engine.sleepIn(m); chosen = m }
            Choice(t(R.string.sleep_end), now.sleepAt == END_OF_SURAH) { Engine.sleepAtEnd(); chosen = null }
        }
        Spacer(Modifier.height(12.dp))
    }
    SheetRow(R.drawable.ic_moon, t(R.string.night)) { close(); night() }
    if (now.plan != null) SheetRow(R.drawable.ic_close, t(R.string.stop_repeat)) { Engine.stopPlan(); close() }
    Entry(onClick = { Downloads.save(now.narration, now.surah) }) {
        Box(Modifier.size(22.dp), Alignment.Center) { Glyph(R.drawable.ic_download) }
        Txt(t(R.string.download), Modifier.weight(1f))
        DownloadMark(now.narration, now.surah)
    }
}

/** One dim verse on black, and nothing else until a touch. */
@Composable
fun NightScreen(now: Now, close: () -> Unit) {
    BackHandler(onBack = close)
    val window = (LocalContext.current as? Activity)?.window
    DisposableEffect(window) {
        val before = window?.attributes?.screenBrightness
        window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window?.attributes = window.attributes.apply { screenBrightness = 0.02f }
        val bars = window?.let { WindowCompat.getInsetsController(it, it.decorView) }
        bars?.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        bars?.hide(WindowInsetsCompat.Type.systemBars())
        onDispose {
            window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            window?.attributes = window.attributes.apply { screenBrightness = before ?: -1f }
            bars?.show(WindowInsetsCompat.Type.systemBars())
        }
    }
    // Once the sound has stopped the phone may sleep too.
    LaunchedEffect(now.playing) { if (!now.playing) { delay(60_000); window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) } else window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
    var touched by remember { mutableLongStateOf(0L) }
    var controls by remember { mutableStateOf(true) }
    LaunchedEffect(touched) { controls = true; delay(5000); controls = false }
    val dim = Color(0xFF8B8B93)
    Box(Modifier.fillMaxSize().background(Color.Black).clickable(remember { MutableInteractionSource() }, null, onClickLabel = t(R.string.night_hint)) { touched++ }) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().padding(28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.weight(1f).fillMaxWidth(), Alignment.Center) {
                val words = if (now.ayah > 0) Quran.text(now.surah).arabic[now.ayah - 1] else if (now.surah > 0) Quran.surah(now.surah).arabic else ""
                AnimatedContent(words, transitionSpec = { fadeIn(tween(900)) togetherWith fadeOut(tween(700)) }, label = "night") { FittedVerse(it, null, dim, 32f) }
            }
            AnimatedVisibility(controls, enter = fadeIn(), exit = fadeOut(tween(700))) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Row(horizontalArrangement = Arrangement.spacedBy(20.dp), verticalAlignment = Alignment.CenterVertically) {
                        IconAction(R.drawable.ic_close, t(R.string.close), color = dim, onClick = close)
                        PlayButton(now, 64, Color(0xFF1C1C20), dim)
                        Box(Modifier.size(48.dp))
                    }
                    Txt(t(R.string.night_hint), Modifier.padding(top = 14.dp), Small, dim)
                }
            }
        }
    }
}
