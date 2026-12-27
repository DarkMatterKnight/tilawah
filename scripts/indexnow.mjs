// Tells Bing, Yandex and others which pages changed, through IndexNow.
// The key is public on purpose: it only shows the site is ours.
const KEY = '18dbb65c4cfbf855c646cc3f48f837f1'
const HOST = 'quran.4ys.org'
const DRY = process.argv.includes('--dry')

const text = async (url) => {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.text()
}
const locs = (xml) => [...xml.matchAll(/<(?:url|sitemap)><loc>([^<]*)<\/loc>(?:<lastmod>([^<]*))?/g)].map((m) => ({ url: m[1], date: m[2] ?? '' }))

const maps = locs(await text(`https://${HOST}/sitemap.xml`))
const pages = (await Promise.all(maps.map(async (m) => locs(await text(m.url))))).flat()
const newest = pages.map((p) => p.date).sort().at(-1)
const recent = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10)
if (!newest || newest < recent) {
  console.log('No page changed in the last three days')
  process.exit(0)
}
const urlList = pages.filter((p) => p.date === newest).map((p) => p.url)
console.log(`${urlList.length} pages changed on ${newest}`)
if (!DRY) {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urlList.slice(0, 10_000) }),
  })
  console.log(`IndexNow answered ${res.status}`)
  if (res.status >= 400) process.exit(1)
}
