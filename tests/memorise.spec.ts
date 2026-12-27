import type { Page } from '@playwright/test'
import { audio, dock, expect, open, playing, test } from './fixtures'

/** Every step the loop went through, and every audible moment outside the range. */
async function record(page: Page, from: number, to: number) {
  await page.evaluate(
    ([a, b]) => {
      const w = window as unknown as { steps: string[]; strays: number[] }
      w.steps = []
      w.strays = []
      const el = document.querySelector('audio')!
      const watch = () => {
        const now = document.querySelector('[data-loop]')?.getAttribute('data-loop')
        if (now && w.steps[w.steps.length - 1] !== now) w.steps.push(now)
        if (!el.paused && !el.muted && !el.seeking && (el.currentTime < a - 0.05 || el.currentTime > b + 0.1)) w.strays.push(el.currentTime)
        requestAnimationFrame(watch)
      }
      watch()
    },
    [from, to],
  )
}
const steps = (page: Page) => page.evaluate(() => (window as unknown as { steps: string[] }).steps)
const strays = (page: Page) => page.evaluate(() => (window as unknown as { strays: number[] }).strays)

async function plan(page: Page, values: Record<string, number>) {
  await page.getByRole('button', { name: 'Memorise', exact: true }).click()
  for (const [label, value] of Object.entries(values)) {
    const box = page.getByRole('spinbutton', { name: label })
    await box.fill(String(value))
    await box.press('Tab')
  }
}
const start = (page: Page) => page.getByRole('button', { name: 'Start', exact: true }).click()

test('repeats each verse and the range exactly as asked, then stops', async ({ page, hosts }) => {
  Object.assign(hosts, { verseSeconds: 1, seconds: 6 })
  await open(page, '/surah/112')
  await plan(page, { 'From verse': 2, 'To verse': 3, 'Repeat each verse': 2, 'Repeat the whole range': 2 })
  await record(page, 3, 5)
  await start(page)
  await expect(dock(page)).toHaveAttribute('data-status', 'paused', { timeout: 20_000 })
  const done = await steps(page)
  expect(done.slice(0, 8)).toEqual(['2.1.1', '2.2.1', '3.1.1', '3.2.1', '2.1.2', '2.2.2', '3.1.2', '3.2.2'])
  expect(await strays(page)).toEqual([])
  // Play again starts the same plan from the top.
  await dock(page).getByRole('button', { name: 'Play' }).click()
  await playing(page)
  await expect(page.locator('[data-loop^="2.1.1"]')).toBeVisible()
})

test('works at the very end of a recording and keeps going until stopped', async ({ page, hosts }) => {
  Object.assign(hosts, { verseSeconds: 1, seconds: 6 })
  await open(page, '/surah/112')
  await plan(page, { 'From verse': 4, 'To verse': 4, 'Repeat each verse': 1 })
  await page.getByRole('switch', { name: 'Keep going until I stop it' }).click()
  await record(page, 5, 6)
  await start(page)
  await expect(page.locator('[data-loop="4.1.4"]')).toBeVisible({ timeout: 15_000 })
  expect(await strays(page)).toEqual([])
  await expect(page).toHaveURL(/surah\/112$/)
  await page.getByRole('button', { name: 'Stop memorising' }).click()
  await expect(page.locator('[data-loop]')).toHaveCount(0)
  await playing(page)
})

test('leaves a silent turn as long as the verse', async ({ page, hosts }) => {
  Object.assign(hosts, { verseSeconds: 2, seconds: 10 })
  await open(page, '/surah/112')
  await plan(page, { 'From verse': 1, 'To verse': 2, 'Repeat each verse': 1 })
  await page.getByRole('switch', { name: 'Leave me time' }).click()
  await start(page)
  await expect(page.locator('[data-loop="1.1.1"]')).toBeVisible()
  await playing(page)
  await expect(page.getByText('Your turn')).toBeVisible({ timeout: 8000 })
  const began = Date.now()
  await expect.poll(async () => (await audio(page)).muted).toBe(true)
  await expect(page.locator('[data-loop="2.1.1"]')).toBeVisible({ timeout: 5000 })
  expect(Date.now() - began).toBeGreaterThan(1400)
  expect(Date.now() - began).toBeLessThan(3200)
  await expect.poll(async () => (await audio(page)).muted).toBe(false)
})

test('hides the text until a verse is tapped', async ({ page }) => {
  await open(page, '/surah/112')
  await plan(page, { 'From verse': 1, 'To verse': 2 })
  await page.getByRole('switch', { name: 'Hide the text until' }).click()
  await start(page)
  await expect(page.locator('#v1 .veiled, #v2 .veiled')).toHaveCount(2)
  await expect(page.locator('#v3 .veiled')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show verse 2' }).click()
  await expect(page.locator('#v2 .veiled')).toHaveCount(0)
  await expect(page.locator('#v1 .veiled')).toHaveCount(1)
  await page.getByRole('button', { name: 'Show the text' }).click()
  await expect(page.locator('.veiled')).toHaveCount(0)
})

test('changing reciter keeps the verse and the plan', async ({ page }) => {
  await open(page, '/surah/112')
  await page.getByRole('button', { name: 'Verse 3', exact: true }).click()
  await page.getByRole('button', { name: 'Memorise from this verse' }).click()
  await start(page)
  await playing(page)
  await expect(page.locator('[data-loop^="3."]')).toBeVisible()
  await page.getByRole('button', { name: /Change reciter/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: "Hafs 'an 'Asim, Mujawwad" }).first().click()
  await playing(page)
  await expect(page.locator('[data-loop^="3."]')).toBeVisible()
  await expect.poll(async () => (await audio(page)).time).toBeGreaterThanOrEqual(8)
  expect((await audio(page)).time).toBeLessThan(11.2)
})

test('a verse outside the range ends the plan; inside it moves there', async ({ page }) => {
  await open(page, '/surah/112')
  await plan(page, { 'From verse': 1, 'To verse': 2 })
  await start(page)
  await playing(page)
  await page.locator('#v2 .verse-ar').click()
  await expect(page.locator('[data-loop^="2.1"]')).toBeVisible()
  await page.locator('#v4 .verse-ar').click()
  await expect(page.locator('[data-loop]')).toHaveCount(0)
  await expect(page.locator('#v4')).toHaveAttribute('aria-current', 'true')
})

test('the plan is remembered for each surah', async ({ page }) => {
  await open(page, '/surah/18')
  await plan(page, { 'From verse': 60, 'To verse': 64, 'Repeat each verse': 5 })
  await start(page)
  await open(page, '/surah/18')
  await page.getByRole('button', { name: 'Memorise', exact: true }).click()
  await expect(page.getByRole('spinbutton', { name: 'From verse' })).toHaveValue('60')
  await expect(page.getByRole('spinbutton', { name: 'To verse' })).toHaveValue('64')
  await expect(page.getByRole('spinbutton', { name: 'Repeat each verse' })).toHaveValue('5')
  await open(page, '/surah/112')
  await page.getByRole('button', { name: 'Memorise', exact: true }).click()
  await expect(page.getByRole('spinbutton', { name: 'To verse' })).toHaveValue('4')
})
