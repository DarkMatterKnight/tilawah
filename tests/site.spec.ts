import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { expect, open, playButton, playing, reciting, test } from './fixtures'

test('every surah is a real page before any script runs', async ({ request }) => {
  const en = await (await request.get('/surah/18')).text()
  expect(en).toContain('<title>Surah Al-Kahf, The Cave: Read and Listen | Tilawah</title>')
  expect(en).toContain('<link rel="canonical" href="https://quran.4ys.org/surah/18" />')
  expect(en).toContain('hreflang="ar" href="https://quran.4ys.org/ar/surah/18"')
  expect(en).toContain('content="https://quran.4ys.org/share/surah-18.jpg"')
  expect(en).toContain('إِذْ أَوَى ٱلْفِتْيَةُ')
  expect((await request.get('/share/surah-18.jpg')).status()).toBe(200)
  const ar = await (await request.get('/ar/surah/18')).text()
  expect(ar).toContain('<html lang="ar" dir="rtl"')
  expect(ar).toContain('سورة الكهف')
})

test('home, reciters and lists are complete before any script runs', async ({ request }) => {
  for (const [url, ...expected] of [
    ['/', 'Listen to the Quran</h1>', 'Mahmoud', 'Ar-Rahman'],
    ['/ar', 'استمع إلى القرآن الكريم</h1>', 'الحصري', 'الرحمن'],
    ['/reciters', 'Reciters</h1>', 'Mishary Alafasy', 'Zaki Daghistani'],
    ['/reciter/118', 'Mahmoud', 'Mujawwad', 'Al-Kahf'],
    ['/ar/reciter/118', 'الحصري', 'مجوّد', 'الكهف'],
    ['/surahs', 'Al-Fatihah', 'An-Nas'],
  ]) {
    const main = /<main[\s\S]*<\/main>/.exec(await (await request.get(url)).text())![0]
    for (const text of expected) expect(main, `${url}: ${text}`).toContain(text)
    expect(main).not.toMatch(/couldn(&#x27;|')t load|تعذّر/)
  }
})

test('unknown addresses are real 404s and old addresses still work', async ({ request, page }) => {
  for (const p of ['/nonsense', '/surah/115', '/ar/reciter/999999']) expect((await request.get(p)).status(), p).toBe(404)
  for (const [from, to] of [
    ['/favorites', /\/library$/],
    ['/recent', /\/library$/],
    ['/famous', /\/reciters$/],
    ['/surah/18/118', /\/surah\/18\?r=118$/],
  ] as const) {
    await page.goto(from)
    await expect(page).toHaveURL(to)
  }
  await page.waitForSelector('html.ready')
  await expect(page.getByRole('button', { name: /Change reciter/ })).toContainText('Al-Husary')
})

test('earlier links to Mishary Alafasy and old images still work', async ({ page, request }) => {
  await page.goto('/reciter/-1001')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mishary Alafasy')
  await page.goto('/surah/18/-1001')
  await page.waitForSelector('html.ready')
  await expect(page).toHaveURL(/\/surah\/18\?r=123$/)
  await expect(page.getByRole('button', { name: /Change reciter/ })).toContainText('Mishary Alafasy')
  for (const p of ['/og.png', '/favicon.svg', '/icon-192.svg', '/icon-512.svg']) expect((await request.get(p)).status(), p).toBe(200)
})

test('the sitemap lists every surah and reciter in both languages', async ({ request }) => {
  const index = await (await request.get('/sitemap.xml')).text()
  const maps = [...index.matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname)
  expect(maps).toHaveLength(7)
  const xml = (await Promise.all(maps.map(async (m) => (await request.get(m)).text()))).join()
  const urls = [...xml.matchAll(/<loc>([^<]+)/g)].map((m) => m[1])
  expect(urls.length).toBeGreaterThan(2000)
  expect(xml).toContain('hreflang="x-default"')
  for (const url of [urls[0], urls[100], urls.at(-1)!]) expect((await request.get(new URL(url).pathname)).status()).toBe(200)
})

test('a page recovers by itself when the app file is briefly missing', async ({ page }) => {
  let missing = 2
  await page.route(/assets\/index-.*\.js/, (route) => (missing-- > 0 ? route.fulfill({ status: 404 }) : route.continue()))
  await page.goto('/surah/18')
  await page.waitForSelector('html.ready', { timeout: 15_000 })
  await playButton(page).click()
  await playing(page)
})

test('blocked analytics never reload the page', async ({ page }) => {
  // Cloudflare adds this script; ad blockers and Safari stop it.
  await page.route(/localhost:4173\/surah\/18$/, async (route) => {
    const res = await route.fetch()
    const html = (await res.text()).replace('</body>', '<script defer src="https://static.cloudflareinsights.com/beacon.min.js"></script></body>')
    await route.fulfill({ response: res, body: html })
  })
  let loads = 0
  page.on('framenavigated', (f) => void (f === page.mainFrame() && loads++))
  await open(page, '/surah/18')
  await page.waitForTimeout(6000)
  expect(loads).toBe(1)
})

test('a page never reloads more than twice, even if the file stays missing', async ({ page }) => {
  await page.route(/assets\/index-.*\.js/, (route) => route.fulfill({ status: 404 }))
  let loads = 0
  page.on('framenavigated', (f) => void (f === page.mainFrame() && loads++))
  await page.goto('/surah/18')
  await page.waitForTimeout(12_000)
  expect(loads).toBe(3)
})

test('the text can still be read if the app never loads', async ({ page }) => {
  await page.route(/assets\/index-.*\.js/, (route) => route.fulfill({ status: 404 }))
  await page.addInitScript(() => sessionStorage.setItem('reloads', JSON.stringify([Date.now(), Date.now()])))
  await page.goto('/')
  await expect(page.locator('main h2').first()).toBeVisible()
})

test('first load stays small', async ({ page }) => {
  const js = new Set<string>()
  page.on('request', (r) => void (r.url().endsWith('.js') && js.add(path.basename(r.url()))))
  const size = () => [...js].reduce((n, f) => n + gzipSync(readFileSync(`dist/assets/${f}`)).length, 0)
  for (const p of ['/', '/surah/18']) {
    js.clear()
    await open(page, p)
    expect(size(), p).toBeLessThan(110_000)
  }
  // Animation and the less visited pages come later, in the background.
  await page.waitForTimeout(3000)
  expect(size()).toBeLessThan(195_000)
})

test('the build stops if one mark in one verse, or one word on a page, changes', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'quran-'))
  for (const d of ['public/data', 'scripts', 'src/data']) cpSync(d, path.join(dir, d), { recursive: true })
  const check = () => execFileSync('node', ['scripts/verify-text.mjs'], { cwd: dir, encoding: 'utf8', stdio: 'pipe' })
  expect(check()).toContain('6236 verses match')
  const file = path.join(dir, 'public/data/surah/112.json')
  const text = JSON.parse(readFileSync(file, 'utf8'))
  text.ar[0] = text.ar[0].replace(/\u064E/, '\u0650') // one fatha becomes a kasra
  writeFileSync(file, JSON.stringify(text))
  expect(check).toThrow(/112:1 differs/)
  // Two words change places on one Mushaf page.
  const sheet = path.join(dir, 'public/data/page/300.json')
  writeFileSync(sheet, readFileSync(sheet, 'utf8').replace(/([\uFC43])([\uFC44])/, '$2$1'))
  expect(check).toThrow(/Page 300: words are out of order/)
})

test('data saved by the earlier site is kept', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    const wrap = (data: unknown) => JSON.stringify({ v: 'v1', expires: null, data })
    localStorage.setItem(
      'sama:settings',
      JSON.stringify({ state: { language: 'en', themeMode: 'dark', textView: 'arabic', arabicFontScale: 1.3, identity: 'muqarnas', prayerCity: 'Cairo', prayerCountry: 'Egypt', prayerLat: null, prayerLon: null }, version: 0 }),
    )
    localStorage.setItem('sama:favorites', JSON.stringify({ state: { reciterIds: [-1001, 54], surahNumbers: [18] }, version: 0 }))
    localStorage.setItem('sama:khatam', JSON.stringify({ state: { completed: [1, 112], khatamCount: 1, justCompleted: false }, version: 0 }))
    localStorage.setItem('sama:v1:continue-listening', wrap({ surahNumber: 67, reciterId: -1001, moshafId: 0, position: 30, ts: 1 }))
    localStorage.setItem('sama:v1:recently-played', wrap([{ surahNumber: 36, reciterId: 118, moshafId: 118, position: 0, ts: 1 }]))
  })
  await open(page, '/')
  await expect(page.getByText('Surah Al-Mulk')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
  await open(page, '/library')
  await expect(page.getByRole('link', { name: /Mishary Alafasy/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Al-Sudais/ })).toBeVisible()
  // Page 1 is Al-Fatihah's; page 604 also holds two surahs that were not heard.
  await expect(page.getByText(/^1 of 604 pages read/)).toBeVisible()
  await open(page, '/khatam')
  await expect(page.getByText('Completed once')).toBeVisible()
  await open(page, '/library')
  await expect(page.getByRole('link', { name: /Ya-Sin.*Al-Husary/ })).toBeVisible()
  await open(page, '/settings')
  await expect(page.getByText('Cairo')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Arabic', exact: true })).toBeChecked()
  await expect(page.getByText('130%')).toBeVisible()
})

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' })
  test('any surah can be read without a connection', async ({ page, context, hosts }) => {
    hosts.audioDown = true
    await open(page, '/')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.waitForFunction(() => navigator.serviceWorker.controller)
    await context.setOffline(true)
    await open(page, '/surah/73') // never visited
    const text = JSON.parse(readFileSync('public/data/surah/73.json', 'utf8')) as { ar: string[] }
    await expect(page.locator('#v1 .verse-ar')).toHaveText(text.ar[0])
    await expect(page.getByText("You're offline. You can still read")).toBeVisible()
    await playButton(page).click()
    await expect(page.getByRole('alert')).toContainText("You're offline")
  })
})

test('real recordings: the marked verse matches the published timings @live', async ({ browser }) => {
  test.setTimeout(120_000)
  // [surah, narration, verse]: Alafasy, Sudais, Husary, Minshawi Mujawwad, Warsh by Abdul Basit
  const samples = [[36, 123, 40], [18, 54, 50], [55, 118, 60], [67, 113, 12], [12, 52, 30]]
  await Promise.all(
    samples.map(async ([surah, narration, verse]) => {
      const page = await browser.newPage()
      await open(page, `http://localhost:4173/surah/${surah}?n=${narration}&v=${verse}`)
      await playButton(page).click()
      await expect(page.locator('section[data-status]')).toHaveAttribute('data-status', 'playing', { timeout: 40_000 })
      const times = (await (await page.request.get(`https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${narration}`)).json()) as { ayah: number; start_time: number }[]
      for (let i = 0; i < 12; i++) {
        const { time, id } = await page.evaluate(() => ({
          time: document.querySelector('audio')!.currentTime * 1000,
          id: document.querySelector('.verse[aria-current]')?.id,
        }))
        const near = times.some((t) => Math.abs(t.start_time - time) < 120)
        const expected = times.filter((t) => t.start_time <= time).at(-1)!.ayah
        if (!near) expect(id, `surah ${surah}, narration ${narration}, ${time}ms`).toBe(`v${expected}`)
        await page.waitForTimeout(900)
      }
      await page.close()
    }),
  )
})
