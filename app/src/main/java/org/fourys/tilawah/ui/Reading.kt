package org.fourys.tilawah.ui

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.fourys.tilawah.R
import org.fourys.tilawah.data.BASMALA
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.PAGES
import org.fourys.tilawah.data.PageFonts
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Row as Line
import org.fourys.tilawah.data.Similar
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.Verse
import org.fourys.tilawah.data.has
import org.fourys.tilawah.player.Engine
import org.fourys.tilawah.player.Plan
import org.fourys.tilawah.system.copyText
import org.fourys.tilawah.system.shareText
import org.fourys.tilawah.system.shareVerse

@Composable
fun SurahScreen(number: Int, wanted: Int?, startAt: Int, back: () -> Unit, go: (String) -> Unit, pad: PaddingValues) {
    val surah = Quran.surah(number)
    val text = remember(number) { Quran.text(number) }
    val settings by Store.settings.flow.collectAsStateWithLifecycle()
    val now by Engine.now.collectAsStateWithLifecycle()
    val here = now.surah == number
    val narration = Reciters.withSurah(if (here) now.narration else wanted ?: settings.narration, number)
    val reciter = Reciters.find(narration.id)!!.first
    val favourites by Store.favourites.flow.collectAsStateWithLifecycle()
    val saved = number in favourites.surahs
    var choosing by remember { mutableStateOf(false) }
    var repeating by remember { mutableStateOf<Plan?>(null) }
    var verse by remember { mutableIntStateOf(0) }
    val list = rememberLazyListState()
    val context = LocalContext.current
    val reciting = if (here) now.ayah else 0

    LaunchedEffect(number, startAt) { if (startAt > 1) list.scrollToItem(startAt) }
    // Follows the recitation, but never while the reader is scrolling.
    LaunchedEffect(reciting) { if (reciting > 0 && now.playing && !list.isScrollInProgress) list.animateScrollToItem(reciting, -with(list.layoutInfo) { viewportSize.height / 4 }) }

    LazyColumn(state = list, contentPadding = pad) {
        item {
            val front = Palettes.of(number).onCover(tones.dark)
            Cover(number, Modifier.fillMaxWidth(), moving = true) {
                Box(Modifier.statusBarsPadding().padding(4.dp)) { IconAction(R.drawable.ic_back, t(R.string.back), color = front) { back() } }
                Column(Modifier.padding(20.dp).statusBarsPadding().padding(top = 20.dp)) {
                    CoverName(number, Modifier.fillMaxWidth().semantics { heading() }, share = 0.34f)
                    if (!arabic) Txt(surah.latin + ", " + surah.meaning, style = Heading, color = front)
                    Txt(listOf(count(R.plurals.n_verses, surah.verses), t(if (surah.meccan) R.string.meccan else R.string.medinan), t(R.string.juz_n, surah.juz)).joinToString(if (arabic) "، " else ", "), color = front)
                    Row(
                        Modifier.padding(top = 16.dp).fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(if (tones.dark) Color(0x59000000) else Color(0x80FFFFFF))
                            .clickable(onClickLabel = t(R.string.choose_reciter)) { choosing = true }.padding(10.dp),
                        Arrangement.spacedBy(12.dp), Alignment.CenterVertically,
                    ) {
                        Portrait(reciter, 44.dp)
                        Column(Modifier.weight(1f)) {
                            Txt(reciter.name(arabic), style = Strong, color = front, lines = 1)
                            Txt(narration.label(arabic), style = Small, color = front, lines = 1)
                        }
                        Glyph(R.drawable.ic_down, color = front)
                    }
                    Row(Modifier.padding(top = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                        val playing = here && now.playing
                        CoverAction(t(if (playing) R.string.pause else R.string.listen), if (playing) R.drawable.ic_pause else R.drawable.ic_play, true, number) {
                            if (here) Engine.toggle() else Engine.play(narration.id, number)
                        }
                        Spacer(Modifier.weight(1f))
                        IconAction(R.drawable.ic_repeat, t(R.string.memorise), color = front) { repeating = Plan(number, 1, minOf(3, surah.verses)) }
                        IconAction(if (saved) R.drawable.ic_check else R.drawable.ic_bookmark, t(if (saved) R.string.unfavourite else R.string.favourite), color = front) {
                            Store.favourites.update { it.copy(surahs = if (saved) it.surahs - number else listOf(number) + it.surahs) }
                        }
                        val link = "https://quran.4ys.org${if (arabic) "/ar" else ""}/surah/$number"
                        val title = t(R.string.surah_name, surah.name(arabic))
                        IconAction(R.drawable.ic_share, t(R.string.share), color = front) { shareText(context, "$title\n$link") }
                    }
                }
            }
            Tabs(listOf(t(R.string.verses_tab), t(R.string.mushaf_tab)), 0, Modifier.padding(horizontal = 20.dp, vertical = 14.dp)) { if (it == 1) go("page/${Quran.pageOf(number, maxOf(1, reciting))}") }
            if (here && !now.followed) Txt(t(R.string.not_followed), Modifier.padding(horizontal = 20.dp), Small, tones.soft)
            if (!narration.hafsNumbering) Txt(t(R.string.hafs_text), Modifier.padding(horizontal = 20.dp), Small, tones.soft)
            if (surah.opensWithBasmala) Txt(BASMALA, Modifier.fillMaxWidth().padding(vertical = 10.dp), verseStyle(26.sp * settings.textSize), align = TextAlign.Center)
        }
        items(surah.verses, { it + 1 }) { i ->
            val on = i + 1 == reciting
            val back by animateColorAsState(if (on) tones.tint else Color.Transparent, label = "verse")
            Column(Modifier.fillMaxWidth().background(back).clickable { verse = i + 1 }.padding(horizontal = 20.dp, vertical = 10.dp)) {
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp)) {
                        Box(Modifier.padding(top = 14.dp).size(30.dp).clip(CircleShape).background(if (on) tones.accent else tones.raised), Alignment.Center) {
                            Txt(n(i + 1), style = type(12.sp), color = if (on) tones.onAccent else tones.soft)
                        }
                        Txt(text.arabic[i], Modifier.weight(1f), verseStyle(26.sp * settings.textSize))
                    }
                }
                if (settings.translation && !arabic) Txt(text.english[i], Modifier.padding(top = 4.dp), color = tones.soft)
            }
        }
    }
    if (choosing) ReciterSheet(number, narration.id, { choosing = false }) { id ->
        Store.settings.update { it.copy(narration = id) }
        if (here) Engine.switchTo(id) else if (wanted != null) go("surah/$number?n=$id")
    }
    if (verse > 0) VerseSheet(Verse(number, verse), narration.id, { verse = 0 }, go) { repeating = it }
    repeating?.let { RepeatSheet(it, narration.id) { repeating = null } }
}

@Composable
fun Sheet(close: () -> Unit, content: @Composable () -> Unit) = ModalBottomSheet(close, containerColor = tones.page, contentColor = tones.ink) {
    Column(Modifier.verticalScroll(rememberScrollState()).padding(bottom = 24.dp)) { content() }
}

@Composable
fun SheetRow(icon: Int, text: String, onClick: () -> Unit) = Entry(onClick = onClick) { Glyph(icon); Txt(text) }

@Composable
fun VerseSheet(v: Verse, narration: Int, close: () -> Unit, go: (String) -> Unit, repeat: (Plan) -> Unit) {
    val context = LocalContext.current
    val surah = Quran.surah(v.surah)
    val words = Quran.text(v.surah)
    val name = t(R.string.surah_name, surah.name(arabic)) + (if (arabic) "، " else ", ") + t(R.string.verse_n, v.ayah)
    val link = "https://quran.4ys.org${if (arabic) "/ar" else ""}/surah/${v.surah}#v${v.ayah}"
    val whole = listOfNotNull("﴿${words.arabic[v.ayah - 1]}﴾", if (arabic) null else words.english[v.ayah - 1], name, link).joinToString("\n\n")
    val copied = t(R.string.copied)
    val ar = arabic
    val scope = rememberCoroutineScope()
    Sheet(close) {
        Txt(name, Modifier.padding(horizontal = 20.dp, vertical = 8.dp).semantics { heading() }, Heading)
        SheetRow(R.drawable.ic_play, t(R.string.play_from)) { Engine.play(narration, v.surah, v.ayah); close() }
        SheetRow(R.drawable.ic_repeat, t(R.string.repeat_verse)) { close(); repeat(Plan(v.surah, v.ayah, v.ayah)) }
        val similar = remember(v) { Similar.to(v) }
        if (similar.isNotEmpty()) {
            Txt(t(R.string.similar), Modifier.padding(horizontal = 20.dp, vertical = 8.dp), Strong)
            for (o in similar) Column(Modifier.fillMaxWidth().clickable { close(); go("surah/${o.surah}?ayah=${o.ayah}") }.padding(horizontal = 20.dp, vertical = 8.dp)) {
                Txt(Quran.text(o.surah).arabic[o.ayah - 1], Modifier.fillMaxWidth(), verseStyle(20.sp), lines = 3)
                Txt(t(R.string.surah_name, Quran.surah(o.surah).name(ar)) + (if (ar) "، " else ", ") + t(R.string.verse_n, o.ayah), style = Small, color = tones.soft)
            }
            Line()
        }
        SheetRow(R.drawable.ic_image, t(R.string.share_image)) { scope.launch { shareVerse(context, v, ar); close() } }
        SheetRow(R.drawable.ic_share, t(R.string.share)) { shareText(context, whole); close() }
        SheetRow(R.drawable.ic_copy, t(R.string.copy)) { copyText(context, whole, copied); close() }
    }
}

@Composable
fun ReciterSheet(surah: Int, current: Int, close: () -> Unit, choose: (Int) -> Unit) {
    val ar = arabic
    val options = remember(surah) {
        val known = Quran.wellKnown.mapNotNull { Reciters.find(it)?.first }.distinct()
        (known + (Reciters.all - known.toSet())).flatMap { r -> r.narrations.filter { surah in it.surahs }.map { r to it } }
    }
    ModalBottomSheet(close, containerColor = tones.page, contentColor = tones.ink) {
        Txt(t(R.string.choose_reciter), Modifier.padding(horizontal = 20.dp, vertical = 8.dp), Heading)
        LazyColumn {
            items(options, { it.second.id }) { (r, m) ->
                Entry(onClick = { choose(m.id); close() }) {
                    Portrait(r, 48.dp)
                    Column(Modifier.weight(1f)) {
                        Txt(r.name(ar), style = Strong, lines = 1)
                        Txt(m.label(ar), style = Small, color = tones.soft, lines = 1)
                    }
                    if (m.id == current) Glyph(R.drawable.ic_check, color = tones.accent)
                }
            }
        }
    }
}

// ── memorising ─────────────────────────────────────────────────────────────

@Composable
fun RepeatSheet(initial: Plan, narration: Int, close: () -> Unit) = Sheet(close) { RepeatSetup(initial, narration, close) }

@Composable
fun RepeatSetup(initial: Plan, narration: Int, started: () -> Unit) {
    var plan by remember { mutableStateOf(initial) }
    val context = LocalContext.current
    val ar = arabic
    val verses = Quran.surah(plan.surah).verses
    Column(Modifier.padding(horizontal = 20.dp)) {
        Txt(t(R.string.memorise_title), Modifier.padding(vertical = 8.dp).semantics { heading() }, Heading)
        Txt(t(R.string.surah_name, Quran.surah(plan.surah).name(ar)), color = tones.soft)
        Stepper(t(R.string.from_verse), plan.from, 1..verses) { plan = plan.copy(from = it, to = maxOf(it, plan.to)) }
        Stepper(t(R.string.to_verse), plan.to, 1..verses) { plan = plan.copy(to = it, from = minOf(it, plan.from)) }
        Stepper(t(R.string.each_verse), plan.each, 1..50) { plan = plan.copy(each = it) }
        Stepper(t(R.string.rounds), plan.rounds, 1..50) { plan = plan.copy(rounds = it) }
        Row(Modifier.fillMaxWidth().heightIn(min = 64.dp).clickable { plan = plan.copy(turn = !plan.turn) }, verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Txt(t(R.string.my_turn))
                Txt(t(R.string.my_turn_hint), style = Small, color = tones.soft)
            }
            androidx.compose.material3.Switch(plan.turn, { plan = plan.copy(turn = it) })
        }
        Row(Modifier.fillMaxWidth().heightIn(min = 64.dp).clickable { plan = plan.copy(join = !plan.join) }, verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Txt(t(R.string.join))
                Txt(t(R.string.join_hint), style = Small, color = tones.soft)
            }
            androidx.compose.material3.Switch(plan.join, { plan = plan.copy(join = it) })
        }
        Action(t(R.string.start), Modifier.padding(top = 12.dp).fillMaxWidth(), R.drawable.ic_play) { Engine.memorise(plan, narration); started() }
        Action(t(R.string.send_plan), Modifier.padding(top = 8.dp).fillMaxWidth(), R.drawable.ic_share, Kind.Quiet) { shareText(context, plan.link(narration, ar)) }
    }
}

/** What a student sees when they open their teacher's link. */
@Composable
fun MemoriseScreen(plan: Plan, narration: Int, go: (String) -> Unit, pad: PaddingValues) {
    val chosen = Reciters.withSurah(if (narration > 0) narration else Store.settings.value.narration, plan.surah)
    val text = remember(plan.surah) { Quran.text(plan.surah) }
    val now by Engine.now.collectAsStateWithLifecycle()
    val running = now.plan != null && now.surah == plan.surah
    var changing by remember { mutableStateOf(false) }
    LazyColumn(contentPadding = pad) {
        item {
            val front = Palettes.of(plan.surah).onCover(tones.dark)
            val comma = if (arabic) "، " else ", "
            Cover(plan.surah, Modifier.padding(horizontal = 16.dp).fillMaxWidth().clip(RoundedCornerShape(24.dp)), moving = true) {
                Column(Modifier.padding(22.dp)) {
                    Txt(t(R.string.teacher_plan), color = front)
                    Txt(nameOf(plan.surah, plan.from, plan.to), Modifier.padding(top = 4.dp).semantics { heading() }, Title, front)
                    Txt(t(R.string.by_reciter, Reciters.find(chosen.id)!!.first.name(arabic)), Modifier.padding(top = 4.dp), color = front)
                    Txt(t(R.string.each_verse) + (if (arabic) ": " else ": ") + n(plan.each) + (if (plan.turn) comma + t(R.string.my_turn) else ""), style = Small, color = front)
                    Row(Modifier.padding(top = 18.dp), Arrangement.spacedBy(10.dp)) {
                        CoverAction(t(if (running && now.playing) R.string.pause else R.string.start), if (running && now.playing) R.drawable.ic_pause else R.drawable.ic_play, true, plan.surah) {
                            if (running) Engine.toggle() else Engine.memorise(plan, chosen.id)
                        }
                        CoverAction(t(R.string.change), null, false, plan.surah) { changing = true }
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
        }
        items((plan.from..plan.to).toList()) { a ->
            val on = now.surah == plan.surah && now.ayah == a && now.plan != null
            Txt(text.arabic[a - 1] + " ﴿" + a.toString().digits(true) + "﴾", Modifier.fillMaxWidth().background(if (on) tones.tint else Color.Transparent).padding(horizontal = 20.dp, vertical = 8.dp), verseStyle(26.sp))
        }
        item { Box(Modifier.padding(20.dp)) { Action(t(R.string.read_along), kind = Kind.Quiet, icon = R.drawable.ic_book) { go("surah/${plan.surah}?ayah=${plan.from}") } } }
    }
    if (changing) RepeatSheet(plan, chosen.id) { changing = false }
}

// ── the printed page ───────────────────────────────────────────────────────

/** Turning sooner than this is looking for a page, not reading one. */
private const val READ_MS = 15_000L

@Composable
fun Mushaf(first: Int, go: (String) -> Unit, title: (String) -> Unit, pad: PaddingValues) {
    val pager = rememberPagerState(first - 1) { PAGES }
    val now by Engine.now.collectAsStateWithLifecycle()
    val khatam by Store.khatam.flow.collectAsStateWithLifecycle()
    val page = pager.currentPage + 1
    var verse by remember { mutableStateOf<Verse?>(null) }
    var repeating by remember { mutableStateOf<Plan?>(null) }
    var jumping by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val narration = if (now.surah > 0) now.narration else Store.settings.value.narration
    val at = Quran.firstOn(page)
    title(t(R.string.surah_name, Quran.surah(at.surah).name(arabic)))

    // A page that was open long enough to read counts once it is turned.
    var opened by remember { mutableIntStateOf(page) }
    var since by remember { mutableStateOf(System.currentTimeMillis()) }
    LaunchedEffect(pager.settledPage) {
        val to = pager.settledPage + 1
        if (to == opened + 1 && Store.khatam.value.plan != null && System.currentTimeMillis() - since > READ_MS) Store.khatam.update { Khatam.mark(it, opened) }
        if (to != opened) {
            opened = to
            since = System.currentTimeMillis()
        }
    }
    LaunchedEffect(now.surah, now.ayah) {
        if (now.playing && now.ayah > 0 && !pager.isScrollInProgress) Quran.pageOf(now.surah, now.ayah).let { if (it == page + 1) pager.animateScrollToPage(it - 1) }
    }

    Column(Modifier.fillMaxSize().padding(pad)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            Txt(t(R.string.juz_n, Quran.juzOf(at.surah, at.ayah)), style = Small, color = tones.soft)
            LinkText(t(R.string.page_of, page)) { jumping = true }
        }
        // The book opens from the right in every language.
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
            HorizontalPager(pager, Modifier.weight(1f), key = { it }, beyondViewportPageCount = 1) { i -> Page(i + 1, if (now.surah > 0) Verse(now.surah, now.ayah) else null) { verse = it } }
        }
        val part = khatam.today
        if (part != null && page in part.pages) Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp).raised().padding(start = 16.dp, end = 6.dp).heightIn(min = 56.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            val open = part.pages.any { !khatam.pages.has(it) }
            Txt(if (open) t(R.string.todays_part) + "  " + n("${page - part.from + 1} / ${part.to - part.from + 1}") else t(R.string.part_finished), Modifier.weight(1f).padding(vertical = 6.dp), Small)
            if (open && page == part.to) Action(t(R.string.finish_part), icon = R.drawable.ic_check) { Store.khatam.update { Khatam.mark(it, part.from, part.to) } }
        }
    }
    verse?.let { VerseSheet(it, Reciters.withSurah(narration, it.surah).id, { verse = null }, go) { p -> repeating = p } }
    repeating?.let { RepeatSheet(it, Reciters.withSurah(narration, it.surah).id) { repeating = null } }
    if (jumping) Sheet({ jumping = false }) {
        var to by remember { mutableFloatStateOf(page.toFloat()) }
        Column(Modifier.padding(horizontal = 20.dp)) {
            Txt(t(R.string.go_to_page), style = Heading)
            Txt(t(R.string.page_n, to.toInt()) + (if (arabic) "، " else ", ") + Quran.surah(Quran.firstOn(to.toInt()).surah).name(arabic), Modifier.padding(vertical = 10.dp), Strong)
            Slider(to, { to = it }, valueRange = 1f..PAGES.toFloat())
            Action(t(R.string.go_to_page), Modifier.fillMaxWidth()) { jumping = false; scope.launch { pager.scrollToPage(to.toInt() - 1) } }
        }
    }
}

@Composable
fun Page(page: Int, reciting: Verse?, onVerse: (Verse) -> Unit) {
    var attempt by remember { mutableIntStateOf(0) }
    val font by produceState(PageFonts.ready(page), page, attempt) { if (value == null) value = PageFonts.load(page) }
    val failed by produceState(false, page, attempt, font) { value = false; if (font == null) { delay(12_000); value = true } }
    val rows = remember(page) { Quran.rows(page) }
    BoxWithConstraints(Modifier.fillMaxSize().padding(horizontal = 10.dp), Alignment.Center) {
        val face = font
        if (face == null) {
            if (failed) Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Txt(t(R.string.mushaf_offline), Modifier.padding(20.dp), color = tones.soft, align = TextAlign.Center)
                Action(t(R.string.retry), icon = R.drawable.ic_retry, kind = Kind.Quiet) { attempt++ }
            } else androidx.compose.material3.CircularProgressIndicator(color = tones.accent)
            return@BoxWithConstraints
        }
        // The fonts are drawn so that a full line is 15.5 to 16 times the letter size.
        val lines = if (page <= 2) 8 else 15
        val em = minOf(maxWidth / (if (page <= 2) 12f else 16.4f), maxHeight / (lines * 1.92f))
        val size = with(LocalDensity.current) { em.toSp() }
        val family = remember(face) { FontFamily(face) }
        Column(Modifier.height(em * 1.92f * lines), Arrangement.Center, Alignment.CenterHorizontally) {
            for (row in rows) Box(Modifier.height(em * 1.92f).fillMaxWidth(), Alignment.Center) {
                when (row) {
                    is Line.Name -> Box(Modifier.fillMaxSize().padding(vertical = 3.dp).clip(RoundedCornerShape(10.dp)).background(Palettes.of(row.surah).banner(tones.dark)), Alignment.Center) {
                        Uncut("سورة " + Quran.surah(row.surah).arabic, size * 0.86f, Palettes.of(row.surah).onCover(tones.dark))
                    }
                    Line.Basmala -> Uncut(BASMALA, size * 0.92f, tones.ink)
                    is Line.Words -> Words(row, TextStyle(fontFamily = family, fontSize = size, lineHeight = size * 1.92f, textDirection = TextDirection.Rtl, color = tones.ink, textMotion = androidx.compose.ui.text.style.TextMotion.Animated), reciting, onVerse)
                }
            }
        }
    }
}

/** One line of Amiri in a row lower than the font would like. Its marks reach past the row instead of being cut. */
@Composable
private fun androidx.compose.foundation.layout.BoxScope.Uncut(text: String, size: androidx.compose.ui.unit.TextUnit, colour: Color) = Text(
    // Amiri sits low in its line; this brings it back to the middle.
    text, Modifier.align(Alignment.Center).wrapContentSize(unbounded = true).offset { androidx.compose.ui.unit.IntOffset(0, -(size.toPx() * 0.12f).toInt()) }, colour, style = verseStyle(size).copy(lineHeight = size * 2.2f), maxLines = 1, softWrap = false, overflow = androidx.compose.ui.text.style.TextOverflow.Visible,
)

@Composable
private fun Words(row: Line.Words, style: TextStyle, reciting: Verse?, onVerse: (Verse) -> Unit) {
    val mark = SpanStyle(background = tones.tint, color = tones.accent)
    val starts = remember(row) { row.parts.runningFold(0) { at, p -> at + p.text.length } }
    val text = buildAnnotatedString { for (p in row.parts) if (reciting == Verse(p.surah, p.ayah)) withStyle(mark) { append(p.text) } else append(p.text) }
    var layout by remember { mutableStateOf<TextLayoutResult?>(null) }
    // Read aloud as the verse's own words; the page font's letters are only shapes.
    val spoken = remember(row) { row.parts.joinToString(" ") { Quran.text(it.surah).arabic[it.ayah - 1] } }
    Text(
        text,
        Modifier.semantics { contentDescription = spoken }.pointerInput(row) {
            detectTap { at -> layout?.getOffsetForPosition(at)?.let { o -> row.parts.getOrNull(starts.indexOfLast { it <= o }.coerceAtMost(row.parts.size - 1))?.let { onVerse(Verse(it.surah, it.ayah)) } } }
        },
        style = style, softWrap = false, maxLines = 1, onTextLayout = { layout = it }, overflow = androidx.compose.ui.text.style.TextOverflow.Visible,
    )
}

private suspend fun androidx.compose.ui.input.pointer.PointerInputScope.detectTap(action: (androidx.compose.ui.geometry.Offset) -> Unit) =
    detectTapGestures(onTap = action)
