import { readFileSync } from 'node:fs'
import { audio, dock, expect, open, playing, test } from './fixtures'

const text = (n: number) => JSON.parse(readFileSync(`public/data/surah/${n}.json`, 'utf8')) as { ar: string[]; en: string[] }

test('Ayat al-Kursi has the exact text, plays it, and stops at its end', async ({ page, hosts }) => {
  Object.assign(hosts, { verseSeconds: 1, seconds: 300 })
  await open(page, '/ayat-al-kursi')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ayat al-Kursi')
  await expect(page.locator('.verse-ar')).toHaveCount(1)
  await expect(page.locator('.verse-ar')).toContainText(text(2).ar[254])
  await expect(page.locator('.verse')).toContainText(text(2).en[254])
  await page.locator('[data-play]').click()
  await playing(page)
  await expect.poll(async () => (await audio(page)).time).toBeGreaterThanOrEqual(256)
  await expect(page.locator('.verse[aria-current]')).toHaveCount(1)
  await expect(dock(page)).toHaveAttribute('data-status', 'paused', { timeout: 6000 })
  // Repeat keeps going past the point where Play stopped.
  await page.getByRole('button', { name: 'Repeat', exact: true }).click()
  await page.waitForTimeout(2600)
  await playing(page)
  expect((await audio(page)).time).toBeLessThan(257.3)
  await page.getByRole('button', { name: 'Stop repeating' }).click()
})

test('a passage never starts in the wrong place with a recording that has no verse times', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sama:settings', JSON.stringify({ state: { narrationId: 95 }, version: 1 })))
  await open(page, '/last-two-verses-of-al-baqarah')
  await expect(page.getByRole('button', { name: /Change reciter/ })).toContainText('Mishary Alafasy')
  await expect(page.locator('.verse')).toHaveCount(2)
  await expect(page.locator('.verse-ar').first()).toContainText(text(2).ar[284])
  await expect(page.locator('.verse-ar').last()).toContainText(text(2).ar[285])
})

test('a juz lists what it holds and plays from its first verse', async ({ page, hosts }) => {
  Object.assign(hosts, { verseSeconds: 1, seconds: 300 })
  await open(page, '/juz/2')
  await expect(page.getByText(text(2).ar[141])).toBeVisible()
  await expect(page.getByRole('link', { name: /Al-Baqarah Verses 142 to 252/ })).toHaveAttribute('href', '/surah/2?v=142')
  await page.getByRole('button', { name: 'Play from the start' }).click()
  await playing(page)
  await expect.poll(async () => (await audio(page)).time).toBeGreaterThanOrEqual(143)
  await open(page, '/juz/30')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Juz Amma')
  await expect(page.locator('main li.row')).toHaveCount(37)
  await expect(page.getByRole('link', { name: 'Page 604' })).toHaveAttribute('href', '/page/604')
  for (const p of ['/juz/0', '/juz/31', '/juz/x']) expect((await page.goto(p))!.status(), p).toBe(404)
})

test('all thirty juz together hold every verse once', async ({ page }) => {
  let verses = 0
  for (let j = 1; j <= 30; j++) {
    const html = await (await page.request.get(`/juz/${j}`)).text()
    verses += Number(/>(\d+) verses, \d+ surahs?</.exec(html)![1])
  }
  expect(verses).toBe(6236)
})

test('a surah page gives its facts and leads to its juz, pages and reciters', async ({ page }) => {
  await open(page, '/surah/18')
  const about = page.getByRole('region', { name: 'About Surah Al-Kahf' })
  await expect(about.getByRole('link', { name: 'Juz 15' })).toHaveAttribute('href', '/juz/15')
  await expect(about.getByRole('link', { name: 'Page 293' })).toHaveAttribute('href', '/page/293')
  await expect(about.getByRole('link', { name: 'Page 304' })).toHaveAttribute('href', '/page/304')
  await expect(about.getByRole('link', { name: 'Mishary Alafasy' })).toHaveAttribute('href', '/reciter/123/18')
  await expect(page.getByRole('link', { name: 'First ten verses of Al-Kahf' })).toBeVisible()
})

test('search finds passages and juz by name', async ({ page }) => {
  await open(page, '/search')
  for (const [q, to] of [
    ['ayatul kursi', '/ayat-al-kursi'],
    ['آية الكرسي', '/ayat-al-kursi'],
    ['juz amma', '/juz/30'],
    ['جزء عم', '/juz/30'],
    ['juz 15', '/juz/15'],
    ['الجزء ٣', '/juz/3'],
  ]) {
    await page.getByRole('searchbox').fill(q)
    await expect(page.locator(`main a[href="${to}"]`), q).toBeVisible()
  }
})

test('the other language is one real link away', async ({ page }) => {
  await open(page, '/surah/36')
  const link = page.getByRole('link', { name: 'العربية' })
  await expect(link).toHaveAttribute('href', '/ar/surah/36')
  await link.click()
  await expect(page).toHaveURL(/\/ar\/surah\/36$/)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.goto('/')
  await expect(page).toHaveURL(/\/ar$/) // remembered
})
