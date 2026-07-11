// Generates public/sitemap.xml. Runs automatically before build (prebuild).
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const SITE = 'https://quran.4ys.org'
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sitemap.xml')

// /favorites and /recent are per-visitor and empty to a crawler — no unique
// content to index, so they're deliberately left out.
const paths = ['/', '/reciters', '/surahs', '/famous']
for (let n = 1; n <= 114; n++) paths.push(`/surah/${n}`)
for (let j = 1; j <= 30; j++) paths.push(`/juz/${j}`)

// Best-effort: one URL per reciter profile — the app's biggest page count by
// far. Never fails the build; falls back to the static routes above if
// mp3quran is unreachable at build time.
try {
  const res = await fetch('https://www.mp3quran.net/api/v3/reciters?language=eng')
  if (res.ok) {
    const json = await res.json()
    for (const r of json.reciters ?? []) {
      if (r?.id != null) paths.push(`/reciter/${r.id}`)
    }
  } else {
    console.warn(`sitemap: mp3quran responded ${res.status} — omitting /reciter/* pages`)
  }
} catch (e) {
  console.warn('sitemap: could not fetch reciter list — omitting /reciter/* pages:', e?.message ?? e)
}

const today = new Date().toISOString().slice(0, 10)
const url = (p) =>
  `  <url>\n    <loc>${SITE}${p}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${p === '/' ? 'daily' : 'weekly'}</changefreq>\n    <priority>${p === '/' ? '1.0' : '0.7'}</priority>\n  </url>`

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(url).join('\n')}
</urlset>
`

await writeFile(OUT, xml)
console.log(`sitemap.xml written with ${paths.length} URLs → ${OUT}`)
