import { PALETTES, paletteOf } from '@/data/covers'
import { getSurah } from '@/data/surahs'
import { translate, num } from './i18n'
import { getText } from './quran'
import type { Lang } from './reciters'

const SIZE = 1080
const EDGE = 96

function lines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (line && ctx.measureText(longer).width > width) {
      out.push(line)
      line = word
    } else line = longer
  }
  return [...out, line]
}

/** Draws one verse as a square image. Long verses get smaller text, never cut. */
export async function drawVerse(surah: number, ayah: number, lang: Lang): Promise<Blob> {
  const text = getText(surah)!
  const arabic = text.ar[ayah - 1]
  const english = lang === 'en' ? text.en[ayah - 1] : ''
  await Promise.all([document.fonts.load('60px "Amiri Quran"', arabic), document.fonts.load('30px "Readex Pro Variable"', 'aا')])

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = PALETTES[paletteOf(surah)].dark[1]
  ctx.fillRect(0, 0, SIZE, SIZE)
  const cover = new Image()
  cover.src = `/covers/${surah}-dark.webp`
  // Without the picture the plain colour is still a good background.
  if (await cover.decode().then(() => true, () => false)) ctx.drawImage(cover, 0, 0, SIZE, SIZE)
  ctx.textAlign = 'center'

  const width = SIZE - EDGE * 2
  const room = SIZE - EDGE * 2 - 70
  let size = 72
  let top: string[], bottom: string[], small: number, height: number
  do {
    size -= 2
    small = Math.max(14, size * 0.46)
    ctx.font = `${size}px "Amiri Quran"`
    top = lines(ctx, arabic, width)
    ctx.font = `${small}px "Readex Pro Variable"`
    bottom = english ? lines(ctx, english, width) : []
    height = top.length * size * 2 + (bottom.length ? small * 1.5 + bottom.length * small * 1.5 : 0)
  } while (height > room && size > 16)

  let y = EDGE + (room - height) / 2 + size * 1.35
  ctx.fillStyle = '#ffffff'
  ctx.direction = 'rtl'
  ctx.font = `${size}px "Amiri Quran"`
  for (const l of top) {
    ctx.fillText(l, SIZE / 2, y)
    y += size * 2
  }
  ctx.direction = 'ltr'
  ctx.font = `${small}px "Readex Pro Variable"`
  y += small * 0.6
  for (const l of bottom) {
    ctx.fillText(l, SIZE / 2, y)
    y += small * 1.5
  }
  const s = getSurah(surah)!
  ctx.direction = lang === 'ar' ? 'rtl' : 'ltr'
  ctx.font = '500 28px "Readex Pro Variable"'
  const where = translate(lang, 'surahN', { name: lang === 'ar' ? s.nameArabic : s.nameTransliteration })
  ctx.fillText(`${where} ${num(`${surah}:${ayah}`, lang)}  ·  quran.4ys.org`, SIZE / 2, SIZE - EDGE + 24)

  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('No image'))), 'image/png'))
}
