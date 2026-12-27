import { audio, dock, expect, open, openPlayerOptions, playButton, playing, reciting, test } from './fixtures'

test('switching narration changes the audio at once and keeps the verse', async ({ page }) => {
  await open(page, '/reciter/112')
  await page.getByRole('link', { name: /Al-Kahf The Cave/ }).click()
  await page.getByRole('button', { name: 'Verse 6', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Play from verse 6' }).click()
  await playing(page)
  await expect(reciting(page)).toHaveAttribute('id', 'v6')
  const before = await audio(page)
  expect(before.src).toContain('/muhammad-minshawi/r1/018.mp3')

  await page.getByRole('button', { name: /Change reciter/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: "Hafs 'an 'Asim, Mujawwad" }).first().click()
  await expect.poll(async () => (await audio(page)).src).toContain('/muhammad-minshawi/r2/018.mp3')
  await playing(page)
  await expect(reciting(page)).toHaveAttribute('id', 'v6')
  const after = await audio(page)
  expect(after.time).toBeGreaterThanOrEqual(17) // verse 6 begins at 17 seconds
  expect(after.muted).toBe(false)
  await expect(page.getByRole('button', { name: /Change reciter/ })).toContainText('Mujawwad')
})

test('switching narration on the reciter page changes what is playing', async ({ page }) => {
  await open(page, '/reciter/112')
  await page.getByRole('button', { name: 'Play Surah Al-Ikhlas' }).click()
  await playing(page)
  expect((await audio(page)).src).toContain('/r1/112.mp3')
  await page.locator('label', { hasText: 'Mujawwad' }).click()
  await expect.poll(async () => (await audio(page)).src).toContain('/r2/112.mp3')
  await playing(page)
})

test('no verse is marked during the opening basmala, then each in turn', async ({ page }) => {
  await open(page, '/surah/112')
  await playButton(page).click()
  await playing(page)
  await expect(reciting(page)).toHaveCount(0)
  // Note the audio position at the moment each verse is marked.
  const marks = await page.evaluate(
    () =>
      new Promise<[string, number][]>((done) => {
        const seen: [string, number][] = []
        new MutationObserver((changes) => {
          for (const { target } of changes) {
            const el = target as HTMLElement
            if (el.hasAttribute('aria-current')) seen.push([el.id, document.querySelector('audio')!.currentTime])
          }
          if (seen.length === 3) done(seen)
        }).observe(document.querySelector('ol')!, { subtree: true, attributeFilter: ['aria-current'] })
      }),
  )
  expect(marks.map(([id]) => id)).toEqual(['v1', 'v2', 'v3'])
  marks.forEach(([, time], i) => {
    expect(time).toBeGreaterThanOrEqual(2 + i * 3)
    expect(time).toBeLessThan(2 + i * 3 + 0.2)
  })
})

test('a browser that ignores the first jump still starts at the right verse, silently', async ({ page }) => {
  // What iPhone Safari can do with a freshly loaded recording.
  await page.addInitScript(() => {
    const real = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')!
    let ignored = 0
    Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
      get: real.get,
      set(this: HTMLMediaElement, t: number) {
        if (t > 0 && ignored++ < 2) return
        real.set!.call(this, t)
      },
    })
    ;(window as unknown as { heard: number[] }).heard = []
    document.addEventListener('timeupdate', (e) => {
      const el = e.target as HTMLMediaElement
      if (!el.muted) (window as unknown as { heard: number[] }).heard.push(el.currentTime)
    }, true)
  })
  await open(page, '/surah/18')
  await page.locator('#v6 .verse-ar').click()
  await expect(reciting(page)).toHaveAttribute('id', 'v6')
  await expect.poll(async () => (await audio(page)).muted).toBe(false)
  await page.waitForTimeout(800)
  const heard = await page.evaluate(() => (window as unknown as { heard: number[] }).heard)
  expect(Math.min(...heard)).toBeGreaterThanOrEqual(16.9)
})

test('tapping any verse plays from it', async ({ page }) => {
  await open(page, '/surah/18')
  await page.locator('#v4 .verse-ar').click()
  await playing(page)
  await expect(reciting(page)).toHaveAttribute('id', 'v4')
  await page.locator('#v2 .verse-ar').click()
  await expect(reciting(page)).toHaveAttribute('id', 'v2')
})

test('a verse link opens at that verse, ready to play from it', async ({ page }) => {
  await open(page, '/surah/18?v=10')
  await expect(page.locator('#v10')).toBeInViewport()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('button', { name: 'Play from verse 10' }).first().click()
  await expect(reciting(page)).toHaveAttribute('id', 'v10')
})

test('when the recording cannot load it says so, offers a retry, and stays on the surah', async ({ page, hosts }) => {
  hosts.audioDown = true
  await open(page, '/surah/36')
  await playButton(page).click()
  await expect(dock(page)).toHaveAttribute('data-status', 'failed')
  await expect(page.getByRole('alert')).toHaveText("The recording didn't load.")
  expect(new Set(hosts.requested).size).toBe(1) // never skips to another surah
  hosts.audioDown = false
  await dock(page).getByRole('button', { name: 'Try again' }).click()
  await playing(page)
  expect((await audio(page)).src).toContain('/036.mp3')
})

test('a recording without timings plays, marks nothing and explains why', async ({ page }) => {
  await open(page, '/surah/112?n=95')
  await playButton(page).click()
  await playing(page)
  await page.waitForTimeout(3000)
  await expect(reciting(page)).toHaveCount(0)
  await expect(page.getByText('This narration numbers verses differently here')).toBeVisible()
})

test('Warsh is followed only where its verse numbering matches', async ({ page }) => {
  // 52 is Abdul Basit reciting Warsh.
  await open(page, '/surah/108?n=52')
  await playButton(page).click()
  await expect(reciting(page)).toHaveAttribute('id', 'v1', { timeout: 6000 })
  await expect(page.getByText('The text shown is the Hafs narration.')).toBeVisible()
  await open(page, '/surah/2?n=52')
  await playButton(page).click()
  await expect(page.getByText('This narration numbers verses differently here')).toBeVisible()
  await page.waitForTimeout(2500)
  await expect(reciting(page)).toHaveCount(0)
})

test('the next surah starts by itself and the page follows', async ({ page, hosts }) => {
  hosts.seconds = 4
  hosts.verseSeconds = 0.5
  await open(page, '/surah/112')
  await playButton(page).click()
  await expect(page).toHaveURL(/\/surah\/113$/, { timeout: 12_000 })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Al-Falaq')
  await playing(page)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sama:khatam')!).state.completed)).toEqual([112])
})

test('repeat plays the same surah again; sleep at the end stops there', async ({ page, hosts }) => {
  hosts.seconds = 3
  await open(page, '/surah/112')
  await playButton(page).click()
  await openPlayerOptions(page)
  const options = page.getByRole('dialog', { name: 'Player options' })
  await options.getByRole('switch', { name: 'Repeat this surah' }).click()
  await options.getByRole('button', { name: 'Close' }).click()
  await page.waitForTimeout(4500)
  expect((await audio(page)).src).toContain('/112.mp3')
  await playing(page)
  await page.getByRole('button', { name: 'Player options' }).click()
  await options.getByText('End of surah').click()
  await options.getByRole('button', { name: 'Close' }).click()
  await expect(dock(page)).toHaveAttribute('data-status', 'paused', { timeout: 6000 })
})

test('scrolling by hand stops the page from moving, with a way back', async ({ page }) => {
  await open(page, '/surah/18')
  await page.locator('#v2 .verse-ar').click()
  await playing(page)
  await page.waitForTimeout(900) // let the page settle on the verse
  await page.mouse.wheel(0, 4000)
  const back = page.getByRole('button', { name: /Back to verse/ })
  await expect(back).toBeVisible()
  const y = await page.evaluate(() => scrollY)
  await page.waitForTimeout(3500) // the recitation moves on; the page must not
  expect(await page.evaluate(() => scrollY)).toBe(y)
  await back.click()
  await expect(reciting(page)).toBeInViewport()
})

test('Home offers to continue from the verse where listening stopped', async ({ page }) => {
  await open(page, '/surah/18')
  await page.locator('#v5 .verse-ar').click()
  await expect(reciting(page)).toHaveAttribute('id', 'v5')
  await dock(page).getByRole('button', { name: 'Pause' }).click()
  await open(page, '/')
  await expect(page.getByText('Recited by Mishary Alafasy')).toBeVisible()
  await page.getByRole('button', { name: 'Continue from verse 5' }).click()
  await playing(page)
  expect((await audio(page)).time).toBeGreaterThanOrEqual(14)
})

test('a new visitor hears Mishary Alafasy', async ({ page }) => {
  await open(page, '/surah/1')
  await expect(page.getByRole('button', { name: /Change reciter/ })).toContainText('Mishary Alafasy')
})
