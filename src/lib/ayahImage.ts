import type { Surah, Ayah } from '@/types'
import { surahArtwork, polygonPoints } from './geometry'

const WIDTH = 1080
const HEIGHT = 1350

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

/**
 * Renders a shareable "verse card" PNG: Arabic ayah + translation + credit,
 * in the app's own jewel-tone artwork palette so shared cards read as ours.
 */
export async function renderAyahCard(surah: Surah, ayah: Ayah, reciterName?: string): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not supported')

  await document.fonts.ready

  const art = surahArtwork(surah.number)
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  bg.addColorStop(0, art.from)
  bg.addColorStop(1, art.to)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // faint corner motif, bleeding off the top-right edge
  ctx.strokeStyle = art.frame
  ctx.lineWidth = 2
  ctx.beginPath()
  polygonPoints(WIDTH - 20, 20, 280, 8, Math.PI / 8)
    .split(' ')
    .map((pair) => pair.split(',').map(Number) as [number, number])
    .forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.closePath()
  ctx.stroke()

  const maxWidth = WIDTH - 160
  const arabicLines = (() => {
    ctx.direction = 'rtl'
    ctx.font = '600 62px "Noto Naskh Arabic", serif'
    return wrapLines(ctx, ayah.text, maxWidth)
  })()
  const translationLines = ayah.translation
    ? (() => {
        ctx.direction = 'ltr'
        ctx.font = '400 32px -apple-system, BlinkMacSystemFont, sans-serif'
        return wrapLines(ctx, ayah.translation!, maxWidth).slice(0, 4)
      })()
    : []

  const arabicLineHeight = 104
  const translationLineHeight = 46
  const blockHeight =
    arabicLines.length * arabicLineHeight + (translationLines.length ? 48 + translationLines.length * translationLineHeight : 0)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  let y = HEIGHT / 2 - blockHeight / 2 + arabicLineHeight * 0.7
  ctx.direction = 'rtl'
  ctx.font = '600 62px "Noto Naskh Arabic", serif'
  ctx.fillStyle = '#F5F1E8'
  for (const line of arabicLines) {
    ctx.fillText(line, WIDTH / 2, y)
    y += arabicLineHeight
  }

  if (translationLines.length) {
    y += 48 - arabicLineHeight + translationLineHeight * 0.7
    ctx.direction = 'ltr'
    ctx.font = '400 32px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.fillStyle = 'rgba(245,241,232,0.78)'
    for (const line of translationLines) {
      ctx.fillText(line, WIDTH / 2, y)
      y += translationLineHeight
    }
  }

  // footer credit
  ctx.direction = 'ltr'
  ctx.font = '600 26px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillStyle = art.stroke
  const meta = `${surah.nameTransliteration} · ${ayah.numberInSurah}${reciterName ? ` · ${reciterName}` : ''}`
  ctx.fillText(meta, WIDTH / 2, HEIGHT - 96)

  ctx.direction = 'rtl'
  ctx.font = '700 30px "Noto Naskh Arabic", serif'
  ctx.fillStyle = 'rgba(245,241,232,0.9)'
  ctx.fillText('تلاوة · Tilawah', WIDTH / 2, HEIGHT - 54)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not render image'))), 'image/png')
  })
}
