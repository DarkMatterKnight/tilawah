import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { audio, dock, expect, open, playing, test } from './fixtures'

const marked = (page: Page) => page.locator('.mushaf-part[data-reciting]').first()

/** A real finger, so the browser sends touch events. */
async function swipe(page: Page, by: number) {
  const cdp = await page.context().newCDPSession(page)
  const point = (x: number) => [{ x, y: 400 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(195 - by / 2) })
  for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(195 - by / 2 + (by * i) / 5) })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

test('a page has the lines of the printed one and the real text for screen readers', async ({ page }) => {
  await open(page, '/page/604')
  await expect(page).toHaveTitle('Page 604 of the Quran, Surah Al-Ikhlas | Tilawah')
  await expect(page.locator('.mushaf-row')).toHaveCount(15)
  await expect(page.locator('.mushaf-line')).toHaveCount(9)
  const text = JSON.parse(readFileSync('public/data/surah/114.json', 'utf8'))
  await expect(page.getByRole('button', { name: 'Verse 6' }).locator('.sr-only')).toHaveText(text.ar[5])
  await expect(page.getByRole('link', { name: 'Next page' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/page/603')
})

for (const [url, lang] of [
  ['/page/50', 'English'],
  ['/ar/page/50', 'Arabic'],
]) {
  test(`swiping turns pages like the book in ${lang}`, async ({ page }) => {
    await open(page, url)
    await swipe(page, 160)
    await expect(page).toHaveURL(/page\/51$/)
    await swipe(page, -160)
    await expect(page).toHaveURL(/page\/50$/)
    await swipe(page, 20) // too little to mean it
    await page.waitForTimeout(400)
    await expect(page).toHaveURL(/page\/50$/)
  })
}

test('arrow keys and the page box work, and Back leaves the Mushaf', async ({ page }) => {
  await open(page, '/surah/67')
  await page.getByRole('radio', { name: 'Mushaf' }).click()
  await expect(page).toHaveURL(/page\/562$/)
  await page.keyboard.press('ArrowLeft')
  await expect(page).toHaveURL(/page\/563$/)
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/page\/562$/)
  await page.getByLabel('Page', { exact: true }).fill('300')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/page\/300$/)
  await page.goBack()
  await expect(page).toHaveURL(/surah\/67$/)
})

test('the page turns with the recitation, unless the reader has moved on', async ({ page, hosts }) => {
  Object.assign(hosts, { verseSeconds: 1, seconds: 100 })
  // 2:5 is the last verse on page 2.
  await open(page, '/page/2')
  await page.locator('[data-verse="2:4"] > span').first().click()
  await playing(page)
  await expect(marked(page)).toHaveAttribute('data-verse', '2:4')
  await expect(page).toHaveURL(/page\/3$/, { timeout: 8000 })
  await expect(marked(page)).toHaveAttribute('data-verse', /^2:[67]$/)
  await page.getByRole('link', { name: 'Next page' }).click()
  await page.getByRole('link', { name: 'Next page' }).click()
  await expect(page).toHaveURL(/page\/5$/)
  await page.waitForTimeout(2500)
  await expect(page).toHaveURL(/page\/5$/)
  await page.getByRole('button', { name: 'Back to page 3' }).click()
  await expect(page).toHaveURL(/page\/3$/)
})

test('switching view keeps the verse being recited', async ({ page }) => {
  await open(page, '/surah/18')
  await page.locator('#v20 .verse-ar').click()
  await playing(page)
  await page.getByRole('radio', { name: 'Mushaf' }).click()
  await expect(marked(page)).toHaveAttribute('data-verse', /^18:2[01]$/)
  await page.getByRole('radio', { name: 'Verses' }).click()
  await expect(page).toHaveURL(/surah\/18\?v=2[01]$/)
  expect((await audio(page)).paused).toBe(false)
})

test('a verse can be memorised from its page, with the text hidden', async ({ page }) => {
  await open(page, '/page/604')
  await page.getByRole('button', { name: 'Verse 2' }).first().click()
  await page.getByRole('button', { name: 'Memorise from this verse' }).click()
  await page.getByRole('switch', { name: 'Hide the text until' }).click()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await playing(page)
  await expect(dock(page)).toContainText('Al-Ikhlas')
  await expect(page.locator('[data-verse="112:2"] .veiled-inline')).toHaveCount(1)
  await expect(page.locator('[data-verse="112:1"] .veiled-inline')).toHaveCount(0)
})

test('without its font a page is still complete', async ({ page, hosts }) => {
  hosts.fontsDown = true
  await open(page, '/page/604')
  await expect(page.getByText("The lettering for this page couldn't load")).toBeVisible()
  const text = JSON.parse(readFileSync('public/data/surah/113.json', 'utf8'))
  for (const verse of text.ar) await expect(page.locator('.mushaf')).toContainText(verse)
  await page.locator('[data-verse="113:3"] > span').first().click()
  await playing(page)
  await expect(marked(page)).toHaveAttribute('data-verse', '113:3')
})

test('addresses that are not pages are not found', async ({ page }) => {
  for (const p of ['/page/0', '/page/605', '/page/x']) expect((await page.goto(p))!.status(), p).toBe(404)
})

test('the first two words of a page keep their distance', async ({ page }) => {
  await open(page, '/page/2')
  // The fonts would otherwise pull them a quarter of a letter into each other.
  await expect(page.locator('.mushaf-line').first()).toHaveCSS('font-kerning', 'none')
})
