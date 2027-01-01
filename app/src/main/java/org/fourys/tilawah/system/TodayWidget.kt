package org.fourys.tilawah.system

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import org.fourys.tilawah.MainActivity
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.PAGES
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.count
import org.fourys.tilawah.data.has
import org.fourys.tilawah.inAppLanguage
import org.fourys.tilawah.ui.digits
import java.time.LocalDate

/** Today's part on the home screen. One touch opens the page to go on from. */
class TodayWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val day = LocalDate.now().toEpochDay()
        Store.khatam.update { Khatam.onDay(it, day) }
        provideContent { Content(context.inAppLanguage()) }
    }

    @Composable
    fun Content(context: Context) {
        val state = Store.khatam.value
        val ar = context.resources.configuration.locales[0].language == "ar"
        val part = state.today
        val next = part?.pages?.firstOrNull { !state.pages.has(it) }
        val white = ColorProvider(Color.White)
        val title = context.getString(if (part == null) R.string.khatam_title else R.string.todays_part)
        val line = when {
            part == null -> context.getString(R.string.khatam_invite)
            next == null -> context.getString(R.string.part_finished)
            else -> partName(context, part.from, part.to)
        }
        val path = if (next != null) "page/$next" else "khatam"
        Column(
            modifier = GlanceModifier.fillMaxSize().background(Color(0xFF1A2468)).cornerRadius(24.dp).padding(18.dp)
                .clickable(actionStartActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://quran.4ys.org/$path"), context, MainActivity::class.java))),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(title, GlanceModifier.defaultWeight(), TextStyle(white, 18.sp, FontWeight.Medium))
                Spacer(GlanceModifier.width(8.dp))
                Image(ImageProvider(if (part != null && next == null) R.drawable.ic_check else R.drawable.ic_mark), null, GlanceModifier.size(24.dp), colorFilter = ColorFilter.tint(white))
            }
            Spacer(GlanceModifier.height(4.dp))
            Text(line.digits(ar), style = TextStyle(ColorProvider(Color(0xFFD5DAFF)), 14.sp), maxLines = 2)
            Spacer(GlanceModifier.height(12.dp))
            LinearProgressIndicator(state.pages.count() / PAGES.toFloat(), GlanceModifier.fillMaxWidth().height(6.dp), ColorProvider(Color(0xFFAEB8FF)), ColorProvider(Color(0x33FFFFFF)))
        }
    }
}

class TodayWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget = TodayWidget()
}

suspend fun updateWidget(context: Context) = runCatching { TodayWidget().updateAll(context) }
