// Downloads reciter photos into public/reciters/{slug}.jpg.
//
// Run locally (you have open network):  node scripts/fetch-reciter-images.mjs
// Then commit the images. Missing/failed entries simply fall back to the
// generated geometric avatar in the app, so partial coverage is fine.
//
// SOURCES maps the slugs used in src/data/reciterImages.ts to an image URL.
// The defaults use Wikimedia Commons (Special:FilePath redirects to the file).
// Verify/replace any that 404 — names on Commons change. Add more freely.

import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'reciters')

const commons = (file, width = 480) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`

/** slug -> image URL (edit/extend as needed). */
const SOURCES = {
  sudais: commons('Abdul Rahman Al-Sudais (cropped).jpg'),
  shuraim: commons('Saud Al-Shuraim.jpg'),
  alafasy: commons('Mishary Rashid Alafasy.jpg'),
  ajmi: commons('Ahmad bin Ali Al-Ajmi.jpg'),
  dosari: commons('Yasser Al-Dosari.jpg'),
  maher: commons('Maher Al Mueaqly.jpg'),
  husary: commons('Mahmoud Khalil Al-Hussary.jpg'),
  minshawi: commons('Mohamed Siddiq El-Minshawi.jpg'),
  abdulbasit: commons('Abdul Basit Abdus Samad.jpg'),
  budair: commons('Ahmad Al-Hudhaify.jpg'),
}

async function fetchOne(slug, url) {
  try {
    const res = await fetch(url, { redirect: 'follow' })
    if (!res.ok) return { slug, ok: false, reason: `HTTP ${res.status}` }
    const type = res.headers.get('content-type') || ''
    if (!type.startsWith('image/')) return { slug, ok: false, reason: `not image (${type})` }
    const buf = Buffer.from(await res.arrayBuffer())
    await writeFile(path.join(OUT, `${slug}.jpg`), buf)
    return { slug, ok: true, bytes: buf.length }
  } catch (e) {
    return { slug, ok: false, reason: String(e?.message || e) }
  }
}

async function main() {
  await mkdir(OUT, { recursive: true })
  const results = await Promise.all(Object.entries(SOURCES).map(([s, u]) => fetchOne(s, u)))
  let ok = 0
  for (const r of results) {
    if (r.ok) {
      ok++
      console.log(`✓ ${r.slug}.jpg (${(r.bytes / 1024).toFixed(0)} KB)`)
    } else {
      console.warn(`✗ ${r.slug}: ${r.reason}`)
    }
  }
  console.log(`\n${ok}/${results.length} downloaded → ${OUT}`)
  console.log('Reciters without an image use the geometric avatar automatically.')
}

main()
