// Draws the app icons and one share image per surah. Needs a browser, so it is
// run by hand and the images are committed: node scripts/build-images.mjs
import { mkdir, readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from '@playwright/test'

const out = await build({ entryPoints: ['src/data/surahs.ts'], bundle: true, format: 'esm', write: false })
const { SURAHS } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
const still = async (n) => `url(data:image/webp;base64,${(await readFile(`public/covers/${n}-dark.webp`)).toString('base64')}) center / cover`
const font = async (file) => `data:font/woff2;base64,${(await readFile(`node_modules/${file}`)).toString('base64')}`
const css = `
  @font-face { font-family: Q; src: url(${await font('@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2')}) }
  @font-face { font-family: R; font-weight: 160 700; src: url(${await font('@fontsource-variable/readex-pro/files/readex-pro-latin-wght-normal.woff2')}) }
  @font-face { font-family: R; font-weight: 160 700; unicode-range: U+0600-06FF; src: url(${await font('@fontsource-variable/readex-pro/files/readex-pro-arabic-wght-normal.woff2')}) }
  * { margin: 0; box-sizing: border-box } body { color: #fff; font-family: R }
  .card { width: 1200px; height: 630px; padding: 64px 72px; display: grid; grid-template-rows: 1fr auto }
  .ar { font-family: Q; line-height: 1.5; text-align: center; align-self: center; direction: rtl; white-space: nowrap; transform: translateY(-14%) }
  .row { display: flex; justify-content: space-between; align-items: end; font-size: 32px; color: #fff }
  b { display: block; font-size: 46px; font-weight: 600; color: #fff }
  .icon { background: linear-gradient(135deg, #0a0f2a -20%, #2b3bb0 55%, #4356d6); width: 100vw; height: 100vh; display: grid; place-items: center; font-family: Q; font-size: 66vw; line-height: 1 }
  .icon span { transform: translateY(var(--dy)) }
`
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
await mkdir('public/share/ar', { recursive: true })
const context = await browser.newContext()

async function shoot(html, width, height, file) {
  const page = await context.newPage()
  await page.setViewportSize({ width, height })
  await page.setContent(`<style>${css}</style>${html}`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot(file.endsWith('.jpg') ? { path: file, type: 'jpeg', quality: 84 } : { path: file })
  await page.close()
}
const card = (ar, size, title, sub, back, dir = 'ltr') =>
  `<div class="card" dir="${dir}" style="background:${back}"><p class="ar" style="font-size:${size}px;${ar.includes('إ') ? 'margin-top:-70px' : ''}">${ar}</p><div class="row"><p><b>${title}</b>${sub}</p><p dir="ltr">quran.4ys.org</p></div></div>`
const digits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])
const verses = (n) => `${digits(n)} ${n % 100 >= 3 && n % 100 <= 10 ? 'آيات' : 'آية'}`

const jobs = [
  async () => shoot(card('تلاوة', 260, 'Tilawah', 'Listen to the Quran', await still(36)), 1200, 630, 'public/share/tilawah.jpg'),
  async () => shoot(card('تلاوة', 260, 'القرآن الكريم', 'مكتوب كاملاً، قراءة واستماع وحفظ', await still(36), 'rtl'), 1200, 630, 'public/share/ar/tilawah.jpg'),
  ...SURAHS.map((s) => async () =>
    shoot(
      card(s.nameArabic, s.nameArabic.length > 9 ? 200 : 260, `سورة ${s.nameArabic}`, `${s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}، ${verses(s.ayahCount)}`, await still(s.number), 'rtl'),
      1200,
      630,
      `public/share/ar/surah-${s.number}.jpg`,
    ),
  ),
  ...[['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180], ['favicon', 64]].map(
    ([name, size]) => () => shoot('<div class="icon" style="--dy:-30%"><span>ت</span></div>', size, size, `public/${name}.png`),
  ),
  ...SURAHS.map((s) => async () =>
    shoot(
      card(s.nameArabic, s.nameArabic.length > 9 ? 200 : 260, `Surah ${s.nameTransliteration}`, `${s.nameEnglish}, ${s.ayahCount} verses`, await still(s.number)),
      1200,
      630,
      `public/share/surah-${s.number}.jpg`,
    ),
  ),
]
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job()
  }),
)
await browser.close()
