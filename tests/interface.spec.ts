import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { audio, dock, expect, open, openPlayerOptions, playButton, playing, test } from './fixtures'

const PAGES = ['/', '/surahs', '/surah/18', '/page/562', '/juz/30', '/ayat-al-kursi', '/al-muawwidhat', '/memorise', '/memorise/18', '/short-surahs', '/teaching', '/riwayat/warsh', '/mushaf', '/reciter/102/18', '/reciters', '/reciter/118', '/library', '/settings', '/search?q=kahf', '/about', '/privacy']
const both = PAGES.flatMap((p) => [p, p === '/' ? '/ar' : `/ar${p}`])
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const bar = (page: Page) => page.locator('meta[name="theme-color"]').getAttribute('content')

test('light is light and dark is dark, at once and without a refresh', async ({ page }) => {
  await open(page, '/settings')
  await page.evaluate(() => ((window as unknown as { same: boolean }).same = true))
  for (const [choice, color, hex] of [
    ['Dark', 'rgb(13, 13, 16)', '#0d0d10'],
    ['Light', 'rgb(251, 251, 252)', '#fbfbfc'],
  ] as const) {
    await page.getByRole('radio', { name: choice }).click()
    expect(await background(page)).toBe(color)
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe(color)
    expect(await bar(page)).toBe(hex)
  }
  expect(await page.evaluate(() => (window as unknown as { same: boolean }).same)).toBe(true)
  await page.emulateMedia({ colorScheme: 'dark' })
  expect(await background(page)).toBe('rgb(251, 251, 252)') // an explicit choice wins
  await page.getByRole('radio', { name: 'Match device' }).click()
  expect(await background(page)).toBe('rgb(13, 13, 16)')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect.poll(() => background(page)).toBe('rgb(251, 251, 252)')
})

test('only the verse being recited is marked, in the colours of its surah', async ({ page }) => {
  const marked = () =>
    page.evaluate(() => {
      const probe = document.createElement('i')
      probe.style.color = 'var(--tint)'
      document.querySelector('article')!.append(probe)
      const tint = getComputedStyle(probe).color
      probe.remove()
      return [...document.querySelectorAll('.verse')].filter((v) => getComputedStyle(v).backgroundColor === tint).map((v) => v.id)
    })
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await open(page, '/surah/112')
    expect(await marked()).toEqual([])
    await page.locator('#v2 .verse-ar').click()
    await expect(page.locator('#v2')).toHaveAttribute('aria-current', 'true')
    await expect.poll(marked).toEqual(['v2'])
  }
})

test('lettering is readable on every cover', async ({ page }) => {
  await open(page, '/about')
  const hard = await page.evaluate(async () => {
    const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 48
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    const probe = document.createElement('i')
    document.body.append(probe)
    const css = [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((r) => r.cssText)
    const names = [...new Set(css.join().match(/\.pal-[a-z]+/g))].map((c) => c.slice(1))
    const inks: Record<string, Record<string, number>> = { light: {}, dark: {} }
    for (const theme of ['light', 'dark']) {
      document.documentElement.dataset.theme = theme
      for (const name of names) {
        probe.className = name
        probe.style.color = 'var(--cover-ink)'
        const [r, g, b] = getComputedStyle(probe).color.match(/\d+/g)!.map(Number)
        inks[theme][name] = lum(r, g, b)
      }
    }
    const out: string[] = []
    const list = await (await fetch('/surahs')).text()
    const doc = new DOMParser().parseFromString(list, 'text/html')
    const palette = [...doc.querySelectorAll('li.row')].map((li) => /pal-[a-z]+/.exec(li.className)![0])
    if (palette.length !== 114) return [`found ${palette.length} surahs`]
    for (const theme of ['light', 'dark']) {
      await Promise.all(
        palette.map(async (name, i) => {
          const img = new Image()
          img.src = `/covers/${i + 1}-${theme}.webp`
          await img.decode()
          ctx.drawImage(img, 0, 0, 48, 48)
          const d = ctx.getImageData(0, 0, 48, 48).data
          let low = 21
          for (let k = 0; k < d.length; k += 4) {
            const a = lum(d[k], d[k + 1], d[k + 2])
            const b = inks[theme][name]
            low = Math.min(low, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))
          }
          if (low < 4.5) out.push(`${i + 1} ${theme} ${low.toFixed(2)}`)
        }),
      )
    }
    return out
  })
  expect(hard).toEqual([])
})

test('at most one cover moves, and none for people who turn motion off', async ({ page }) => {
  const moving = page.locator('[data-moving]')
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page, '/')
  await expect(moving).toHaveCount(1)
  await page.locator('main .on-cover').click()
  await playing(page)
  await page.waitForTimeout(800)
  await expect(moving).toHaveCount(1) // the side bar has a cover too
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, '/surah/18')
  await page.waitForTimeout(1200)
  await expect(moving).toHaveCount(0)
})

test('the full-screen player follows the verse and Back closes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/surah/112')
  await page.locator('#v2 .verse-ar').click()
  await playing(page)
  await dock(page).getByRole('button', { name: /Surah Al-Ikhlas/ }).click()
  const screen = page.getByRole('dialog', { name: 'Player' })
  await expect(screen).toBeVisible()
  await expect(screen.locator('[data-verse="3"]')).toBeVisible({ timeout: 8000 })
  await expect(screen.getByRole('slider', { name: 'Position' })).toBeVisible()
  await screen.getByRole('button', { name: 'Pause' }).click()
  await expect(dock(page)).toHaveAttribute('data-status', 'paused')
  await page.goBack()
  await expect(screen).toHaveCount(0)
  await expect(page).toHaveURL(/\/surah\/112$/)
  await dock(page).getByRole('button', { name: /Surah Al-Ikhlas/ }).click()
  await page.keyboard.press('Escape')
  await expect(screen).toHaveCount(0)
  await dock(page).getByRole('button', { name: /Surah Al-Ikhlas/ }).click()
  await screen.getByRole('button', { name: 'Read along' }).click()
  await expect(screen).toHaveCount(0)
  await expect(page).toHaveURL(/\/surah\/112$/)
})

test('Arabic screens contain no English', async ({ page }) => {
  await page.addInitScript(() => {
    const e = { surahNumber: 18, reciterId: 118, moshafId: 118, position: 40, ayah: 3, ts: 1 }
    localStorage.setItem('sama:v1:recently-played', JSON.stringify({ v: 'v1', expires: null, data: [e] }))
    localStorage.setItem('sama:v1:continue-listening', JSON.stringify({ v: 'v1', expires: null, data: e }))
    localStorage.setItem('sama:favorites', JSON.stringify({ state: { reciterIds: [51, 102], surahNumbers: [36] }, version: 1 }))
  })
  const latin = () =>
    page.evaluate(() => {
      const found: string[] = []
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walk.nextNode()) {
        const el = walk.currentNode.parentElement!
        const text = walk.currentNode.textContent!.trim()
        if (/[A-Za-z]/.test(text) && text !== 'English' && el.checkVisibility() && !el.closest('script')) found.push(text)
      }
      for (const el of document.querySelectorAll('[aria-label], [placeholder], [title]')) {
        for (const a of ['aria-label', 'placeholder', 'title']) {
          const v = el.getAttribute(a)
          if (v && /[A-Za-z]/.test(v)) found.push(`${a}: ${v}`)
        }
      }
      return found
    })
  for (const p of PAGES.filter((x) => x !== '/about' && !x.startsWith('/search'))) {
    await open(page, p === '/' ? '/ar' : `/ar${p}`)
    expect(await latin(), p).toEqual([])
    expect(await page.title()).not.toMatch(/[A-Za-z]/)
  }
  await open(page, '/ar/surah/18')
  await playButton(page).click()
  await playing(page)
  await page.getByRole('button', { name: 'عرض النص' }).click()
  expect(await latin(), 'text').toEqual([])
  await page.keyboard.press('Escape')
  await openPlayerOptions(page, true)
  expect(await latin(), 'player').toEqual([])
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: /تغيير القارئ/ }).click()
  expect(await latin()).toEqual([])
})

test('English screens have English headings', async ({ page }) => {
  for (const p of PAGES) {
    await open(page, p)
    for (const h of await page.locator('h1, h2').allInnerTexts()) expect(h, p).not.toMatch(/[\u0600-\u06FF]/)
  }
})

test('changing language keeps the recitation going and is remembered', async ({ page }) => {
  await open(page, '/surah/18')
  await playButton(page).click()
  await playing(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'العربية' }).click()
  await expect(page).toHaveURL(/\/ar\/settings$/)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await playing(page)
  expect((await audio(page)).paused).toBe(false)
  await expect(dock(page)).toContainText('سورة الكهف')
  await expect(dock(page)).toContainText('مشاري العفاسي')
  await page.goto('/surah/36')
  await expect(page).toHaveURL(/\/ar\/surah\/36$/)
})

for (const width of [320, 390, 768, 1280]) {
  test(`nothing runs off the side at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const p of both) {
      await open(page, p)
      const over = await page.evaluate(() => {
        const w = document.documentElement.clientWidth
        return [...document.querySelectorAll('main *, header *, footer *')]
          .filter((el) => el.checkVisibility() && !el.closest('.sr-only, .rail'))
          .filter((el) => {
            const b = el.getBoundingClientRect()
            return b.width > 0 && (b.right > w + 1 || b.left < -1)
          })
          .map((el) => el.className.toString().slice(0, 60))
          .slice(0, 3)
      })
      expect(over, p).toEqual([])
    }
  })
}

test('pages do not jump while loading', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shift: number }
    w.shift = 0
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.shift += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  for (const p of both) {
    await open(page, p)
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => (window as unknown as { shift: number }).shift), p).toBeLessThan(0.05)
  }
})

const problems = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].target} ${v.nodes[0].failureSummary}`)

for (const scheme of ['light', 'dark'] as const) {
  for (const p of [...PAGES, '/ar/surah/18', '/ar/reciter/118']) {
    test(`accessibility: ${p} in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await open(page, p)
      if (p === '/page/562') await expect(page.locator('.mushaf-line')).toHaveCount(13)
      if (p.includes('surah/')) {
        await page.locator('#v1 .verse-ar').click()
        await playing(page)
      }
      await page.waitForTimeout(250) // colour transitions
      expect(await problems(page)).toEqual([])
    })
  }

  test(`accessibility: dialogs in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await open(page, '/surah/18')
    await page.locator('#v1 .verse-ar').click()
    await playing(page)
    for (const name of [/Change reciter/, 'Text display', 'Verse 1']) {
      await page.getByRole('button', { name, exact: typeof name === 'string' }).first().click()
      await page.waitForTimeout(300)
      expect(await problems(page), String(name)).toEqual([])
      await page.keyboard.press('Escape')
    }
    await openPlayerOptions(page)
    await page.waitForTimeout(500)
    expect(await problems(page), 'options').toEqual([])
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await page.waitForTimeout(400)
    expect(await problems(page), 'full screen').toEqual([])
  })
}

test('everything works from the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page, '/surah/112')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.getByRole('button', { name: /Change reciter/ }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Change reciter/ })).toBeFocused()
  await playButton(page).focus()
  await page.keyboard.press('Enter')
  await playing(page)
  await page.evaluate(() => (document.activeElement as HTMLElement).blur())
  await page.keyboard.press('Space')
  await expect(dock(page)).toHaveAttribute('data-status', 'paused')
})

test('Back returns to the same place in a list', async ({ page }) => {
  await open(page, '/surahs')
  await page.getByRole('link', { name: /Ar-Rahman/ }).scrollIntoViewIfNeeded()
  await page.waitForTimeout(200)
  const y = await page.evaluate(() => scrollY)
  await page.getByRole('link', { name: /Ar-Rahman/ }).click()
  await expect(page).toHaveURL(/surah\/55/)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goBack()
  await expect(page).toHaveURL(/surahs$/)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, -1)
})

test('search finds surahs, reciters and verses in both languages', async ({ page }) => {
  const box = page.getByRole('searchbox')
  await open(page, '/search')
  await box.fill('rahman')
  await expect(page.getByRole('link', { name: /Ar-Rahman/ })).toBeVisible()
  await box.fill('السديس')
  await expect(page.getByRole('link', { name: /Al-Sudais/ })).toBeVisible()
  await box.fill('2:255')
  await page.getByRole('link', { name: 'Surah Al-Baqarah, verse 255' }).click()
  await expect(page.locator('#v255')).toBeInViewport()
})
