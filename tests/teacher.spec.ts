import { audio, expect, open, playing, test } from './fixtures'

test('a teacher makes a link and a student only presses Start', async ({ context, hosts }) => {
  Object.assign(hosts, { verseSeconds: 1, seconds: 30 })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const teacher = await context.newPage()
  await teacher.addInitScript(() => delete (Navigator.prototype as { share?: unknown }).share)
  await open(teacher, '/memorise')
  await expect(teacher.getByText('For teachers and parents')).toBeVisible()
  await teacher.getByRole('link', { name: /Al-Ikhlas/ }).click()
  await expect(teacher).toHaveURL(/\/memorise\/112$/)
  for (const [label, value] of [['From verse', '2'], ['To verse', '3'], ['Repeat each verse', '2']]) {
    await teacher.getByRole('spinbutton', { name: label }).fill(value)
    await teacher.getByRole('spinbutton', { name: label }).press('Tab')
  }
  await teacher.getByRole('switch', { name: 'Hide the text' }).click()
  await teacher.getByRole('button', { name: /Change reciter/ }).click()
  await teacher.getByRole('dialog').getByRole('button', { name: "Hafs 'an 'Asim, Teaching" }).first().click()
  await teacher.getByRole('button', { name: 'Send this plan as a link' }).click()
  await expect(teacher.getByText('Link copied')).toBeVisible()
  const link = await teacher.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/\/memorise\/112\?v=2-3&n=\d+&x=2&r=1&h=1$/)

  // A student who has never been here.
  const student = await context.browser()!.newContext({ locale: 'en-GB', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  for (const [url, handler] of [
    [/^https?:\/\/(?!localhost)/, (r: import('@playwright/test').Route) => r.abort()],
  ] as const) await student.route(url, handler)
  const page = await student.newPage()
  await open(page, link)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Memorise Surah Al-Ikhlas')
  await expect(page.getByText('Verses 2 to 3')).toBeVisible()
  await expect(page.getByText('Each verse 2 times')).toBeVisible()
  await expect(page.getByText('The text is hidden until tapped')).toBeVisible()
  await expect(page.locator('.verse')).toHaveCount(2)
  await expect(page.getByRole('spinbutton')).toHaveCount(0) // nothing to fill in
  await student.close()
})

test('the link plays exactly what it says and stops', async ({ page, hosts }) => {
  Object.assign(hosts, { verseSeconds: 1, seconds: 30 })
  await open(page, '/ar/memorise/112?v=2-3&n=118&x=2&r=1&h=1')
  await expect(page.getByRole('button', { name: /تغيير القارئ/ })).toContainText('محمود خليل الحصري')
  await page.getByRole('button', { name: 'ابدأ' }).click()
  await playing(page)
  expect((await audio(page)).src).toMatch(/husary/i)
  await expect(page.locator('[data-loop^="2.1.1"]')).toBeVisible()
  await expect(page.locator('.verse .veiled')).toHaveCount(2)
  await expect(page.locator('[data-loop^="3.2.1"]')).toBeVisible({ timeout: 8000 })
  await expect(page.locator('section[data-status]')).toHaveAttribute('data-status', 'paused', { timeout: 5000 })
})

test('a damaged link opens the ordinary page, never a wrong plan', async ({ page }) => {
  for (const q of ['v=0-3', 'v=3-1', 'v=1-999', 'v=abc', 'v=1-2&x=500', 'v=1-2&r=-1', 'v=%3Cscript%3E', 'x=3']) {
    await open(page, `/memorise/112?${q}`)
    await expect(page.getByRole('spinbutton', { name: 'From verse' }), q).toHaveValue('1')
    await expect(page.getByRole('spinbutton', { name: 'To verse' }), q).toHaveValue('4')
  }
  // A reciter who no longer exists: the listener's own is used instead.
  await open(page, '/memorise/112?v=1-2&n=99999999')
  await expect(page.getByRole('button', { name: /Change reciter/ })).toContainText('Mishary Alafasy')
  for (const p of ['/memorise/0', '/memorise/115', '/memorise/x', '/reciter/102/1', '/reciter/1/18', '/riwayat/none']) expect((await page.goto(p))!.status(), p).toBe(404)
})

test('the plan can be sent from the surah page too', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => delete (Navigator.prototype as { share?: unknown }).share)
  await open(page, '/surah/18')
  await page.getByRole('button', { name: 'Memorise', exact: true }).click()
  await page.getByRole('button', { name: 'Send this plan as a link' }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('/memorise/18?v=1-5&n=123&x=3&r=1')
})
