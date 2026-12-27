import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, open, test } from './fixtures'

const json = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
const reciters = json('public/data/reciters.json') as [number, string, string][]
const photo = (id: number) => `public/reciters/${id}.webp`

test('every photo belongs to one reciter and is a sensible file', () => {
  const ids = new Set(reciters.map((r) => String(r[0])))
  const files = readdirSync('public/reciters').filter((f) => f.endsWith('.webp'))
  expect(files.length).toBeGreaterThan(215)
  const seen = new Map<string, string>()
  for (const f of files) {
    const data = readFileSync(`public/reciters/${f}`)
    expect(ids.has(f.replace('.webp', '')), f).toBe(true)
    expect(data.length, f).toBeGreaterThan(1500)
    expect(data.length, f).toBeLessThan(40_000)
    const hash = createHash('sha256').update(data).digest('hex')
    expect(seen.get(hash), `${f} is the same photo as another reciter's`).toBeUndefined()
    seen.set(hash, f)
  }
  for (const id of json('src/data/portraits.json')) expect(existsSync(photo(id)), String(id)).toBe(true)
  // The list names the reciter too, so a wrong number stands out.
  const listed = json('scripts/portraits.json').photos as Record<string, { name: string }>
  for (const [id, p] of Object.entries(listed)) expect(p.name).toBe(reciters.find((r) => String(r[0]) === id)![1])
})

test('every reciter has a photo or a name portrait', async ({ page }) => {
  await open(page, '/reciters')
  const shown = await page.locator('main li a').evaluateAll((links) =>
    links.map((a) => ({ id: a.getAttribute('href')!.split('/').pop()!, kind: a.querySelector('[data-portrait]')?.getAttribute('data-portrait') })),
  )
  expect(new Set(shown.map((s) => s.id)).size).toBe(reciters.length)
  for (const s of shown) expect(s.kind, s.id).toBe(existsSync(photo(Number(s.id))) ? 'photo' : 'name')
})

test('a photo that fails to load becomes a name portrait', async ({ page }) => {
  await page.route(/\/reciters\/.*\.webp/, (route) => route.abort())
  await open(page, '/reciter/123')
  await expect(page.locator('main [data-portrait="name"]')).toContainText('العفاسي')
})
