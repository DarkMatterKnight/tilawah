// Turns the built app into real pages: one HTML file per address and language,
// then the sitemap, redirects for old addresses, and the service worker.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { generateSW } from 'workbox-build'

const DIST = 'dist'
const SERVER = 'node_modules/.tilawah-server'
const { fontUrl, headFor, href, indexedPaths, prepareData, renderPage } = await import(pathToFileURL(path.resolve(SERVER, 'server.js')))
const json = async (file) => JSON.parse(await readFile(file, 'utf8'))

const texts = await Promise.all(Array.from({ length: 114 }, (_, i) => json(`public/data/surah/${i + 1}.json`)))
prepareData(await json('public/data/reciters.json'), texts)

// Cloudflare's Rocket Loader delays scripts unless they say otherwise. Ours set
// the theme before anything is drawn, so waiting would show the wrong one.
const template = (await readFile(`${DIST}/index.html`, 'utf8')).replace(/<script(?=[\s>])/g, '<script data-cfasync="false"')
const assets = await readdir(`${DIST}/assets`)
const font = (name) => {
  const file = assets.find((f) => f.startsWith(name) && f.endsWith('.woff2'))
  if (!file) throw new Error(`Font not found: ${name}`)
  return `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${file}" />`
}
const FONTS = {
  en: [font('readex-pro-latin-wght'), font('amiri-quran-arabic')],
  ar: [font('readex-pro-arabic-wght'), font('amiri-quran-arabic')],
}
const data = (file) => `<link rel="preload" as="fetch" crossorigin href="/data/${file}.json" />`

async function page(url, file, { empty = false } = {}) {
  const { lang, head, html } = renderPage(url)
  // Every page has one heading; a page that failed to render has none.
  if (!empty && !/<h1/.test(html)) throw new Error(`${url} was built without its content`)
  const surah = /\/surah\/(\d+)$/.exec(url)
  const mushaf = /\/page\/(\d+)$/.exec(url)
  const preload = [...FONTS[lang], data('reciters'), ...(surah ? [data(`surah/${surah[1]}`)] : [])]
  if (mushaf) preload.push(data(`page/${mushaf[1]}`), `<link rel="preload" as="font" type="font/woff2" crossorigin href="${fontUrl(mushaf[1])}" />`)
  const out = template
    .replace('<html lang="en" dir="ltr"', `<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`)
    .replace('<!--head-->', () => [empty ? '<title>Tilawah</title>' : head, ...preload].join('\n    '))
    .replace('<!--app-->', () => (empty ? '' : html))
  const target = path.join(DIST, file)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, out)
}

const indexed = indexedPaths()
let pages = 0
for (const lang of ['en', 'ar']) {
  for (const p of [...indexed, '/library', '/settings', '/search', '/404']) {
    const url = href(p, lang)
    await page(url, url === '/' ? 'index.html' : `${url.slice(1)}.html`)
    pages++
  }
}
// What the service worker shows for a page it has never seen while offline.
await page('/', 'app.html', { empty: true })

const SITE = 'https://quran.4ys.org'
const entry = (p) =>
  ['en', 'ar']
    .map(
      (lang) =>
        `<url><loc>${SITE}${href(p, lang)}</loc>` +
        ['en', 'ar'].map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${href(p, l)}"/>`).join('') +
        '</url>',
    )
    .join('\n')
await writeFile(
  `${DIST}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${indexed.map(entry).join('\n')}\n</urlset>\n`,
)

const juz = await json('src/data/juz.json')
await writeFile(
  `${DIST}/_redirects`,
  [
    '/favorites /library 301',
    '/recent /library 301',
    '/famous /reciters 301',
    ...juz.map(([s, v], i) => `/juz/${i + 1} /surah/${s}?v=${v} 301`),
    // The earlier site gave Mishary Alafasy an address of its own.
    '/reciter/-1001 /reciter/123 301',
    '/surah/:surah/-1001 /surah/:surah?r=123 301',
    '/surah/:surah/:reciter /surah/:surah?r=:reciter 301',
    // Images that earlier links and installed copies may still ask for.
    '/og.png /share/tilawah.jpg 301',
    '/favicon.svg /favicon.png 301',
    '/icon-192.svg /icon-192.png 301',
    '/icon-512.svg /icon-512.png 301',
  ].join('\n') + '\n',
)

const { count, size, warnings } = await generateSW({
  globDirectory: DIST,
  swDest: `${DIST}/sw.js`,
  globPatterns: ['assets/*.{js,css,woff2}', 'data/**/*.json', '*.png', 'app.html', 'manifest.webmanifest'],
  // Only the scripts the two interface languages use.
  globIgnores: ['assets/*-{vietnamese,extra,latin-ext}-*', 'assets/amiri-quran-latin*', 'data/page/*'],
  dontCacheBustURLsMatching: /^assets\//,
  // Cloudflare serves app.html at /app.
  manifestTransforms: [(entries) => ({ manifest: entries.map((e) => (e.url === 'app.html' ? { ...e, url: 'app' } : e)), warnings: [] })],
  inlineWorkboxRuntime: true,
  sourcemap: false,
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  runtimeCaching: [
    {
      // Mushaf pages that were opened once can be read offline.
      urlPattern: ({ url }) => url.pathname.startsWith('/data/page/') || url.pathname.startsWith('/fonts/quran/'),
      handler: 'CacheFirst',
      options: { cacheName: 'mushaf', expiration: { maxEntries: 1300 }, cacheableResponse: { statuses: [200] } },
    },
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/(covers|reciters)\//.test(url.pathname),
      handler: 'StaleWhileRevalidate',
      options: { cacheName: 'covers', expiration: { maxEntries: 500 }, cacheableResponse: { statuses: [200] } },
    },
    {
      // Pages come from the network whenever there is one, so an update is
      // never hidden behind an old copy.
      urlPattern: ({ request }) => request.mode === 'navigate',
      handler: 'NetworkFirst',
      options: {
        cacheName: 'pages',
        networkTimeoutSeconds: 4,
        expiration: { maxEntries: 30 },
        cacheableResponse: { statuses: [200] },
        precacheFallback: { fallbackURL: 'app' },
      },
    },
  ],
})
if (warnings.length) throw new Error(warnings.join('\n'))
await rm(SERVER, { recursive: true, force: true })
console.log(`${pages} pages, ${indexed.length * 2} in the sitemap; offline copy ${count} files, ${(size / 1e6).toFixed(1)} MB`)
