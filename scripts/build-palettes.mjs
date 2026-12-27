// Writes src/styles/palettes.css from src/data/palettes.json, and refuses if
// any text would be hard to read in any palette, in either theme.
import { readFile, writeFile } from 'node:fs/promises'

const palettes = JSON.parse(await readFile('src/data/palettes.json', 'utf8'))
const PAGE = { light: '#fbfbfc', dark: '#0d0d10' }
const INK = { light: '#17171c', dark: '#f1f1f4' }
const SOFT = { light: '#5a5a66', dark: '#a9a9b6' }

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t))
const light = (c) => {
  const [r, g, b] = rgb(c).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const problems = []
const need = (name, what, a, b, min) => {
  const c = contrast(a, b)
  if (c < min) problems.push(`${name}: ${what} is ${c.toFixed(2)}, needs ${min}`)
}

let css = '/* Written by scripts/build-palettes.mjs from src/data/palettes.json. */\n'
for (const [name, p] of Object.entries(palettes)) {
  const tint = { light: mix(PAGE.light, p.light[1], 0.62), dark: mix(PAGE.dark, p.dark[2], 0.38) }
  // The surah's name and details can sit anywhere on its cover.
  for (const c of p.dark) need(name, `white on dark cover ${c}`, '#ffffff', c, 4.5)
  for (const c of p.light) need(name, `ink on light cover ${c}`, p.ink, c, 4.5)
  need(name, 'accent on light page', p.accent, PAGE.light, 4.5)
  need(name, 'accent on dark page', p.glow, PAGE.dark, 4.5)
  need(name, 'button text, light', '#ffffff', p.accent, 4.5)
  need(name, 'button text, dark', '#111114', p.glow, 4.5)
  need(name, 'recited verse, light', p.ink, tint.light, 7)
  need(name, 'recited verse, dark', p.glow, tint.dark, 4.5)
  need(name, 'recited translation, light', SOFT.light, tint.light, 4.5)
  need(name, 'recited translation, dark', INK.dark, tint.dark, 4.5)
  const vars = (c, ink, accent, on, t, recited) =>
    `${c.map((v, i) => `--c${i + 1}: ${v}`).join('; ')}; --cover-ink: ${ink}; --accent: ${accent}; --on-accent: ${on}; --tint: ${t}; --recited: ${recited};`
  css += `.pal-${name} { ${vars(p.light, p.ink, p.accent, '#ffffff', tint.light, p.ink)} }\n`
  css += `[data-theme='dark'] .pal-${name}, [data-theme='dark'].pal-${name} { ${vars(p.dark, '#ffffff', p.glow, '#111114', tint.dark, p.glow)} }\n`
}
need('page', 'text, light', INK.light, PAGE.light, 7)
need('page', 'soft text, light', SOFT.light, PAGE.light, 4.5)
need('page', 'soft text, dark', SOFT.dark, PAGE.dark, 4.5)

if (problems.length) {
  console.error(`Colours are hard to read:\n${problems.join('\n')}`)
  process.exit(1)
}
if (process.argv.includes('--check')) {
  if ((await readFile('src/styles/palettes.css', 'utf8')) !== css) throw new Error('Run: node scripts/build-palettes.mjs')
} else await writeFile('src/styles/palettes.css', css)
console.log(`Colour check passed: ${Object.keys(palettes).length} palettes, light and dark`)
