// Generates public/sitemap.xml. Runs automatically before build (prebuild).
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const SITE = 'https://quran.4ys.org'
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sitemap.xml')

const paths = ['/', '/reciters', '/surahs', '/famous', '/favorites', '/recent']
for (let n = 1; n <= 114; n++) paths.push(`/surah/${n}`)
for (let j = 1; j <= 30; j++) paths.push(`/juz/${j}`)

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
