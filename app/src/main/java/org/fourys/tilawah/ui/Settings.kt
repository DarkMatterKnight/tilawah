package org.fourys.tilawah.ui

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.net.Uri
import android.telephony.TelephonyManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatDelegate
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat
import androidx.core.os.LocaleListCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import org.fourys.tilawah.BuildConfig
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Look
import org.fourys.tilawah.data.Method
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.prayerTimes
import java.util.Locale
import kotlin.coroutines.resume

@Composable
fun SettingsScreen(go: (String) -> Unit, pad: PaddingValues) {
    val s by Store.settings.flow.collectAsStateWithLifecycle()
    var choosing by remember { mutableStateOf(false) }
    Column(Modifier.verticalScroll(rememberScrollState()).padding(pad).padding(horizontal = 20.dp)) {
        Txt(t(R.string.language), Modifier.padding(bottom = 10.dp), Heading)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            for ((tag, name) in listOf("ar" to "العربية", "en" to "English")) Choice(name, arabic == (tag == "ar"), Modifier.weight(1f)) {
                AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(tag))
            }
        }
        Txt(t(R.string.look), Modifier.padding(top = 26.dp, bottom = 10.dp), Heading)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            for ((look, name) in listOf(Look.System to R.string.look_system, Look.Light to R.string.look_light, Look.Dark to R.string.look_dark))
                Choice(t(name), s.look == look, Modifier.weight(1f)) { Store.settings.update { it.copy(look = look) } }
        }
        Txt(t(R.string.text_size), Modifier.padding(top = 26.dp), Heading)
        Txt(Quran.text(1).arabic[1], Modifier.fillMaxWidth().padding(vertical = 6.dp), verseStyle(26.sp * s.textSize), align = TextAlign.Center)
        Slider(s.textSize, { v -> Store.settings.update { it.copy(textSize = v) } }, valueRange = 0.8f..1.8f, steps = 9)
        if (!arabic) Row(Modifier.fillMaxWidth().heightIn(min = 56.dp), verticalAlignment = Alignment.CenterVertically) {
            Txt(t(R.string.translation), Modifier.weight(1f), Strong)
            Switch(s.translation, { v -> Store.settings.update { it.copy(translation = v) } })
        }
        Txt(t(R.string.preferred_reciter), Modifier.padding(top = 20.dp, bottom = 10.dp), Heading)
        val (reciter, recording) = Reciters.find(s.narration) ?: Reciters.find(org.fourys.tilawah.data.ALAFASY)!!
        Choice(reciter.name(arabic), false, Modifier.fillMaxWidth(), recording.label(arabic)) { choosing = true }
        Spacer(Modifier.height(26.dp))
        Action(t(R.string.prayer_times), Modifier.fillMaxWidth(), R.drawable.ic_timer, Kind.Quiet) { go("prayer") }
        Spacer(Modifier.height(10.dp))
        Action(t(R.string.about), Modifier.fillMaxWidth(), R.drawable.ic_page, Kind.Quiet) { go("about") }
        Txt(n(BuildConfig.VERSION_NAME), Modifier.fillMaxWidth().padding(vertical = 24.dp), Small, tones.soft, TextAlign.Center)
    }
    if (choosing) ReciterSheet(1, s.narration, { choosing = false }) { id -> Store.settings.update { it.copy(narration = id) } }
}

@Composable
fun AboutScreen(pad: PaddingValues) {
    val context = LocalContext.current
    fun open(url: String) = runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
    Column(Modifier.verticalScroll(rememberScrollState()).padding(pad).padding(horizontal = 20.dp), Arrangement.spacedBy(12.dp)) {
        Txt(t(R.string.about_text))
        for ((text, url) in listOf(
            R.string.src_text to "https://tanzil.net", R.string.src_translation to "https://tanzil.net/trans/",
            R.string.src_audio to "https://www.mp3quran.net", R.string.src_pages to "https://quran.foundation",
            R.string.privacy to "https://quran.4ys.org/privacy", R.string.source_code to "https://github.com/DarkMatterKnight/tilawah/tree/android",
        )) Action(t(text), Modifier.fillMaxWidth(), kind = Kind.Quiet) { open(url) }
        Txt(t(R.string.src_photos), Modifier.padding(top = 12.dp), Strong)
        for (p in Quran.photos.values) Txt("${Reciters.reciter(Reciters.find(p.id)?.first?.id ?: p.id)?.name(arabic) ?: ""}: ${p.author}, ${p.license}", style = Small, color = tones.soft)
        Spacer(Modifier.height(20.dp))
    }
}

private val NAMES = listOf(R.string.fajr, R.string.dhuhr, R.string.asr, R.string.maghrib, R.string.isha)

@Composable
fun PrayerScreen(pad: PaddingValues) {
    val context = LocalContext.current
    val s by Store.settings.flow.collectAsStateWithLifecycle()
    val day = today()
    val scope = rememberCoroutineScope()
    var failed by remember { mutableStateOf(false) }
    var choosing by remember { mutableStateOf(false) }
    val country = remember { context.getSystemService(TelephonyManager::class.java)?.networkCountryIso?.ifEmpty { null } ?: Locale.getDefault().country }
    val method = Method.of(s.method, country)
    fun find() = scope.launch {
        failed = false
        val here = withTimeoutOrNull(20_000) { locate(context) }
        // Two decimals are about a kilometre: enough for prayer times, and no more is kept.
        if (here == null) failed = true else Store.settings.update { it.copy(latitude = Math.round(here.latitude * 100) / 100.0, longitude = Math.round(here.longitude * 100) / 100.0) }
    }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> if (ok) find() else failed = true }
    fun locateNow() {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) find() else ask.launch(Manifest.permission.ACCESS_COARSE_LOCATION)
    }
    Column(Modifier.verticalScroll(rememberScrollState()).padding(pad).padding(horizontal = 20.dp)) {
        val lat = s.latitude
        val lon = s.longitude
        if (lat != null && lon != null) {
            val times = remember(lat, lon, day, method) { prayerTimes(lat, lon, day, method) }
            times.forEachIndexed { i, at ->
                Row(Modifier.fillMaxWidth().heightIn(min = 60.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
                    Txt(t(NAMES[i]), style = Strong.copy(fontSize = 18.sp))
                    Txt(n("%d:%02d".format(Locale.ROOT, at.hour, at.minute)), style = Strong.copy(fontSize = 18.sp))
                }
                Line()
            }
            Txt(t(R.string.prayer_note), Modifier.padding(vertical = 14.dp), Small, tones.soft)
            Txt(t(R.string.method), Modifier.padding(bottom = 8.dp), Heading)
            Choice(method.label(arabic), false, Modifier.fillMaxWidth()) { choosing = true }
            Spacer(Modifier.height(14.dp))
        } else Txt(t(R.string.prayer_ask), Modifier.padding(bottom = 16.dp))
        Action(t(R.string.use_location), Modifier.fillMaxWidth(), R.drawable.ic_place, if (lat == null) Kind.Main else Kind.Quiet) { locateNow() }
        if (failed) Txt(t(R.string.location_failed), Modifier.padding(top = 12.dp), Small)
    }
    if (choosing) Sheet({ choosing = false }) {
        for (m in Method.entries) Entry(onClick = { Store.settings.update { it.copy(method = m.name) }; choosing = false }) {
            Txt(m.label(arabic), Modifier.weight(1f))
            if (m == method) Glyph(R.drawable.ic_check, color = tones.accent)
        }
    }
}

@SuppressLint("MissingPermission")
private suspend fun locate(context: Context): Location? {
    val manager = context.getSystemService(LocationManager::class.java)
    val provider = listOf(LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER, LocationManager.PASSIVE_PROVIDER).firstOrNull { it in manager.allProviders && manager.isProviderEnabled(it) } ?: return null
    manager.allProviders.mapNotNull { runCatching { manager.getLastKnownLocation(it) }.getOrNull() }.maxByOrNull { it.time }?.let { return it }
    return suspendCancellableCoroutine { next ->
        LocationManagerCompat.getCurrentLocation(manager, provider, null as android.os.CancellationSignal?, ContextCompat.getMainExecutor(context)) { if (next.isActive) next.resume(it) }
    }
}
