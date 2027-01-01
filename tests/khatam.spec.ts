import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { expect, open, playButton, test } from './fixtures'
import { addPages, countPages, firstUnread, portionFor, ramadan, removePages, type Runs } from '../src/lib/khatam'

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('sama:khatam') ?? '{}').state)
const keep = (page: Page, state: object) =>
  page.addInitScript((s) => {
    if (!localStorage.getItem('sama:khatam')) localStorage.setItem('sama:khatam', s)
  }, JSON.stringify({ state: { completed: [], khatamCount: 0, pages: [], plan: null, today: null, ...state }, version: 1 }))

test.describe('the plan', () => {
  test('read every day, it ends exactly on the last day', () => {
    for (const days of [3, 7, 10, 15, 29, 30, 60, 90, 365]) {
      const plan = { start: '2027-02-08', days }
      let runs: Runs = []
      let used = 0
      for (let i = 0; i < days && firstUnread(runs) <= 604; i++, used++) {
        const day = new Date(Date.parse('2027-02-08T12:00Z') + i * 864e5).toISOString().slice(0, 10)
        const p = portionFor(plan, runs, day)!
        expect(p.from).toBe(firstUnread(runs))
        runs = addPages(runs, p.from, p.to)
      }
      expect(countPages(runs), `${days} days`).toBe(604)
      expect(used).toBeLessThanOrEqual(days)
    }
  })
  test('a missed day is shared over the rest, and late is never impossible', () => {
    const plan = { start: '2027-02-08', days: 30 }
    expect(portionFor(plan, [], '2027-02-08')).toEqual({ day: '2027-02-08', from: 1, to: 21 })
    expect(portionFor(plan, [], '2027-02-18')).toMatchObject({ from: 1, to: 31 })
    expect(portionFor(plan, [[1, 100]], '2027-05-01')).toMatchObject({ from: 101, to: 121 })
    expect(portionFor(plan, [], '2027-02-07')).toBeNull()
    expect(portionFor(plan, [[1, 604]], '2027-02-09')).toBeNull()
  })
  test('pages already read are stepped over', () => {
    expect(portionFor({ start: '2027-01-01', days: 60 }, [[3, 12]], '2027-01-01')).toMatchObject({ from: 1, to: 20 })
    expect(addPages([[1, 3], [7, 9]], 4, 6)).toEqual([[1, 9]])
    expect(removePages([[1, 9]], 4, 6)).toEqual([[1, 3], [7, 9]])
  })
  test('Ramadan is found in this year and the next ones', () => {
    expect(ramadan('2027-01-01')).toEqual({ start: '2027-02-08', days: 29 })
    expect(ramadan('2027-02-20')).toEqual({ start: '2027-02-08', days: 29 })
    expect(ramadan('2027-03-09')!.start).toBe('2028-01-28')
  })
})

test('choosing a pace puts today\'s part on the front page, and finishing it counts', async ({ page }) => {
  await open(page, '/ar/khatam')
  await page.getByText('٣٠ يوماً').click()
  await page.getByRole('button', { name: 'ابدأ الختمة' }).click()
  await expect(page.getByRole('heading', { name: 'ورد اليوم' })).toBeVisible()
  await open(page, '/ar')
  await expect(page.getByText(/من الصفحة ١ إلى ٢١/)).toBeVisible()
  await page.getByRole('button', { name: 'أتممته' }).click()
  await expect(page.getByText('أتممت ورد اليوم، تقبّل الله منك.')).toBeVisible()
  expect((await saved(page)).pages).toEqual([[1, 21]])
  // Going on is offered, and a slip can be taken back.
  await expect(page.getByRole('link', { name: 'تابع من الصفحة ٢٢' })).toBeVisible()
  await page.getByRole('button', { name: 'تراجع' }).click()
  expect((await saved(page)).pages).toEqual([])
})

test('a finished day stays finished until tomorrow', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-10T20:00:00') })
  await keep(page, { pages: [[1, 42]], plan: { start: '2027-02-08', days: 30 }, today: { day: '2027-02-10', from: 22, to: 42 } })
  await open(page, '/')
  await expect(page.getByText("Today's part is done")).toBeVisible()
  await page.clock.setFixedTime(new Date('2027-02-11T05:00:00'))
  await page.reload()
  await expect(page.getByText(/Pages 43 to/)).toBeVisible()
})

test('pages turned after reading count; flicking through does not', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-08T20:00:00') })
  await keep(page, { plan: { start: '2027-02-08', days: 30 } })
  await open(page, '/page/1')
  await expect(page.getByText('1 of 21')).toBeVisible()
  await page.clock.runFor(20_000)
  await page.getByRole('link', { name: 'Next page' }).click()
  await expect(page).toHaveURL(/page\/2$/)
  await page.getByRole('link', { name: 'Next page' }).click()
  await expect(page).toHaveURL(/page\/3$/)
  expect((await saved(page)).pages).toEqual([[1, 1]])
})

test('listening from the first verse of a page to the next page counts it', async ({ page, hosts }) => {
  hosts.verseSeconds = 0.2
  hosts.seconds = 20
  await open(page, '/surah/67')
  await playButton(page).click()
  // Page 562 is verses 1 to 12.
  await expect.poll(async () => (await saved(page))?.pages, { timeout: 15_000 }).toEqual([[562, 562]])
})

test('the last page completes the Quran and begins again at nothing', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-10T20:00:00') })
  await keep(page, { khatamCount: 1, pages: [[1, 600]], plan: { start: '2027-01-12', days: 30 }, today: { day: '2027-02-10', from: 601, to: 604 } })
  await open(page, '/khatam')
  await page.getByRole('button', { name: 'I finished it' }).click()
  await expect(page.getByText('Completed 2 times')).toBeVisible()
  expect(await saved(page)).toMatchObject({ khatamCount: 2, pages: [], plan: null, today: null })
})

test('damaged progress is repaired, not fatal', async ({ page }) => {
  await keep(page, { pages: [[5, 2], 'x', [0, 9], [10, 12], [600, 900]], plan: { start: 'never', days: -2 }, today: { day: 3 } })
  await open(page, '/khatam')
  await expect(page.getByText('3 of 604 pages read')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
})

test('the calendar file is valid and runs for the days left', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-10T09:00:00') })
  await keep(page, { plan: { start: '2027-02-08', days: 30 } })
  await open(page, '/ar/khatam')
  await page.getByLabel('الوقت').fill('05:15')
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'أضفه إلى تقويمي' }).click()
  const text = readFileSync(await (await waiting).path(), 'utf8')
  expect(text).toContain('DTSTART:20270210T051500\r\n')
  expect(text).toContain('RRULE:FREQ=DAILY;COUNT=28\r\n')
  expect(text).toContain('SUMMARY:ورد اليوم\r\n')
})

for (const path of ['/khatam', '/ar/khatam', '/ar'])
  for (const scheme of ['light', 'dark'] as const)
    test(`${path} in ${scheme} is accessible and fits a small phone`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 320, height: 640 })
      const today = new Date().toLocaleDateString('en-CA')
      await keep(page, { khatamCount: 1, pages: [[1, 104]], plan: { start: today, days: 24 } })
      await open(page, path)
      await expect(page.locator('[data-today]')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`)).toEqual([])
    })
