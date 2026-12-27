// Serves dist/ the way Cloudflare Pages does: clean addresses, _redirects,
// and the nearest 404.html with a real 404 status.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const ROOT = path.resolve('dist')
const PORT = Number(process.env.PORT ?? 4173)
const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png',
  webp: 'image/webp', woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain', webmanifest: 'application/manifest+json',
}
const rules = readFileSync(`${ROOT}/_redirects`, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [from, to, status] = line.split(' ')
    const keys = []
    const re = new RegExp(`^${from.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)'))}$`)
    return { re, keys, to, status: Number(status) }
  })
const isFile = (f) => f.startsWith(ROOT) && existsSync(f) && statSync(f).isFile()

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    const p = decodeURIComponent(url.pathname)
    const send = (file, status = 200) => {
      res.writeHead(status, { 'content-type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream' })
      createReadStream(file).pipe(res)
    }
    const go = (to, status) => (res.writeHead(status, { location: to }), res.end())

    for (const r of rules) {
      const m = r.re.exec(p)
      if (m) return go(r.keys.reduce((to, k, i) => to.replace(`:${k}`, m[i + 1]), r.to), r.status)
    }
    if (p.endsWith('.html')) return go(p.replace(/(\/index)?\.html$/, '') || '/', 308)
    if (p !== '/' && p.endsWith('/')) return go(p.slice(0, -1) + url.search, 308)
    const file = [path.join(ROOT, p), path.join(ROOT, `${p}.html`), path.join(ROOT, p, 'index.html')].find(isFile)
    if (file) return send(file)
    for (let dir = path.join(ROOT, p); dir.startsWith(ROOT); dir = path.dirname(dir)) {
      if (isFile(path.join(dir, '404.html'))) return send(path.join(dir, '404.html'), 404)
    }
    res.writeHead(404).end()
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}`))
