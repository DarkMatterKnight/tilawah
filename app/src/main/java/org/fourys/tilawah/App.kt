package org.fourys.tilawah

import android.app.Application
import android.content.Context
import android.content.res.Configuration
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.launch
import org.fourys.tilawah.data.PageFonts
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.Timings
import org.fourys.tilawah.player.Downloads
import org.fourys.tilawah.player.Engine
import org.fourys.tilawah.system.updateWidget

class App : Application() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    override fun onCreate() {
        super.onCreate()
        Quran.open(assets)
        Store.open(this)
        Timings.open(filesDir)
        PageFonts.open(filesDir)
        Downloads.open(this)
        Engine.open(this)
        scope.launch { Store.khatam.flow.drop(1).collect { updateWidget(this@App) } }
    }
}

/** Services and notifications speak the language chosen in the app, not the phone's. */
fun Context.inAppLanguage(): Context = ContextCompat.getContextForLanguage(this)
