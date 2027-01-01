package org.fourys.tilawah.ui

import androidx.annotation.PluralsRes
import androidx.annotation.StringRes
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Look
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Store

val Readex = FontFamily(Font(R.font.readex_regular), Font(R.font.readex_medium, FontWeight.Medium), Font(R.font.readex_semibold, FontWeight.SemiBold))
val Amiri = FontFamily(Font(R.font.amiri_quran))

/** The same colours as the website. */
@Immutable
data class Tones(
    val dark: Boolean,
    val page: Color,
    val raised: Color,
    val pressed: Color,
    val line: Color,
    val ink: Color,
    val soft: Color,
    val accent: Color,
    val onAccent: Color,
    val tint: Color,
)

private val Light = Tones(false, Color(0xFFFBFBFC), Color(0xFFF1F1F4), Color(0xFFE5E5EA), Color(0xFFE2E2E8), Color(0xFF17171C), Color(0xFF5A5A66), Color(0xFF2F3FB8), Color.White, Color(0xFFE3E6FF))
private val Dark = Tones(true, Color(0xFF0D0D10), Color(0xFF1A1A1F), Color(0xFF27272E), Color(0xFF2A2A32), Color(0xFFF1F1F4), Color(0xFFA9A9B6), Color(0xFFAEB8FF), Color(0xFF0D1233), Color(0xFF1C2350))

val LocalTones = compositionLocalOf { Light }
val tones: Tones @Composable @ReadOnlyComposable get() = LocalTones.current

/** A surah's own colours. */
@Immutable
data class Palette(val dark: List<Color>, val light: List<Color>, val ink: Color, val accent: Color, val glow: Color) {
    fun strong(isDark: Boolean) = if (isDark) glow else accent
    fun onCover(isDark: Boolean) = if (isDark) Color.White else ink
    fun banner(isDark: Boolean) = androidx.compose.ui.graphics.Brush.horizontalGradient(if (isDark) listOf(dark[1], dark[3], dark[1]) else listOf(light[1], light[2], light[1]))
}

object Palettes {
    private fun colour(hex: String) = Color(android.graphics.Color.parseColor(hex))
    private val all by lazy {
        Json.parseToJsonElement(Quran.asset("palettes.json")).jsonObject.mapValues { (_, v) ->
            val o = v.jsonObject
            fun list(key: String) = o.getValue(key).jsonArray.map { colour(it.jsonPrimitive.content) }
            fun one(key: String) = colour(o.getValue(key).jsonPrimitive.content)
            Palette(list("dark"), list("light"), one("ink"), one("accent"), one("glow"))
        }
    }

    fun of(surah: Int) = all.getValue(Quran.surah(surah).palette)
    fun ofReciter(id: Int) = all.values.elementAt(id * 5 % all.size)
}

@Composable
fun TilawahTheme(content: @Composable () -> Unit) {
    val settings by Store.settings.flow.collectAsStateWithLifecycle()
    val dark = when (settings.look) {
        Look.System -> isSystemInDarkTheme()
        Look.Light -> false
        Look.Dark -> true
    }
    val t = if (dark) Dark else Light
    val scheme = remember(dark) {
        (if (dark) darkColorScheme() else lightColorScheme()).copy(
            primary = t.accent, onPrimary = t.onAccent, secondaryContainer = t.tint, onSecondaryContainer = t.ink,
            background = t.page, onBackground = t.ink, surface = t.page, onSurface = t.ink, onSurfaceVariant = t.soft,
            surfaceContainer = t.raised, surfaceContainerLow = t.page, surfaceContainerHigh = t.raised, surfaceContainerHighest = t.pressed,
            outline = t.soft, outlineVariant = t.line,
        )
    }
    CompositionLocalProvider(LocalTones provides t) { MaterialTheme(scheme, content = content) }
}

fun type(size: TextUnit, weight: FontWeight = FontWeight.Normal, line: TextUnit = 1.45.em) = TextStyle(
    fontFamily = Readex, fontSize = size, fontWeight = weight, lineHeight = line, lineBreak = LineBreak.Paragraph,
)

val Title = type(28.sp, FontWeight.SemiBold, 1.3.em).copy(lineBreak = LineBreak.Heading)
val Heading = type(20.sp, FontWeight.SemiBold, 1.35.em).copy(lineBreak = LineBreak.Heading)
val Strong = type(16.sp, FontWeight.Medium)
val Body = type(16.sp)
val Small = type(14.sp)

fun verseStyle(size: TextUnit) = TextStyle(
    fontFamily = Amiri, fontSize = size, lineHeight = 2.15.em, textDirection = TextDirection.Rtl,
    platformStyle = PlatformTextStyle(includeFontPadding = false),
    lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None),
)

// ── words and numbers ──────────────────────────────────────────────────────

val arabic: Boolean @Composable @ReadOnlyComposable get() = LocalConfiguration.current.locales[0].language == "ar"

/** Arabic text uses Arabic numerals throughout. */
fun String.digits(ar: Boolean) = if (ar) map { if (it in '0'..'9') '٠' + (it - '0') else it }.joinToString("") else this

@Composable fun t(@StringRes id: Int, vararg args: Any) = stringResource(id, *args.map { it.toString() }.toTypedArray()).digits(arabic)
@Composable fun count(@PluralsRes id: Int, n: Int) = pluralStringResource(id, n, n.toString()).digits(arabic)
@Composable fun n(value: Any) = value.toString().digits(arabic)

fun clock(ms: Long): String {
    val s = maxOf(0, ms) / 1000
    val rest = "%02d".format(java.util.Locale.ROOT, s % 60)
    return if (s >= 3600) "${s / 3600}:${"%02d".format(java.util.Locale.ROOT, s / 60 % 60)}:$rest" else "${s / 60}:$rest"
}
