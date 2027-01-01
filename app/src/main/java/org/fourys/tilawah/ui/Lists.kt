package org.fourys.tilawah.ui

import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Found
import org.fourys.tilawah.data.Finder
import org.fourys.tilawah.data.Narration
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciter
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.Surah
import org.fourys.tilawah.player.Downloads
import org.fourys.tilawah.player.Engine

@Composable
fun Tabs(options: List<String>, chosen: Int, modifier: Modifier = Modifier, onChoose: (Int) -> Unit) =
    Row(modifier.clip(RoundedCornerShape(12.dp)).background(tones.raised).padding(3.dp)) {
        options.forEachIndexed { i, text ->
            Box(
                Modifier.weight(1f).heightIn(min = 44.dp).clip(RoundedCornerShape(10.dp)).background(if (i == chosen) tones.ink else androidx.compose.ui.graphics.Color.Transparent)
                    .selectable(i == chosen, role = Role.Tab) { onChoose(i) },
                Alignment.Center,
            ) { Txt(text, style = Small.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Medium), color = if (i == chosen) tones.page else tones.ink) }
        }
    }

@Composable
fun SurahRow(s: Surah, detail: String? = null, end: @Composable () -> Unit = {}, onClick: () -> Unit) = Entry(onClick = onClick) {
    Cover(s.number, Modifier.size(48.dp).clip(RoundedCornerShape(12.dp))) {
        Box(Modifier.fillMaxSize(), Alignment.Center) { Txt(n(s.number), style = Strong, color = Palettes.of(s.number).onCover(tones.dark)) }
    }
    Column(Modifier.weight(1f)) {
        Txt(s.name(arabic), style = Strong, lines = 1)
        val parts = listOfNotNull(if (arabic) null else s.meaning, count(R.plurals.n_verses, s.verses), t(if (s.meccan) R.string.meccan else R.string.medinan))
        Txt(detail ?: parts.joinToString(if (arabic) "، " else ", "), style = Small, color = tones.soft, lines = 1)
    }
    end()
}

@Composable
fun Surahs(go: (String) -> Unit, pad: PaddingValues) {
    var tab by rememberSaveable { mutableIntStateOf(0) }
    LazyColumn(contentPadding = pad) {
        item { Tabs(listOf(t(R.string.by_surah), t(R.string.by_juz)), tab, Modifier.padding(horizontal = 20.dp, vertical = 8.dp)) { tab = it } }
        if (tab == 0) items(Quran.surahs, { it.number }) { s -> SurahRow(s) { go("surah/${s.number}") } }
        else items((1..30).toList(), { "juz$it" }) { j ->
            val at = Quran.juzStart(j)
            val pages = Quran.juzPages(j)
            Entry(onClick = { go("page/${pages.first}") }) {
                Cover(at.surah, Modifier.size(48.dp).clip(RoundedCornerShape(12.dp))) { Box(Modifier.fillMaxSize(), Alignment.Center) { Txt(n(j), style = Strong, color = Palettes.of(at.surah).onCover(tones.dark)) } }
                Column(Modifier.weight(1f)) {
                    Txt(t(R.string.juz_n, j), style = Strong)
                    Txt(t(R.string.surah_name, Quran.surah(at.surah).name(arabic)) + (if (arabic) "، " else ", ") + t(R.string.verse_n, at.ayah), style = Small, color = tones.soft)
                }
            }
        }
    }
}

@Composable
fun ReciterRow(r: Reciter, detail: String, onClick: () -> Unit) = Entry(onClick = onClick) {
    Portrait(r, 52.dp)
    Column(Modifier.weight(1f)) {
        Txt(r.name(arabic), style = Strong, lines = 1)
        Txt(detail, style = Small, color = tones.soft, lines = 1)
    }
}

@Composable
fun RecitersScreen(go: (String) -> Unit, pad: PaddingValues) {
    val ar = arabic
    val known = remember { Quran.wellKnown.mapNotNull { Reciters.find(it)?.first }.distinct() }
    val rest = remember(ar) { (Reciters.all - known.toSet()).sortedWith(compareBy(java.text.Collator.getInstance(java.util.Locale.forLanguageTag(if (ar) "ar" else "en"))) { it.name(ar) }) }
    LazyColumn(contentPadding = pad) {
        item { Section(t(R.string.well_known)) }
        items(known, { it.id }) { r -> ReciterRow(r, r.narrations.first().label(ar)) { go("reciter/${r.id}") } }
        item { Section(t(R.string.all_reciters), Modifier.padding(top = 16.dp)) }
        items(rest, { it.id }) { r -> ReciterRow(r, r.narrations.first().label(ar)) { go("reciter/${r.id}") } }
    }
}

@Composable
fun DownloadMark(narration: Int, surah: Int) {
    val all by Downloads.all.collectAsStateWithLifecycle()
    val progress = all[Engine.id(narration, surah)]
    var asking by remember { mutableStateOf(false) }
    when {
        progress == null -> IconAction(R.drawable.ic_download, t(R.string.download), color = tones.soft, size = 20.dp) { Downloads.save(narration, surah) }
        progress < 1f -> {
            val label = t(R.string.downloading, (progress * 100).toInt())
            Box(Modifier.size(48.dp).semantics { contentDescription = label }, Alignment.Center) {
                androidx.compose.material3.CircularProgressIndicator({ progress }, Modifier.size(22.dp), tones.accent, 2.5.dp, tones.line)
            }
        }
        else -> IconAction(R.drawable.ic_check, t(R.string.downloaded), color = tones.accent, size = 20.dp) { asking = true }
    }
    if (asking) Ask(t(R.string.surah_name, Quran.surah(surah).name(arabic)), t(R.string.remove_download), { asking = false }) { Downloads.remove(narration, surah) }
}

@Composable
fun ReciterScreen(id: Int, go: (String) -> Unit, pad: PaddingValues) {
    val reciter = Reciters.reciter(id) ?: return
    val now by Engine.now.collectAsStateWithLifecycle()
    var chosen by rememberSaveable { mutableIntStateOf(reciter.narrations.firstOrNull { it.id == now.narration }?.id ?: reciter.narrations.first().id) }
    val narration = reciter.narrations.first { it.id == chosen }
    val favourites by Store.favourites.flow.collectAsStateWithLifecycle()
    val saved = id in favourites.reciters
    LazyColumn(contentPadding = pad) {
        item {
            Column(Modifier.fillMaxWidth().padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Portrait(reciter, 128.dp)
                Txt(reciter.name(arabic), Modifier.padding(top = 14.dp), Title, align = TextAlign.Center)
                Row(Modifier.padding(top = 14.dp), Arrangement.spacedBy(10.dp)) {
                    Action(t(R.string.listen), icon = R.drawable.ic_play) { Engine.play(chosen, narration.surahs.min()) }
                    Action(t(if (saved) R.string.unfavourite else R.string.favourite), icon = if (saved) R.drawable.ic_check else R.drawable.ic_bookmark, kind = Kind.Quiet) {
                        Store.favourites.update { it.copy(reciters = if (saved) it.reciters - id else listOf(id) + it.reciters) }
                    }
                }
            }
        }
        if (reciter.narrations.size > 1) {
            item { Section(t(R.string.recordings)) }
            item {
                LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(reciter.narrations) { m ->
                        Choice(m.label(arabic), m.id == chosen, detail = count(R.plurals.n_surahs, m.surahs.size)) {
                            chosen = m.id
                            // Changing the recording changes what is playing, at once.
                            if (now.narration in reciter.narrations.map { it.id }) Engine.switchTo(m.id)
                        }
                    }
                }
            }
        } else item { Txt(narration.label(arabic), Modifier.fillMaxWidth().padding(horizontal = 20.dp), Small, tones.soft, TextAlign.Center) }
        item { Spacer(Modifier.height(12.dp)) }
        items(narration.surahs.sorted(), { it }) { s -> SurahRow(Quran.surah(s), end = { DownloadMark(chosen, s) }) { go("surah/$s?n=$chosen") } }
    }
}

@Composable
fun Library(go: (String) -> Unit, pad: PaddingValues) {
    val favourites by Store.favourites.flow.collectAsStateWithLifecycle()
    val recent by Store.recent.flow.collectAsStateWithLifecycle()
    val downloads by Downloads.all.collectAsStateWithLifecycle()
    val khatam by Store.khatam.flow.collectAsStateWithLifecycle()
    val saved = downloads.keys.mapNotNull(Engine::parse).sortedWith(compareBy({ it.second }, { it.first }))
    @Composable fun recording(narration: Int, surah: Int, end: @Composable () -> Unit = {}) {
        val (reciter, _) = Reciters.find(narration) ?: return
        SurahRow(Quran.surah(surah), reciter.name(arabic), end) { Engine.play(narration, surah); go("surah/$surah?n=$narration") }
    }
    LazyColumn(contentPadding = pad) {
        item {
            Column(Modifier.padding(horizontal = 20.dp, vertical = 8.dp)) {
                MushafEdge(khatam.pages, Modifier.height(112.dp))
                Action(t(R.string.khatam), icon = R.drawable.ic_book, kind = Kind.Quiet) { go("khatam") }
            }
        }
        item { Section(t(R.string.on_phone), Modifier.padding(top = 12.dp)) { if (saved.isNotEmpty()) Txt(t(R.string.size_mb, Downloads.size() / 1_000_000), style = Small, color = tones.soft) } }
        if (saved.isEmpty()) item { Empty(t(R.string.on_phone_empty)) }
        items(saved, { "saved$it" }) { (narration, s) -> recording(narration, s) { DownloadMark(narration, s) } }
        item { Section(t(R.string.favourites), Modifier.padding(top = 16.dp)) }
        if (favourites.surahs.isEmpty() && favourites.reciters.isEmpty()) item { Empty(t(R.string.favourites_empty)) }
        items(favourites.surahs, { "surah$it" }) { s -> SurahRow(Quran.surah(s)) { go("surah/$s") } }
        items(favourites.reciters.mapNotNull(Reciters::reciter), { "reciter${it.id}" }) { r -> ReciterRow(r, r.narrations.first().label(arabic)) { go("reciter/${r.id}") } }
        item { Section(t(R.string.recent), Modifier.padding(top = 16.dp)) }
        if (recent.isEmpty()) item { Empty(t(R.string.recent_empty)) }
        items(recent, { "recent${it.surah}-${it.narration}" }) { recording(it.narration, it.surah) }
    }
}

@Composable
fun Search(go: (String) -> Unit, pad: PaddingValues) {
    var query by rememberSaveable { mutableStateOf("") }
    val found = remember(query) { Finder.find(query) }
    val focus = remember { FocusRequester() }
    LaunchedEffect(Unit) { focus.requestFocus() }
    LazyColumn(contentPadding = pad) {
        item {
            val hint = t(R.string.search_hint)
            BasicTextField(
                query, { query = it }, Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp).focusRequester(focus).semantics { contentDescription = hint },
                textStyle = Body.copy(color = tones.ink), singleLine = true, cursorBrush = SolidColor(tones.accent),
                decorationBox = { field ->
                    Row(Modifier.heightIn(min = 52.dp).clip(RoundedCornerShape(14.dp)).background(tones.raised).padding(horizontal = 14.dp), Arrangement.spacedBy(10.dp), Alignment.CenterVertically) {
                        Glyph(R.drawable.ic_search, color = tones.soft)
                        Box(Modifier.weight(1f)) { if (query.isEmpty()) Txt(hint, color = tones.soft, lines = 1); field() }
                        if (query.isNotEmpty()) IconAction(R.drawable.ic_close, t(R.string.close), size = 18.dp) { query = "" }
                    }
                },
            )
        }
        if (query.isNotBlank() && found.isEmpty()) item { Txt(t(R.string.no_results, query.trim()), Modifier.padding(20.dp), color = tones.soft) }
        items(found) { f ->
            when (f) {
                is Found.OfSurah -> SurahRow(Quran.surah(f.surah)) { go("surah/${f.surah}") }
                is Found.OfReciter -> ReciterRow(f.reciter, f.reciter.narrations.first().label(arabic)) { go("reciter/${f.reciter.id}") }
                is Found.OfVerse -> SurahRow(Quran.surah(f.verse.surah), f.name ?: t(R.string.verse_n, f.verse.ayah)) { go("surah/${f.verse.surah}?ayah=${f.verse.ayah}") }
                is Found.Recording -> ReciterRow(f.reciter, t(R.string.surah_name, Quran.surah(f.surah).name(arabic))) { go("surah/${f.surah}?n=${f.narration}") }
            }
        }
    }
}
