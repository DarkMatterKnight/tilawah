// Fails the build if the bundled Quran text is incomplete or differs from the
// second published source in any verse. Works offline.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { AYAH_COUNTS, normalizeAyah } from './lib/quran.mjs'

const reference = JSON.parse(readFileSync('scripts/reference/uthmani-hashes.json', 'utf8'))
const problems = []
let total = 0

AYAH_COUNTS.forEach((count, i) => {
  const n = i + 1
  const { ar, en } = JSON.parse(readFileSync(`public/data/surah/${n}.json`, 'utf8'))
  if (ar.length !== count || en.length !== count || reference[n].length !== count) {
    problems.push(`Surah ${n}: expected ${count} verses, found ${ar.length} Arabic and ${en.length} translated`)
    return
  }
  ar.forEach((text, a) => {
    total++
    const hash = createHash('sha256').update(normalizeAyah(text)).digest('hex').slice(0, 16)
    if (hash !== reference[n][a]) problems.push(`${n}:${a + 1} differs from the second source`)
    if (!en[a]) problems.push(`${n}:${a + 1} has no translation`)
  })
})

if (total !== 6236) problems.push(`Expected 6236 verses, checked ${total}`)
if (problems.length) {
  console.error(`Quran text check FAILED\n${problems.slice(0, 20).join('\n')}`)
  process.exit(1)
}
console.log(`Quran text check passed: ${total} verses match both sources`)
