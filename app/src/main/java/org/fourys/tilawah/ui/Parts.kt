package org.fourys.tilawah.ui

import android.graphics.RuntimeShader
import android.os.Build
import android.provider.Settings.Global
import androidx.annotation.DrawableRes
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import org.fourys.tilawah.R
import org.fourys.tilawah.data.PAGES
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciter
import org.fourys.tilawah.data.Runs
import org.fourys.tilawah.data.Surah
import org.fourys.tilawah.data.count
import org.fourys.tilawah.data.firstUnread
import org.fourys.tilawah.data.has

@Composable
fun Txt(text: String, modifier: Modifier = Modifier, style: TextStyle = Body, color: Color = tones.ink, align: TextAlign? = null, lines: Int = Int.MAX_VALUE) =
    Text(text, modifier, color, style = style, textAlign = align, maxLines = lines, overflow = TextOverflow.Ellipsis)

@Composable
fun Glyph(@DrawableRes id: Int, modifier: Modifier = Modifier, color: Color = tones.ink, size: Dp = 22.dp, label: String? = null) =
    Icon(painterResource(id), label, modifier.size(size), color)

@Composable
fun IconAction(@DrawableRes id: Int, label: String, modifier: Modifier = Modifier, color: Color = tones.ink, size: Dp = 24.dp, onClick: () -> Unit) =
    Box(modifier.size(48.dp).clip(CircleShape).clickable(onClickLabel = label, role = Role.Button, onClick = onClick), Alignment.Center) { Glyph(id, color = color, size = size, label = label) }

enum class Kind { Main, Quiet }

@Composable
fun Action(
    text: String,
    modifier: Modifier = Modifier,
    @DrawableRes icon: Int? = null,
    kind: Kind = Kind.Main,
    back: Color = if (kind == Kind.Main) tones.accent else tones.raised,
    front: Color = if (kind == Kind.Main) tones.onAccent else tones.ink,
    onClick: () -> Unit,
) = Row(
    modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(12.dp)).background(back).clickable(role = Role.Button, onClick = onClick).padding(horizontal = 18.dp, vertical = 10.dp),
    Arrangement.spacedBy(9.dp, Alignment.CenterHorizontally), Alignment.CenterVertically,
) {
    if (icon != null) Glyph(icon, color = front, size = 19.dp)
    Txt(text, style = Strong.copy(fontSize = 15.sp), color = front)
}

@Composable
fun Section(title: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) = Row(
    modifier.fillMaxWidth().padding(horizontal = 20.dp).heightIn(min = 48.dp), Arrangement.SpaceBetween, Alignment.CenterVertically,
) {
    Txt(title, Modifier.weight(1f).semantics { heading() }, Heading)
    action?.invoke()
}

@Composable
fun LinkText(text: String, onClick: () -> Unit) =
    Box(Modifier.defaultMinSize(48.dp, 48.dp).clip(RoundedCornerShape(8.dp)).clickable(role = Role.Button, onClick = onClick).padding(horizontal = 8.dp), Alignment.Center) {
        Txt(text, style = Small.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Medium), color = tones.accent)
    }

@Composable
fun Line(modifier: Modifier = Modifier) = Box(modifier.fillMaxWidth().heightIn(1.dp, 1.dp).background(tones.line))

@Composable
fun Entry(modifier: Modifier = Modifier, label: String? = null, onClick: () -> Unit, content: @Composable RowScope.() -> Unit) = Row(
    modifier.fillMaxWidth().heightIn(min = 64.dp).clickable(onClickLabel = label, onClick = onClick).padding(horizontal = 20.dp, vertical = 10.dp),
    Arrangement.spacedBy(14.dp), Alignment.CenterVertically, content,
)

@Composable
fun Empty(text: String) = Txt(text, Modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(tones.raised).padding(20.dp), color = tones.soft)

// ── covers ─────────────────────────────────────────────────────────────────

private const val SILK = """
uniform float2 size; uniform float time; uniform float seed;
layout(color) uniform half4 a; layout(color) uniform half4 b; layout(color) uniform half4 c; layout(color) uniform half4 d;
float noise(float2 p) { return fract(sin(dot(p, float2(12.9898, 78.233))) * 43758.5453); }
half4 main(float2 at) {
  float2 u = (at - 0.5 * size) / max(size.x, size.y);
  float s = sin(seed), k = cos(seed);
  u = float2(u.x * k - u.y * s, u.x * s + u.y * k);
  float w = time * 0.12 + seed;
  u += 0.18 * float2(sin(u.y * 3.1 + w), cos(u.x * 2.7 - w * 0.8));
  u += 0.09 * float2(sin(u.y * 6.3 - w * 1.3), cos(u.x * 5.1 + w));
  float fold = 0.5 + 0.5 * sin(u.x * 5.0 + 1.7 * sin(u.y * 2.3 + w * 0.6));
  float depth = smoothstep(-0.75, 0.75, u.y + 0.25 * sin(u.x * 2.0 + w));
  half4 colour = mix(mix(a, b, half(depth)), mix(c, d, half(depth)), half(fold * fold));
  return half4(colour.rgb + half3((noise(at) - 0.5) * 0.022), 1.0);
}"""

/** A surah's cover. On newer phones the one that matters most moves slowly, like silk. */
@Composable
fun Cover(surah: Int, modifier: Modifier = Modifier, moving: Boolean = false, content: @Composable BoxScope.() -> Unit = {}) {
    val dark = tones.dark
    val palette = Palettes.of(surah)
    val context = LocalContext.current
    val calm = remember { Global.getFloat(context.contentResolver, Global.ANIMATOR_DURATION_SCALE, 1f) == 0f }
    Box(modifier) {
        if (moving && Build.VERSION.SDK_INT >= 33) {
            val shader = remember { RuntimeShader(SILK) }
            var time by remember { mutableFloatStateOf(0f) }
            if (!calm) LaunchedEffect(Unit) {
                val start = withFrameMillis { it }
                while (true) time = (withFrameMillis { it } - start) / 1000f
            }
            Canvas(Modifier.matchParentSize()) {
                val colours = if (dark) palette.dark else palette.light
                shader.setFloatUniform("size", size.width, size.height)
                shader.setFloatUniform("time", time)
                shader.setFloatUniform("seed", surah * 0.82f)
                listOf("a", "b", "c", "d").forEachIndexed { i, name -> shader.setColorUniform(name, colours[i].toArgb()) }
                drawRect(ShaderBrush(shader))
            }
        } else AsyncImage("file:///android_asset/covers/$surah-${if (dark) "dark" else "light"}.webp", null, Modifier.matchParentSize().background(if (dark) palette.dark[1] else palette.light[1]), contentScale = ContentScale.Crop)
        content()
    }
}

/** A surah's name as large as its cover allows. */
@Composable
fun CoverName(surah: Int, modifier: Modifier = Modifier, share: Float = 0.36f, most: Dp = 120.dp) = BoxWithConstraints(modifier, Alignment.Center) {
    val name = Quran.surah(surah).arabic
    val wanted = minOf(maxWidth * share, most, maxWidth * 1.75f / name.length.coerceAtLeast(3))
    val size = with(LocalDensity.current) { wanted.toSp() }
    Txt(name, style = verseStyle(size).copy(lineHeight = size * 1.9f), color = Palettes.of(surah).onCover(tones.dark), align = TextAlign.Center, lines = 1)
}

@Composable
fun SurahTile(surah: Surah, width: Dp, onClick: () -> Unit) = Column(Modifier.width(width).clip(RoundedCornerShape(16.dp)).clickable(onClick = onClick)) {
    Cover(surah.number, Modifier.size(width).clip(RoundedCornerShape(16.dp))) { CoverName(surah.number, Modifier.fillMaxSize(), share = 0.34f) }
    Txt(surah.name(arabic), Modifier.padding(top = 8.dp, start = 4.dp), Strong, lines = 1)
    Txt(count(R.plurals.n_verses, surah.verses), Modifier.padding(start = 4.dp, bottom = 4.dp), Small, tones.soft, lines = 1)
}

/** A photo where a free one exists; otherwise the reciter's name drawn in their own colours. */
@Composable
fun Portrait(reciter: Reciter, size: Dp) {
    val shape = Modifier.size(size).clip(CircleShape)
    val inside = reciter.id in Quran.photos
    // The name is drawn first and stays if there is no photo or no connection.
    Box(shape) {
        NamePortrait(reciter, size)
        if (inside) AsyncImage("file:///android_asset/reciters/${reciter.id}.webp", null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        else if (reciter.id in Quran.sharedPhotos) AsyncImage("https://quran.4ys.org/reciters/${reciter.id}.webp", null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
    }
}

@Composable
private fun NamePortrait(reciter: Reciter, size: Dp) {
    run {
        val palette = Palettes.ofReciter(reciter.id)
        val colours = if (tones.dark) palette.dark else palette.light
        // The family name is what people know a reciter by: العفاسي, not مشاري.
        val last = reciter.arabic.split(' ').last().removePrefix("ال")
        val font = with(LocalDensity.current) { (size * 1.5f / last.length.coerceAtLeast(3)).coerceAtMost(size * 0.4f).toSp() }
        Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(colours[1], colours[3]))), Alignment.Center) {
            Txt(last, style = verseStyle(font).copy(lineHeight = font * 1.9f), color = palette.onCover(tones.dark), lines = 1)
        }
    }
}

/** A closed Mushaf seen from the edge of its pages; each page read takes the colour of its surah. */
@Composable
fun MushafEdge(pages: Runs, modifier: Modifier = Modifier, ribbon: Boolean = true, label: String? = null) {
    val dark = tones.dark
    val read = pages.count()
    val said = label ?: t(R.string.pages_read, read)
    val colours = remember(pages, dark) { (1..PAGES).map { p -> if (pages.has(p)) Palettes.of(Quran.firstOn(p).surah).strong(dark) else null } }
    Canvas(modifier.fillMaxWidth().semantics { contentDescription = said }) {
        val hang = 24.dp.toPx()
        val tall = size.height - hang
        val board = 10.dp.toPx()
        val inset = 6.dp.toPx()
        val cover = if (dark) Color(0xFF5A5A66) else Color(0xFF1D1D23)
        val radius = androidx.compose.ui.geometry.CornerRadius(3.dp.toPx())
        drawRoundRect(cover, Offset.Zero, Size(board, tall), radius)
        drawRoundRect(cover, Offset(size.width - board, 0f), Size(board, tall), radius)
        val from = board
        val width = size.width - 2 * board
        drawRect(if (dark) Color(0xFF2B2924) else Color(0xFFEFEAE0), Offset(from, inset), Size(width, tall - 2 * inset))
        // The front cover is on the right, as on every Mushaf.
        val one = width / PAGES
        colours.forEachIndexed { i, c -> if (c != null) drawRect(c, Offset(from + width - (i + 1) * one, inset), Size(one + 0.6f, tall - 2 * inset)) }
        val line = if (dark) Color(0x6B000000) else Color(0x2B3C2D14)
        var x = from
        while (x < from + width) {
            drawRect(line, Offset(x, inset), Size(1.dp.toPx(), tall - 2 * inset))
            x += 3.dp.toPx()
        }
        val shade = Color(0x47000000)
        drawRect(Brush.horizontalGradient(0f to shade, 0.07f to Color.Transparent, 0.93f to Color.Transparent, 1f to shade, startX = from, endX = from + width), Offset(from, inset), Size(width, tall - 2 * inset))
        if (ribbon && read > 0) {
            val at = from + width - (minOf(PAGES, pages.firstUnread()) - 0.5f) * one
            val half = 4.dp.toPx()
            drawPath(Path().apply {
                moveTo(at - half, tall - inset); lineTo(at + half, tall - inset); lineTo(at + half, size.height); lineTo(at, size.height - hang * 0.2f); lineTo(at - half, size.height); close()
            }, Color(0xFFB3261E))
        }
    }
}

@Composable
fun Choice(text: String, chosen: Boolean, modifier: Modifier = Modifier, detail: String? = null, onClick: () -> Unit) = Column(
    modifier.heightIn(min = 56.dp).clip(RoundedCornerShape(12.dp)).background(if (chosen) tones.tint else Color.Transparent)
        .border(if (chosen) 2.dp else 1.dp, if (chosen) tones.accent else tones.line, RoundedCornerShape(12.dp))
        .selectable(chosen, role = Role.RadioButton, onClick = onClick).padding(horizontal = 14.dp, vertical = 10.dp),
    Arrangement.Center,
) {
    Txt(text, style = Strong)
    if (detail != null) Txt(detail, style = Small, color = tones.soft)
}

@Composable
fun Stepper(label: String, value: Int, range: IntRange, modifier: Modifier = Modifier, onChange: (Int) -> Unit) = Row(modifier.fillMaxWidth().heightIn(min = 56.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
    Txt(label, Modifier.weight(1f))
    IconAction(R.drawable.ic_minus, "$label −", size = 20.dp, color = if (value > range.first) tones.ink else tones.line) { onChange((value - 1).coerceIn(range)) }
    Txt(n(value), Modifier.width(44.dp), Strong, align = TextAlign.Center)
    IconAction(R.drawable.ic_plus, "$label +", size = 20.dp, color = if (value < range.last) tones.ink else tones.line) { onChange((value + 1).coerceIn(range)) }
}
