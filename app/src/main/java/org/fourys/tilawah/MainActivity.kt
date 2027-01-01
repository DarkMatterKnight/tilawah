package org.fourys.tilawah

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import kotlinx.coroutines.flow.MutableStateFlow
import org.fourys.tilawah.ui.Root
import org.fourys.tilawah.ui.TilawahTheme

class MainActivity : AppCompatActivity() {
    /** Where a link, notification or widget asks to go. */
    private val asked = MutableStateFlow<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) handle(intent)
        setContent { TilawahTheme { Root(asked) } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    private fun handle(intent: Intent) {
        asked.value = if (intent.getBooleanExtra("player", false)) "player" else intent.data?.let(::routeFor)
    }
}

/** An address on the website as a screen in the app. Anything unknown opens the front page. */
fun routeFor(link: Uri): String? {
    val path = link.pathSegments.dropWhile { it == "ar" }
    val number = path.getOrNull(1)?.toIntOrNull() ?: 0
    return when (path.firstOrNull()) {
        "surah" -> if (number in 1..114) {
            val ayah = Regex("v(\\d{1,3})").matchEntire(link.fragment.orEmpty())?.groupValues?.get(1)
            "surah/$number?" + listOfNotNull(link.getQueryParameter("n")?.toIntOrNull()?.let { "n=$it" }, ayah?.let { "ayah=$it" }).joinToString("&")
        } else null
        "page" -> if (number in 1..604) "page/$number" else null
        "juz" -> if (number in 1..30) "page/${org.fourys.tilawah.data.Quran.juzPages(number).first}" else null
        "reciter" -> if (org.fourys.tilawah.data.Reciters.reciter(number) != null) "reciter/$number" else null
        "memorise" -> org.fourys.tilawah.player.Plan.read(link)?.let { "memorise?link=${Uri.encode(link.toString())}" } ?: if (number in 1..114) "surah/$number" else null
        "khatam", "learn" -> path.first()
        else -> null
    }
}
