// Stops the build if a page would be hard to find: a missing or repeated title,
// a link that leads nowhere, or a page that no link leads to.
import { readdirSync, readFileSync, existsSync } from 'node:fs'

const DIST = 'dist'
const SITE = 'https://quran.4ys.org'
const problems = []
const files = readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith('.html') && !['404.html', 'app.html'].includes(f) && f !== 'ar/404.html')
const addressOf = (f) => `/${f.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '')}`
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&')

const pages = new Map()
const titles = new Map()
const descriptions = new Map()
for (const f of files) {
  const html = readFileSync(`${DIST}/${f}`, 'utf8')
  const url = addressOf(f)
  const bad = (what) => problems.push(`${url}: ${what}`)
  const links = [...html.matchAll(/<a [^>]*?href="(\/[^"#?]*)/g)].map((m) => m[1])
  const hidden = html.includes('name="robots" content="noindex"')
  pages.set(url, { links, hidden })
  if (hidden) continue
  const title = decode(/<title>(.*?)<\/title>/.exec(html)?.[1] ?? '')
  const description = decode(/name="description" content="(.*?)"/.exec(html)?.[1] ?? '')
  if (!title) bad('no title')
  if (/(Tilawah|تلاوة).*\| (Tilawah|تلاوة)/.test(title)) bad(`name twice in the title: ${title}`)
  if (title.length > 65) bad(`title is ${title.length} letters: ${title}`)
  if (description.length < 60 || description.length > 175) bad(`description is ${description.length} letters`)
  if (titles.has(title)) bad(`same title as ${titles.get(title)}`)
  if (descriptions.has(description)) bad(`same description as ${descriptions.get(description)}`)
  titles.set(title, url)
  descriptions.set(description, url)
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) bad('needs exactly one main heading')
  if (!html.includes(`<link rel="canonical" href="${SITE}${url}" />`)) bad('wrong canonical address')
  for (const l of ['en', 'ar', 'x-default']) if (!html.includes(`hreflang="${l}"`)) bad(`no ${l} alternate`)
  const image = /property="og:image" content="([^"]*)"/.exec(html)?.[1]?.replace(SITE, '')
  if (!image || !existsSync(`${DIST}${image}`)) bad('share image is missing')
  const data = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)?.[1]
  try {
    const json = JSON.parse(data)
    for (const item of json.itemListElement ?? []) if (!item.name || !item.item.startsWith(SITE)) bad('broken breadcrumb')
  } catch {
    bad('no structured data')
  }
}

for (const [url, { links }] of pages) for (const l of new Set(links)) if (!pages.has(l)) problems.push(`${url}: link to ${l} leads nowhere`)

// Follow links the way a search engine does.
const reached = new Set(['/'])
const depth = new Map([['/', 0]])
for (const url of reached) for (const l of pages.get(url)?.links ?? []) if (pages.has(l) && !reached.has(l)) (reached.add(l), depth.set(l, depth.get(url) + 1))
for (const [url, { hidden }] of pages) if (!hidden && !reached.has(url)) problems.push(`${url}: no link leads here`)

const listed = readdirSync(DIST).filter((f) => /^sitemap-.*\.xml$/.test(f)).flatMap((f) => [...readFileSync(`${DIST}/${f}`, 'utf8').matchAll(/<loc>([^<]*)/g)].map((m) => m[1].replace(SITE, '') || '/'))
const shown = [...pages].filter(([, p]) => !p.hidden).map(([u]) => u)
for (const u of shown) if (!listed.includes(u)) problems.push(`${u}: not in the sitemap`)
for (const u of listed) if (!pages.has(u) || pages.get(u).hidden) problems.push(`${u}: in the sitemap but not a page`)

if (problems.length) {
  console.error(`${problems.length} problems for search engines:\n${problems.slice(0, 40).join('\n')}`)
  process.exit(1)
}
console.log(`Search check passed: ${shown.length} pages, the furthest ${Math.max(...depth.values())} links from the front page`)
