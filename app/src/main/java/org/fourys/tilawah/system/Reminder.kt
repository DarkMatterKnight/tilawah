package org.fourys.tilawah.system

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import org.fourys.tilawah.MainActivity
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.has
import org.fourys.tilawah.inAppLanguage
import org.fourys.tilawah.ui.digits
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZonedDateTime

/** One quiet notification a day, and none on a day that is already finished. */
object Reminder {
    private const val CHANNEL = "daily"

    private fun intent(context: Context) =
        PendingIntent.getBroadcast(context, 1, Intent(context, ReminderReceiver::class.java).setAction("remind"), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    fun next(now: ZonedDateTime, minutes: Int): ZonedDateTime {
        val at = now.with(LocalTime.of(minutes / 60, minutes % 60))
        return if (at > now) at else at.plusDays(1)
    }

    /** A few minutes' precision is enough, so no special alarm permission is asked for. */
    fun schedule(context: Context) {
        val alarms = context.getSystemService(AlarmManager::class.java)
        val minutes = Store.khatam.value.reminder
        if (minutes == null) alarms.cancel(intent(context))
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next(ZonedDateTime.now(), minutes).toInstant().toEpochMilli(), intent(context))
    }

    fun show(base: Context) {
        val context = base.inAppLanguage()
        val day = LocalDate.now().toEpochDay()
        Store.khatam.update { Khatam.onDay(it, day) }
        val state = Store.khatam.value
        val part = state.today ?: return
        if (part.pages.all { state.pages.has(it) }) return
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && android.os.Build.VERSION.SDK_INT >= 33) return
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(NotificationChannel(CHANNEL, context.getString(R.string.reminder), NotificationManager.IMPORTANCE_DEFAULT))
        val page = part.pages.first { !state.pages.has(it) }
        val open = PendingIntent.getActivity(
            context, 2,
            Intent(Intent.ACTION_VIEW, Uri.parse("https://quran.4ys.org/page/$page"), context, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        manager.notify(
            1,
            NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_mark)
                .setColor(0xFFD43A2C.toInt())
                .setContentTitle(context.getString(R.string.todays_part))
                .setContentText(partName(context, part.from, part.to))
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setContentIntent(open)
                .setAutoCancel(true)
                .build(),
        )
    }
}

fun partName(context: Context, from: Int, to: Int): String {
    val ar = context.resources.configuration.locales[0].language == "ar"
    return (if (from == to) context.getString(R.string.page_n, "$from") else context.getString(R.string.pages_from_to, "$from", "$to")).digits(ar)
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == "remind") Reminder.show(context)
        // Android forgets alarms after a restart, an update or a change of clock.
        Reminder.schedule(context)
    }
}
