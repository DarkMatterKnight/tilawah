import { test as base, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

/** Seconds of silence, so tests hear nothing but the player behaves normally. */
function silence(seconds: number): Buffer {
  const rate = 8000
  const buf = Buffer.alloc(44 + seconds * rate, 128)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + seconds * rate, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(rate, 24)
  buf.writeUInt32LE(rate, 28)
  buf.writeUInt16LE(1, 32)
  buf.writeUInt16LE(8, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(seconds * rate, 40)
  return buf
}

export interface Hosts {
  /** Set to make every recording fail. */
  audioDown: boolean
  /** Set to make the Mushaf's page fonts fail. */
  fontsDown: boolean
  /** Length of every fake recording. */
  seconds: number
  /** Seconds each verse lasts, after a 2-second basmala. */
  verseSeconds: number
  requested: string[]
}

const verses = (n: number) => (JSON.parse(readFileSync(`public/data/surah/${n}.json`, 'utf8')) as { ar: string[] }).ar.length

/** Replaces every outside service, so results don't depend on the network. */
export const test = base.extend<{ hosts: Hosts }>({
  hosts: [
    async ({ context }, use) => {
      const hosts: Hosts = { audioDown: false, fontsDown: false, seconds: 60, verseSeconds: 3, requested: [] }
      await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort())
      await context.route(/mp3quran\.net\/.*\.mp3/, (route) => {
        hosts.requested.push(route.request().url())
        if (hosts.audioDown) return route.abort()
        const body = silence(hosts.seconds)
        const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '')
        const from = range ? Number(range[1]) : 0
        const to = range?.[2] ? Number(range[2]) : body.length - 1
        return route.fulfill({
          status: 206,
          contentType: 'audio/wav',
          headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${body.length}`, 'access-control-allow-origin': '*' },
          body: body.subarray(from, to + 1),
        })
      })
      // Any font will do: tests check what happens, not the lettering.
      await context.route(/verses\.quran\.foundation/, (route) =>
        hosts.fontsDown
          ? route.abort()
          : route.fulfill({
              path: 'node_modules/@fontsource/amiri-quran/files/amiri-quran-latin-400-normal.woff2',
              contentType: 'font/woff2',
              headers: { 'access-control-allow-origin': '*' },
            }),
      )
      await context.route(/ayat_timing/, (route) => {
        const q = new URL(route.request().url()).searchParams
        const count = verses(Number(q.get('surah')))
        const step = hosts.verseSeconds * 1000
        const list = [{ ayah: 0, start_time: 0, end_time: 2000 }]
        for (let i = 0; i < count; i++) list.push({ ayah: i + 1, start_time: 2000 + i * step, end_time: 2000 + (i + 1) * step })
        // Narration 95 has no timings at the source.
        return route.fulfill({ json: q.get('read') === '95' ? [] : list, headers: { 'access-control-allow-origin': '*' } })
      })
      await use(hosts)
    },
    { auto: true },
  ],
})

export { expect }

export async function open(page: Page, url: string) {
  await page.goto(url)
  await page.waitForSelector('html.ready')
}

export const dock = (page: Page) => page.locator('section[data-status]')
export const reciting = (page: Page) => page.locator('.verse[aria-current]')
export const playButton = (page: Page) => page.locator('[data-play]')

/** On phones, more controls are one step away in the full-screen player. */
export async function openPlayerOptions(page: Page, ar = false) {
  await dock(page).locator('button').filter({ hasText: ar ? 'سورة' : 'Surah' }).click()
  await page.getByRole('button', { name: ar ? 'خيارات المشغّل' : 'Player options' }).click()
}

export const audio = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector('audio')!
    return { src: el.src, time: el.currentTime, paused: el.paused, muted: el.muted }
  })

export const playing = (page: Page) => expect(dock(page)).toHaveAttribute('data-status', 'playing')
