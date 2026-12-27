// Asks the audio host for one surah of every narration the app offers, and for
// every Recitation of the Day. Fails if any of them is missing.
import { readFile } from 'node:fs/promises'

const reciters = JSON.parse(await readFile('public/data/reciters.json', 'utf8'))
const server = new Map()
const checks = []
for (const [, name, , narrations] of reciters) {
  for (const [id, label, , , , url, surahs] of narrations) {
    server.set(id, url)
    checks.push({ url: `${url}${String(surahs ? surahs.at(-1) : 114).padStart(3, '0')}.mp3`, what: `${name}, ${label} (${id})` })
  }
}
const daily = await readFile('src/data/daily.ts', 'utf8')
for (const [, surah, id, what] of daily.matchAll(/\[(\d+), (\d+)\], \/\/ (.+)/g)) {
  checks.push({ url: `${server.get(Number(id))}${surah.padStart(3, '0')}.mp3`, what: `Recitation of the Day: ${what}` })
}

async function ok(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { range: 'bytes=0-1' }, signal: AbortSignal.timeout(20_000) })
      await res.body?.cancel()
      if (res.ok && res.headers.get('content-type')?.startsWith('audio')) return true
      if (res.status === 404) return false
    } catch {
      // Try again: a slow reply is not a missing file.
    }
  }
  return false
}

const total = checks.length
const missing = []
await Promise.all(
  Array.from({ length: 12 }, async () => {
    for (let c = checks.pop(); c; c = checks.pop()) if (!(await ok(c.url))) missing.push(c)
  }),
)
if (missing.length) {
  console.error(`${missing.length} of ${total} recordings are missing:\n${missing.map((m) => `${m.what}  ${m.url}`).join('\n')}`)
  process.exit(1)
}
console.log(`All ${total} recordings are available`)
