package org.fourys.tilawah.ui

import android.net.Uri
import androidx.activity.compose.LocalActivity
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.selectable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import kotlinx.coroutines.flow.MutableStateFlow
import org.fourys.tilawah.R
import org.fourys.tilawah.player.Engine
import org.fourys.tilawah.player.Plan

private class Tab(val route: String, val title: Int, val icon: Int)

private val TABS = listOf(
    Tab("home", R.string.home, R.drawable.ic_home), Tab("surahs", R.string.surahs, R.drawable.ic_book),
    Tab("learn", R.string.learn, R.drawable.ic_teach), Tab("reciters", R.string.reciters, R.drawable.ic_person), Tab("library", R.string.library, R.drawable.ic_library),
)

@Composable
fun Root(asked: MutableStateFlow<String?>) {
    val nav = rememberNavController()
    val now by Engine.now.collectAsStateWithLifecycle()
    val entry by nav.currentBackStackEntryAsState()
    val route = entry?.destination?.route.orEmpty().substringBefore('?').substringBefore('/')
    var full by rememberSaveable { mutableStateOf(false) }
    var night by rememberSaveable { mutableStateOf(false) }
    val request by asked.collectAsStateWithLifecycle()
    val go: (String) -> Unit = { to ->
        if (TABS.any { it.route == to }) nav.navigate(to) { popUpTo(nav.graph.findStartDestination().id) { saveState = true }; launchSingleTop = true; restoreState = true }
        else nav.navigate(to) { launchSingleTop = true }
    }
    LaunchedEffect(request) {
        request?.let { if (it == "player") full = true else { full = false; go(it) } }
        asked.value = null
    }

    // The bars' icons follow the colours chosen in the app.
    val window = LocalActivity.current?.window
    val dark = tones.dark
    LaunchedEffect(dark, full, night, window) {
        window?.let { WindowCompat.getInsetsController(it, it.decorView) }?.let { it.isAppearanceLightStatusBars = !dark && !night; it.isAppearanceLightNavigationBars = !dark && !night }
    }

    val wide = LocalConfiguration.current.screenWidthDp >= 700
    Box(Modifier.fillMaxSize().background(tones.page)) {
        Row(Modifier.fillMaxSize()) {
            if (wide) Column(Modifier.fillMaxHeight().width(200.dp).statusBarsPadding().navigationBarsPadding().padding(12.dp), Arrangement.spacedBy(4.dp)) {
                Txt(t(R.string.app_name), Modifier.padding(12.dp), Heading)
                for (tab in TABS) TabButton(tab, route == tab.route, true) { go(tab.route) }
            }
            // A surah's cover reaches up behind the clock; everything else stays below it.
            Column(Modifier.weight(1f).then(if (route == "surah") Modifier else Modifier.statusBarsPadding())) {
                var page by remember { mutableStateOf("") }
                if (route in TITLES || route == "page") Bar(if (route == "page") page else t(TITLES.getValue(route)), if (TABS.any { it.route == route }) null else ({ nav.popBackStack() }), go)
                Box(Modifier.weight(1f), Alignment.TopCenter) {
                    NavHost(nav, "home", Modifier.fillMaxSize().widthIn(max = 760.dp), enterTransition = { fadeIn(tween(180)) }, exitTransition = { fadeOut(tween(120)) }) {
                        val pad = PaddingValues(bottom = 16.dp)
                        val number = listOf(navArgument("id") { type = NavType.IntType })
                        composable("home") { Home(go, pad) }
                        composable("surahs") { Surahs(go, pad) }
                        composable("reciters") { RecitersScreen(go, pad) }
                        composable("library") { Library(go, pad) }
                        composable("learn") { Learn(go, pad) }
                        composable("hifz") { HifzPicker(pad) }
                        composable("recordings") { Recordings(pad) }
                        composable("students") { Students(go, pad) }
                        composable("student/{id}", listOf(navArgument("id") { type = NavType.LongType })) { StudentScreen(it.arguments!!.getLong("id"), go, { nav.popBackStack() }, pad) }
                        val part = listOf("surah", "from", "to").map { navArgument(it) { type = NavType.IntType } }
                        composable("test/{surah}/{from}/{to}?page={page}", part + navArgument("page") { type = NavType.IntType; defaultValue = 0 }) {
                            val a = it.arguments!!
                            TestScreen(a.getInt("surah"), a.getInt("from"), a.getInt("to"), a.getInt("page"), { nav.popBackStack() }, go, pad)
                        }
                        composable("hear/{id}/{surah}/{from}/{to}", part + navArgument("id") { type = NavType.LongType }) {
                            val a = it.arguments!!
                            HearScreen(a.getLong("id"), a.getInt("surah"), a.getInt("from"), a.getInt("to"), { nav.popBackStack() }, pad)
                        }
                        composable("search") { Search(go, pad) }
                        composable("settings") { SettingsScreen(go, pad) }
                        composable("khatam") { KhatamScreen(go, pad) }
                        composable("prayer") { PrayerScreen(pad) }
                        composable("about") { AboutScreen(pad) }
                        composable("reciter/{id}", number) { ReciterScreen(it.arguments!!.getInt("id"), go, pad) }
                        composable("page/{id}", number) { Mushaf(it.arguments!!.getInt("id"), go, { title -> page = title }, PaddingValues(0.dp)) }
                        composable("surah/{id}?n={n}&ayah={ayah}", number + listOf("n", "ayah").map { navArgument(it) { type = NavType.IntType; defaultValue = 0 } }) {
                            val a = it.arguments!!
                            SurahScreen(a.getInt("id"), a.getInt("n").takeIf { n -> n > 0 }, a.getInt("ayah"), { if (!nav.popBackStack()) go("home") }, go, pad)
                        }
                        composable("memorise?link={link}", listOf(navArgument("link") { type = NavType.StringType })) { e ->
                            Plan.read(Uri.parse(e.arguments!!.getString("link")))?.let { (plan, narration) -> MemoriseScreen(plan, narration, go, pad) }
                        }
                    }
                }
                AnimatedVisibility(now.surah > 0) { if (now.surah > 0) MiniPlayer(now) { full = true } }
                // Reading a page, testing oneself and hearing a student get the whole screen.
                if (!wide && route !in setOf("page", "test", "hear")) Column(Modifier.background(tones.page)) {
                    Line()
                    Row(Modifier.fillMaxWidth().navigationBarsPadding()) { for (tab in TABS) TabButton(tab, route == tab.route, false, Modifier.weight(1f)) { go(tab.route) } }
                } else Spacer(Modifier.navigationBarsPadding())
            }
        }
        AnimatedVisibility(full && now.surah > 0, enter = slideInVertically(tween(320, easing = FastOutSlowInEasing)) { it }, exit = slideOutVertically(tween(240)) { it } + fadeOut(tween(240))) {
            if (now.surah > 0) FullPlayer(now, { full = false }, go) { night = true }
        }
        AnimatedVisibility(night, enter = fadeIn(tween(600)), exit = fadeOut()) { NightScreen(now) { night = false } }
        if (now.khatams > 0) {
            var seen by rememberSaveable { mutableStateOf(0) }
            if (now.khatams > seen) Ask(t(R.string.khatam_done), t(R.string.close), { seen = now.khatams }) { }
        }
    }
}

private val TITLES = mapOf(
    "surahs" to R.string.surahs, "reciters" to R.string.reciters, "library" to R.string.library, "search" to R.string.search, "settings" to R.string.settings,
    "learn" to R.string.learn, "hifz" to R.string.my_hifz, "recordings" to R.string.my_recordings, "students" to R.string.notebook, "student" to R.string.notebook, "test" to R.string.test_self, "hear" to R.string.hear_student,
    "khatam" to R.string.khatam_title, "prayer" to R.string.prayer_times, "about" to R.string.about, "memorise" to R.string.memorise,
)

@Composable
private fun Bar(title: String, back: (() -> Unit)?, go: (String) -> Unit) = Row(Modifier.fillMaxWidth().heightIn(min = 60.dp).padding(start = if (back == null) 20.dp else 4.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
    if (back != null) IconAction(R.drawable.ic_back, t(R.string.back), onClick = back)
    Txt(title, Modifier.weight(1f).semantics { heading() }, if (back == null) Title else Heading, lines = 1)
    if (back == null) IconAction(R.drawable.ic_search, t(R.string.search)) { go("search") }
}

@Composable
private fun TabButton(tab: Tab, chosen: Boolean, wide: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val colour = if (chosen) tones.accent else tones.soft
    val base = modifier.selectable(chosen, role = Role.Tab, onClick = onClick)
    if (wide) Row(base.fillMaxWidth().heightIn(min = 48.dp).padding(horizontal = 12.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) { Glyph(tab.icon, color = colour); Txt(t(tab.title), color = colour) }
    else Column(base.heightIn(min = 60.dp).padding(top = 8.dp, bottom = 6.dp), Arrangement.Center, Alignment.CenterHorizontally) { Glyph(tab.icon, color = colour); Txt(t(tab.title), style = type(tabText()), color = colour, lines = 1) }
}

/** Five names must fit side by side, so these grow with the phone's text size only a little. */
@Composable
private fun tabText() = with(androidx.compose.ui.platform.LocalDensity.current) { minOf(12.sp.toPx(), 13.5.dp.toPx()).toSp() }
