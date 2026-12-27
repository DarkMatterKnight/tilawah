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

// The pages of the Mushaf. Its fonts number the words of each page in order, so
// a missing, repeated or misplaced word always breaks the sequence.
const starts = JSON.parse(readFileSync('src/data/pages.json', 'utf8'))
const seen = []
const names = []
let basmalas = 0
for (let p = 1; p <= 604; p++) {
  const rows = JSON.parse(readFileSync(`public/data/page/${p}.json`, 'utf8'))
  if (rows.length > 15) problems.push(`Page ${p} has ${rows.length} rows`)
  const lines = rows.filter(Array.isArray)
  let glyphs = ''
  lines.flat().forEach(([surah, ayah, words, end]) => {
    glyphs += words + (end ?? '')
    if (end) seen.push(`${surah}:${ayah}`)
  })
  glyphs = glyphs.replaceAll(" ", "") // one follows each quarter mark
  if (![...glyphs].every((c, i) => c.codePointAt(0) === glyphs.codePointAt(0) + i)) problems.push(`Page ${p}: words are out of order`)
  if (`${lines[0][0].slice(0, 2)}` !== `${starts[p - 1]}`) problems.push(`Page ${p} starts at the wrong verse`)
  if (!lines.at(-1).at(-1)[3]) problems.push(`Page ${p} ends in the middle of a verse`)
  rows.forEach((r) => (r === 0 ? basmalas++ : !Array.isArray(r) && names.push(r)))
}
const expected = AYAH_COUNTS.flatMap((count, i) => Array.from({ length: count }, (_, a) => `${i + 1}:${a + 1}`))
if (seen.join() !== expected.join()) problems.push('The pages do not hold every verse once, in order')
if (names.join() !== AYAH_COUNTS.map((_, i) => i + 1).join()) problems.push('The pages do not name every surah once, in order')
if (basmalas !== 112) problems.push(`Expected 112 basmalas on the pages, found ${basmalas}`)

if (total !== 6236) problems.push(`Expected 6236 verses, checked ${total}`)
if (problems.length) {
  console.error(`Quran text check FAILED\n${problems.slice(0, 20).join('\n')}`)
  process.exit(1)
}
console.log(`Quran text check passed: ${total} verses match both sources, and all are in place on 604 pages`)
