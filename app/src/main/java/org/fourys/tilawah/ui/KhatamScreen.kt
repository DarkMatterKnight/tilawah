package org.fourys.tilawah.ui

import android.Manifest
import android.content.Intent
import android.os.Build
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
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Switch
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.KhatamPlan
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.count
import org.fourys.tilawah.data.has
import org.fourys.tilawah.system.Reminder
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

private val PACES = listOf(7, 10, 15, 30, 60, 90)

@Composable
fun KhatamScreen(go: (String) -> Unit, pad: PaddingValues) {
    val day = today()
    val now = day.toEpochDay()
    val state by Store.khatam.flow.collectAsStateWithLifecycle()
    val plan = state.plan
    Column(Modifier.verticalScroll(rememberScrollState()).padding(pad).padding(horizontal = 20.dp)) {
        Txt(t(R.string.khatam_intro), Modifier.padding(bottom = 22.dp), color = tones.soft)
        MushafEdge(state.pages, Modifier.height(176.dp))
        Txt(t(R.string.pages_read, state.pages.count()), Modifier.padding(top = 4.dp), Strong)
        if (state.finished > 0) Txt(count(R.plurals.n_finished, state.finished), style = Small, color = tones.soft)
        Spacer(Modifier.height(26.dp))
        val part = state.today
        when {
            part != null -> TodayPanel(part, day, go)
            plan != null && plan.start > now -> Txt(t(R.string.starts_in, count(R.plurals.n_days, (plan.start - now).toInt())), Modifier.fillMaxWidth().raised().padding(20.dp), Heading)
            plan == null -> Setup(day)
        }
        if (plan != null) ReminderSetting(Modifier.padding(top = 28.dp))
        Txt(t(R.string.all_juz), Modifier.padding(top = 32.dp, bottom = 12.dp), Heading)
        for (row in (1..30).chunked(5)) Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), Arrangement.spacedBy(8.dp)) {
            for (j in row) {
                val pages = Quran.juzPages(j)
                val done = pages.count { state.pages.has(it) }
                val label = t(R.string.juz_n, j) + (if (arabic) "، " else ", ") + t(R.string.juz_pages, done, pages.count())
                Box(Modifier.weight(1f).height(56.dp).clip(RoundedCornerShape(8.dp)).background(tones.raised).clickable { go("page/${pages.first}") }.semantics { contentDescription = label }, Alignment.Center) {
                    val colour = Palettes.of(Quran.firstOn(pages.first).surah)
                    Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().fillMaxHeight(done / pages.count().toFloat()).background(if (tones.dark) colour.dark[1] else colour.light[1]))
                    Txt(n(j), style = Strong)
                }
            }
        }
        Txt(t(R.string.khatam_hint), Modifier.padding(top = 6.dp), Small, tones.soft)
        var asking by remember { mutableStateOf(false) }
        if (plan != null || state.pages.isNotEmpty()) Row(Modifier.padding(vertical = 28.dp), Arrangement.spacedBy(10.dp)) {
            if (plan != null) Action(t(R.string.stop_plan), kind = Kind.Quiet) { Store.khatam.update { it.copy(plan = null, today = null) } }
            Action(t(R.string.start_over), kind = Kind.Quiet) { asking = true }
        }
        if (asking) Ask(t(R.string.start_over_ask), t(R.string.start_over), { asking = false }) {
            Store.khatam.update { it.copy(pages = emptyList(), heard = emptySet(), today = null) }
            Store.khatam.update { Khatam.onDay(it, now) }
        }
        Spacer(Modifier.height(12.dp))
    }
}

@Composable
fun Ask(text: String, yes: String, close: () -> Unit, action: () -> Unit) = AlertDialog(
    onDismissRequest = close, containerColor = tones.raised, text = { Txt(text) },
    confirmButton = { TextButton({ close(); action() }) { Txt(yes, style = Strong, color = tones.accent) } },
    dismissButton = { TextButton(close) { Txt(t(R.string.cancel), style = Strong) } },
)

@Composable
fun Modifier.raised() = clip(RoundedCornerShape(16.dp)).background(tones.raised)

@Composable
private fun Setup(day: LocalDate) {
    val now = day.toEpochDay()
    val pages = Store.khatam.value.pages
    val ramadan = remember(now) { Khatam.ramadan(day) }
    val near = ramadan.start - now <= 60
    // 0 is Ramadan and -1 is a number of one's own.
    var choice by remember { mutableIntStateOf(if (near) 0 else 30) }
    var other by remember { mutableIntStateOf(40) }
    fun planFor(c: Int) = when (c) { 0 -> ramadan; -1 -> KhatamPlan(now, other); else -> KhatamPlan(now, c) }
    @Composable fun size(p: KhatamPlan) = t(R.string.per_day, count(R.plurals.n_pages, Khatam.portion(p, pages, maxOf(now, p.start))?.let { it.to - it.from + 1 } ?: 0))
    Txt(t(R.string.choose_time), Modifier.padding(bottom = 12.dp), Heading)
    val choices = (if (near) listOf(0) else emptyList()) + PACES
    for (row in choices.chunked(2)) Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), Arrangement.spacedBy(8.dp)) {
        for (c in row) Choice(if (c == 0) t(R.string.in_ramadan) else count(R.plurals.n_days, c), choice == c, Modifier.weight(1f), size(planFor(c))) { choice = c }
        if (row.size == 1) Choice(count(R.plurals.n_days, other), choice == -1, Modifier.weight(1f), size(planFor(-1))) { choice = -1 }
    }
    if (choices.size % 2 == 0) Choice(count(R.plurals.n_days, other), choice == -1, Modifier.fillMaxWidth(), size(planFor(-1))) { choice = -1 }
    if (choice == -1) Stepper(t(R.string.choose_time), other, 3..365) { other = it }
    if (choice == 0 && ramadan.start > now) {
        val date = LocalDate.ofEpochDay(ramadan.start).format(DateTimeFormatter.ofPattern("d MMMM", if (arabic) Locale.forLanguageTag("ar-EG") else Locale.ENGLISH))
        Txt(t(R.string.moon_note, date), Modifier.padding(top = 8.dp), Small, tones.soft)
    }
    Action(t(R.string.start_khatam), Modifier.padding(top = 18.dp).fillMaxWidth(), R.drawable.ic_play) {
        Store.khatam.update { Khatam.onDay(it.copy(plan = planFor(choice), today = null), now) }
    }
}

@Composable
private fun ReminderSetting(modifier: Modifier) {
    val context = LocalContext.current
    val minutes = Store.khatam.flow.collectAsStateWithLifecycle().value.reminder
    var choosing by remember { mutableStateOf(false) }
    var blocked by remember { mutableStateOf(false) }
    fun set(value: Int?) {
        Store.khatam.update { it.copy(reminder = value) }
        Reminder.schedule(context)
    }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> if (ok) choosing = true else blocked = true }
    fun turnOn() {
        when {
            NotificationManagerCompat.from(context).areNotificationsEnabled() -> choosing = true
            Build.VERSION.SDK_INT >= 33 -> ask.launch(Manifest.permission.POST_NOTIFICATIONS)
            else -> blocked = true
        }
    }
    Row(modifier.fillMaxWidth().heightIn(min = 56.dp).clickable { if (minutes == null) turnOn() else choosing = true }, Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
        Glyph(R.drawable.ic_bell)
        Column(Modifier.weight(1f)) {
            Txt(t(R.string.reminder), style = Strong)
            Txt(if (minutes == null) t(R.string.reminder_hint) else t(R.string.reminder_at, "%d:%02d".format(Locale.ROOT, minutes / 60, minutes % 60)), style = Small, color = tones.soft)
        }
        Switch(minutes != null, { if (it) turnOn() else set(null) })
    }
    if (blocked) Row(verticalAlignment = Alignment.CenterVertically) {
        Txt(t(R.string.reminder_blocked), Modifier.weight(1f), Small)
        LinkText(t(R.string.open_settings)) {
            context.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
        }
    }
    if (choosing) {
        val time = rememberTimePickerState((minutes ?: 1230) / 60, (minutes ?: 1230) % 60, true)
        AlertDialog(
            onDismissRequest = { choosing = false }, containerColor = tones.raised, text = { TimePicker(time) },
            confirmButton = { TextButton({ choosing = false; set(time.hour * 60 + time.minute) }) { Txt(t(R.string.start), style = Strong, color = tones.accent) } },
            dismissButton = { TextButton({ choosing = false }) { Txt(t(R.string.cancel), style = Strong) } },
        )
    }
}
