// Renders one still per surah and theme from the moving cover, for places
// where a cover doesn't move: node scripts/build-covers.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from '@playwright/test'

const bundle = await build({
  stdin: {
    contents: `
      import { createRoot } from 'react-dom/client'
      import { flushSync } from 'react-dom'
      import Grainient from './src/components/reactbits/Grainient'
      import { coverShape, PALETTES, paletteOf } from './src/data/covers'
      const root = createRoot(document.getElementById('root'))
      window.draw = async (n, theme) => {
        const p = PALETTES[paletteOf(n)]
        flushSync(() => root.render(null))
        flushSync(() => root.render(
          <Grainient key={n + theme} colors={theme === 'dark' ? p.dark : p.light} {...coverShape(n)} speed={0} intro={false}
            grainAmount={0} interactive={false} dpr={1} style={{ position: 'absolute', inset: 0 }} />))
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
        return { ink: theme === 'dark' ? '#ffffff' : p.ink, name: paletteOf(n) }
      }
      // Lowest contrast between the lettering and any pixel of the picture.
      window.worst = async (url, ink) => {
        const img = new Image(); img.src = url; await img.decode()
        const c = document.createElement('canvas'); c.width = c.height = 64
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 64)
        const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
        const i = lum(...[1, 3, 5].map((k) => parseInt(ink.slice(k, k + 2), 16)))
        const d = x.getImageData(0, 0, 64, 64).data
        let low = 21
        for (let k = 0; k < d.length; k += 4) {
          const l = lum(d[k], d[k + 1], d[k + 2])
          low = Math.min(low, (Math.max(l, i) + 0.05) / (Math.min(l, i) + 0.05))
        }
        return low
      }`,
    resolveDir: process.cwd(),
    loader: 'tsx',
  },
  bundle: true,
  format: 'iife',
  jsx: 'automatic',
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
})

await mkdir('public/covers', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const jobs = Array.from({ length: 114 }, (_, i) => i + 1).flatMap((n) => ['light', 'dark'].map((t) => [n, t]))
const hard = []
await Promise.all(
  Array.from({ length: 7 }, async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 320 } })
    await page.setContent('<style>body{margin:0}#root{position:relative;width:320px;height:320px}</style><div id="root"></div>')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [n, theme] = job
      const { ink, name } = await page.evaluate(([a, b]) => window.draw(a, b), [n, theme])
      const png = (await page.screenshot({ type: 'png' })).toString('base64')
      const low = await page.evaluate(([u, i]) => window.worst(u, i), [`data:image/png;base64,${png}`, ink])
      if (low < 4.5) hard.push(`${n} ${theme} (${name}): ${low.toFixed(2)}`)
      const webp = await page.evaluate(async (u) => {
        const img = new Image()
        img.src = u
        await img.decode()
        const c = document.createElement('canvas')
        c.width = c.height = 320
        c.getContext('2d').drawImage(img, 0, 0)
        return c.toDataURL('image/webp', 0.82).split(',')[1]
      }, `data:image/png;base64,${png}`)
      await writeFile(`public/covers/${n}-${theme}.webp`, Buffer.from(webp, 'base64'))
    }
  }),
)
await browser.close()
if (hard.length) {
  console.error(`${hard.length} covers are hard to read:\n${hard.join('\n')}`)
  process.exit(1)
}
console.log('228 covers drawn; the lettering is readable on every one')
