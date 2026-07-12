// One-time preprocessing: converts downloaded QUL (Tarteel Quranic Universal
// Library) resource dumps into small per-surah static JSON files the app can
// lazily fetch. Not run automatically on build (unlike gen-sitemap.mjs) —
// run manually whenever /resources gains a new curated reciter, then commit
// the output under public/data/curated/.
//
// Source layout expected per reciter, under RESOURCES_DIR:
//   surah-recitation-<dir>/surah.json    { "<n>": { audio_url, duration } }
//   surah-recitation-<dir>/segments.json { "<surah>:<ayah>": { timestamp_from, timestamp_to, ... } }

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const RESOURCES_DIR = path.join(ROOT, 'resources')
const OUT_DIR = path.join(ROOT, 'public', 'data', 'curated')

// slug: our app-facing id (must match CURATED_RECITERS in src/lib/api/curatedRecitations.ts)
// dir: the resources/surah-recitation-<dir> folder name
const RECITERS = [
  { slug: 'alafasy', dir: 'mishari-rashid-al-afasy-streaming' },
  { slug: 'maher-al-muaiqly', dir: 'maher-al-muaiqly' },
]

async function readJson(p) {
  return JSON.parse(await readFile(p, 'utf8'))
}

async function processReciter({ slug, dir }) {
  const base = path.join(RESOURCES_DIR, `surah-recitation-${dir}`)
  const surahMeta = await readJson(path.join(base, 'surah.json'))
  const segments = await readJson(path.join(base, 'segments.json'))

  // Group segment entries ("12:5" -> {...}) by surah number.
  const bySurah = new Map()
  for (const [key, entry] of Object.entries(segments)) {
    const [surahStr, ayahStr] = key.split(':')
    const surah = Number(surahStr)
    const ayah = Number(ayahStr)
    if (!Number.isFinite(surah) || !Number.isFinite(ayah)) continue
    if (!bySurah.has(surah)) bySurah.set(surah, [])
    bySurah.get(surah).push({ ayah, entry })
  }

  const outDir = path.join(OUT_DIR, slug)
  await mkdir(outDir, { recursive: true })

  let written = 0
  for (let n = 1; n <= 114; n++) {
    const meta = surahMeta[String(n)]
    const ayahEntries = (bySurah.get(n) ?? []).sort((a, b) => a.ayah - b.ayah)
    if (!meta || ayahEntries.length === 0) {
      console.warn(`  ${slug}: no data for surah ${n}, skipping`)
      continue
    }

    const timings = []
    for (const { ayah, entry } of ayahEntries) {
      let ms = entry.timestamp_from
      // One known degenerate case (Alafasy 1:1): timestamp_from >= timestamp_to.
      // Ayah 1 of any surah legitimately starts at 0 anyway.
      if (typeof ms !== 'number' || ms >= entry.timestamp_to) {
        ms = ayah === 1 ? 0 : (timings[timings.length - 1]?.time ?? 0) * 1000
      }
      timings.push({ ayah, time: ms / 1000 })
    }

    const out = { audioUrl: meta.audio_url, timings }
    await writeFile(path.join(outDir, `${n}.json`), JSON.stringify(out))
    written++
  }
  console.log(`${slug}: wrote ${written}/114 surah files -> ${outDir}`)
}

for (const r of RECITERS) {
  await processReciter(r)
}
