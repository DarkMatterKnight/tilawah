// Downloads the photos listed in scripts/portraits.json, crops each to the face
// and makes them small. Run by hand; the results are committed:
// node scripts/build-portraits.mjs
import { readFile, rm, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const SIZE = 320
const { source, photos } = JSON.parse(await readFile('scripts/portraits.json', 'utf8'))
const before = JSON.parse(await readFile('src/data/portraits.json', 'utf8').catch(() => '[]'))
const known = new Set(JSON.parse(await readFile('public/data/reciters.json', 'utf8')).map((r) => String(r[0])))
const ids = Object.keys(photos)
const stray = ids.filter((id) => !known.has(id))
if (stray.length) throw new Error(`No such reciter: ${stray}`)
const files = ids.map((id) => photos[id].file)
const twice = files.filter((f, i) => files.indexOf(f) !== i)
if (twice.length) throw new Error(`One photo for two people: ${twice}`)

const get = async (url, tries = 4) => {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      return Buffer.from(await res.arrayBuffer())
    } catch (e) {
      if (i === tries) throw e
      await new Promise((r) => setTimeout(r, i * 1000))
    }
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const queue = [...ids]
let total = 0
await Promise.all(
  Array.from({ length: 4 }, async () => {
    const page = await browser.newPage()
    for (let id = queue.shift(); id; id = queue.shift()) {
      const { file, crop } = photos[id]
      const data = await get(source + encodeURIComponent(file))
      const out = await page.evaluate(
        async ([b64, [x, y, s], size]) => {
          const blob = await (await fetch(`data:application/octet-stream;base64,${b64}`)).blob()
          const img = await createImageBitmap(blob)
          const side = Math.min(s * img.width, img.width, img.height)
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = size
          const ctx = canvas.getContext('2d')
          ctx.imageSmoothingQuality = 'high'
          ctx.fillStyle = '#e5e5ea' // behind cut-out photos
          ctx.fillRect(0, 0, size, size)
          ctx.drawImage(img, Math.min(x * img.width, img.width - side), Math.min(y * img.height, img.height - side), side, side, 0, 0, size, size)
          return canvas.toDataURL('image/webp', 0.78).split(',')[1]
        },
        [data.toString('base64'), crop, SIZE],
      )
      const webp = Buffer.from(out, 'base64')
      total += webp.length
      await writeFile(`public/reciters/${id}.webp`, webp)
    }
  }),
)
await browser.close()
for (const id of before) if (!photos[id]) await rm(`public/reciters/${id}.webp`, { force: true })
await writeFile('src/data/portraits.json', `${JSON.stringify(ids.map(Number))}\n`)
console.log(`${ids.length} photos, ${(total / 1e6).toFixed(1)} MB`)
