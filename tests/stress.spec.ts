import type { Page } from '@playwright/test'
import { audio, dock, expect, open, playButton, playing, reciting, test } from './fixtures'

/** Fails if the page threw an error or shows the "something went wrong" screen. */
function watch(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  return async (where: string) => {
    expect(errors, where).toEqual([])
    await expect(page.getByText('Something went wrong'), where).toHaveCount(0)
  }
}
const click = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => (el as HTMLElement).click())

test.describe('saved data', () => {
  const KEYS = ['sama:settings', 'sama:favorites', 'sama:khatam', 'tilawah:memorise', 'sama:v1:recently-played', 'sama:v1:continue-listening']
  const bad = {
    'not JSON': '{broken',
    null: 'null',
    'a list': '[]',
    'empty state': '{"state":null,"version":1}',
    'an old version with nothing in it': '{"state":{},"version":0}',
    'wrong kinds of values': JSON.stringify({
      version: 1,
      state: {
        ...{ themeMode: 'pink', language: 'xx', arabicFontScale: 'big', rate: 'fast', volume: 7, narrationId: 999999, place: 'here', textView: 3 },
        ...{ surahNumbers: [0, 999, 'x', null, 36], reciterIds: ['a', -5], completed: [500, null, 1], khatamCount: 'x', plans: { 2: { from: 900, to: -1 }, 5: null } },
      },
    }),
    'broken history': '{"v":"v1","expires":null,"data":[{"surahNumber":999,"moshafId":5},null,{}]}',
    'history that is one number': '{"v":"v1","expires":null,"data":7}',
  }
  for (const [name, value] of Object.entries(bad)) {
    test(`the app opens when it is damaged: ${name}`, async ({ page }) => {
      await page.addInitScript(([keys, v]) => (keys as string[]).forEach((k) => localStorage.setItem(k, v as string)), [KEYS, value] as const)
      const fine = watch(page)
      for (const p of ['/', '/library', '/surah/2', '/settings']) {
        await open(page, p)
        await fine(p)
      }
      await open(page, '/surah/2')
      await page.getByRole('button', { name: 'Memorise', exact: true }).click()
      await expect(page.getByRole('spinbutton', { name: 'To verse' })).toHaveValue('5')
      await fine('memorise')
    })
  }

  test('one bad value does not lose the good ones', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('sama:settings', JSON.stringify({ state: { themeMode: 'dark', volume: 7, arabicFontScale: 1.3 }, version: 1 }))
      localStorage.setItem('sama:favorites', JSON.stringify({ state: { surahNumbers: [36, 999, 'x'], reciterIds: [] }, version: 1 }))
    })
    await open(page, '/library')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('main .cover')).toHaveCount(1)
    await open(page, '/settings')
    await expect(page.getByText('130%')).toBeVisible()
  })

  for (const [name, breakIt] of [
    ['full', () => void (Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') })],
    ['blocked', () => void Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('denied', 'SecurityError') } })],
  ] as const) {
    test(`everything still plays when storage is ${name}`, async ({ page }) => {
      await page.addInitScript(breakIt)
      const fine = watch(page)
      await open(page, '/surah/112')
      await playButton(page).click()
      await playing(page)
      await page.getByRole('button', { name: 'Save surah' }).click()
      await expect(page.getByRole('button', { name: 'Remove surah from library' })).toBeVisible()
      await page.getByRole('button', { name: /Change reciter/ }).click()
      await page.getByRole('dialog').getByRole('button', { name: "Hafs 'an 'Asim, Mujawwad" }).first().click()
      await playing(page)
      await fine(name)
    })
  }

  test('a full store makes room for what the listener saves', async ({ page }) => {
    await open(page, '/surah/112')
    await page.evaluate(() => {
      const fill = 'x'.repeat(50_000)
      try {
        for (let i = 0; ; i++) localStorage.setItem(`sama:v1:verse-times:${i}:1`, fill)
      } catch {
        /* full now */
      }
      try {
        for (let i = 0; ; i++) localStorage.setItem(`pad${i}`, 'x')
      } catch {
        /* completely */
      }
    })
    await page.getByRole('button', { name: 'Save surah' }).click()
    await open(page, '/library')
    await expect(page.locator('main .cover')).toHaveCount(1)
  })
})

test.describe('fast hands', () => {
  test('51 taps on play leave it playing', async ({ page }) => {
    const fine = watch(page)
    await open(page, '/surah/112')
    for (let i = 0; i < 51; i++) await click(page, '[data-play]')
    await playing(page)
    await fine('taps')
  })

  test('skipping 40 surahs lands on the right one, with one recording', async ({ page }) => {
    await open(page, '/surah/50')
    await playButton(page).click()
    await playing(page)
    for (let i = 0; i < 40; i++) await dock(page).getByRole('button', { name: 'Next surah' }).evaluate((el) => (el as HTMLElement).click())
    await playing(page)
    expect((await audio(page)).src).toContain('/090.mp3')
    await expect(page.locator('audio')).toHaveCount(1)
  })

  test('tapping 60 verses at once recites the last one', async ({ page, hosts }) => {
    hosts.seconds = 250
    await open(page, '/surah/55')
    await page.locator('#v1 .verse-ar').click()
    await playing(page)
    await page.evaluate(() => {
      for (let i = 1; i <= 60; i++) document.querySelector<HTMLElement>(`#v${i} .verse-ar`)!.click()
    })
    await expect(reciting(page)).toHaveAttribute('data-ayah', '60')
  })

  test('holding an arrow key turns Mushaf pages without losing its place', async ({ page }) => {
    const fine = watch(page)
    await open(page, '/page/100')
    for (let i = 0; i < 60; i++) await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(700)
    const n = Number(new URL(page.url()).pathname.split('/').pop())
    expect(n).toBeGreaterThan(105)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Page ${n},`)
    await fine('pages')
  })

  test('Back and Forward 60 times always match the address', async ({ page }) => {
    const fine = watch(page)
    await open(page, '/')
    for (const name of ['Surahs', 'Reciters', 'Library']) await page.getByRole('link', { name, exact: true }).first().click()
    await page.evaluate(async () => {
      for (let i = 0; i < 30; i++) {
        history.back()
        await new Promise((r) => setTimeout(r, 20))
        history.forward()
        await new Promise((r) => setTimeout(r, 20))
      }
    })
    // The browser may drop some of these; what counts is that page and address agree.
    await page.waitForTimeout(600)
    const at = new URL(page.url()).pathname
    const heading = { '/': 'Listen to the Quran', '/surahs': 'Surahs', '/reciters': 'Reciters', '/library': 'Library' }[at]!
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    await fine('history')
  })

  test('a long session does not keep using more memory', async ({ page }) => {
    await open(page, '/')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable')
    const nodes = async () => {
      await cdp.send('HeapProfiler.collectGarbage')
      return (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'Nodes')!.value
    }
    const wander = (times: number) =>
      page.evaluate(async (n) => {
        const urls = ['/surahs', '/surah/36', '/reciters', '/page/300', '/library', '/surah/55', '/']
        for (let i = 0; i < n; i++) {
          history.pushState(null, '', urls[i % urls.length])
          dispatchEvent(new PopStateEvent('popstate'))
          await new Promise((r) => setTimeout(r, 40))
        }
      }, times)
    await wander(28)
    const before = await nodes()
    await wander(140)
    expect(await nodes()).toBeLessThan(before * 1.5)
  })
})

test('starting in one tab pauses the other', async ({ context }) => {
  const [a, b] = [await context.newPage(), await context.newPage()]
  await open(a, '/surah/112')
  await playButton(a).click()
  await playing(a)
  await open(b, '/surah/113')
  await playButton(b).click()
  await playing(b)
  await expect(dock(a)).toHaveAttribute('data-status', 'paused')
  await playButton(a).click()
  await playing(a)
  await expect(dock(b)).toHaveAttribute('data-status', 'paused')
})

test.describe('verse times', () => {
  const cors = { 'access-control-allow-origin': '*' }
  for (const [name, answer] of [
    ['a web page', { contentType: 'text/html', body: '<h1>down</h1>', headers: cors }],
    ['null', { json: null, headers: cors }],
    ['holes', { json: [null, { ayah: 1 }, { ayah: 2, start_time: 'x' }], headers: cors }],
    ['an error', { status: 500, body: '' }],
  ] as const) {
    test(`it still plays when the answer is ${name}`, async ({ page }) => {
      const fine = watch(page)
      await page.route(/ayat_timing/, (route) => route.fulfill(answer as object))
      await open(page, '/surah/112')
      await page.locator('#v2 .verse-ar').click()
      await playing(page)
      await expect(reciting(page)).toHaveCount(0)
      await fine(name)
    })
  }

  test('it still plays when the answer never comes', async ({ page }) => {
    await page.route(/ayat_timing/, () => {})
    await open(page, '/surah/112')
    await page.locator('#v2 .verse-ar').click()
    await playing(page)
    await expect.poll(async () => (await audio(page)).muted, { timeout: 8000 }).toBe(false)
    await expect(reciting(page)).toHaveCount(0)
  })
})

test('odd addresses never break a page', async ({ page }) => {
  const fine = watch(page)
  const odd = ['/surah/2?v=0', '/surah/2?v=9999', '/surah/2?v=-3', '/surah/2?v=abc', '/surah/2?n=999999', '/surah/2?n=abc&r=zz', '/search?q=%25%20%3Cscript%3E', `/search?q=${'a'.repeat(2000)}`, '/page/1?x=%E0%A4%A']
  for (const p of odd) {
    await open(page, p)
    await fine(p.slice(0, 40))
  }
})

test('large letters and very small screens fit', async ({ page }) => {
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = localStorage.getItem('test-size') ?? '')))
  const fits = async (where: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), where).toBeLessThanOrEqual(1)
  for (const [width, height, size] of [
    [390, 844, '200%'],
    [280, 560, ''],
    [740, 320, ''],
  ] as const) {
    await page.setViewportSize({ width, height })
    await open(page, '/')
    await page.evaluate((s) => localStorage.setItem('test-size', s), size)
    for (const p of ['/', '/surah/18', '/ar/surah/18', '/surahs', '/settings', '/page/300', '/library']) {
      await open(page, p)
      await fits(`${p} at ${width} ${size}`)
    }
  }
  // The longest verse, on its side: Pause must stay in reach.
  await open(page, '/surah/2?v=282')
  await page.locator('#v282 .verse-ar').click()
  await dock(page).locator('button').filter({ hasText: 'Surah' }).click()
  await expect(page.getByRole('dialog', { name: 'Player' }).getByRole('button', { name: /^(Pause|Play)$/ })).toBeInViewport({ ratio: 1 })
})

test('search knows the usual spellings', async ({ page }) => {
  await open(page, '/search')
  const first = async (q: string) => {
    await page.getByRole('searchbox').fill(q)
    return page.locator('main li a').first().getAttribute('href')
  }
  for (const [q, n] of [
    ['yaseen', 36], ['Surah Yasin', 36], ['al kahf', 18], ['kahf', 18], ['surah rahman', 55], ['ar rehman', 55], ['waqiah', 56], ['waqia', 56],
    ['mulk', 67], ['tabarak', 67], ['bakara', 2], ['fatiha', 1], ['ikhlas', 112], ['muzammil', 73], ['sajda', 32], ['maryam', 19], ['yusuf', 12],
    ['naas', 114], ['duha', 93], ['kausar', 108], ['الاخلاص', 112], ['سورة الملك', 67], ['يس', 36], ['الانشراح', 94],
  ] as const) {
    expect(await first(q), q).toBe(`/surah/${n}`)
  }
})

test('the page scripts run at once, whatever the host adds', async ({ request }) => {
  for (const p of ['/', '/ar/surah/18', '/page/300', '/404']) {
    const html = await (await request.get(p)).text()
    for (const [tag] of html.matchAll(/<script\b(?![^>]*ld\+json)[^>]*>/g)) expect(tag, p).toContain('data-cfasync="false"')
  }
})
