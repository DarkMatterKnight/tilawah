// Downloads the Quran text and writes it to public/data/surah/{n}.json.
// Run by hand when a source publishes a correction; the output is committed.
//
//   Arabic:       Tanzil Uthmani text (tanzil.net), used verbatim, CC BY 3.0
//   Checked with: the Uthmani text published by quran.com
//   Translation:  Saheeh International, as published by quran.com
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { AYAH_COUNTS, normalizeAyah } from './lib/quran.mjs'

const get = async (url, as = 'json') => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res[as]()
}

const [tanzil, second, translation, juzs] = await Promise.all([
  get('https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=true&tatweel=true&quranType=uthmani&outType=txt-2&agree=true', 'text'),
  get('https://api.quran.com/api/v4/quran/verses/uthmani'),
  get('https://api.quran.com/api/v4/quran/translations/20'),
  get('https://api.quran.com/api/v4/juzs'),
])

// Tanzil prints the opening basmala on the first line of a surah. It is not
// part of the verse (except in Al-Fatihah), so it is separated here and the
// app shows it on its own line. The verse itself is untouched.
const letters = (t) => t.replace(/[^\u0621-\u064A\u0671]/g, '').replace(/ـ/g, '')
const splitBasmala = (text) => {
  const words = text.split(' ')
  if (letters(words.slice(0, 4).join('')) !== 'بسمٱللهٱلرحمنٱلرحيم') throw new Error(`No basmala in: ${text}`)
  return words.slice(4).join(' ')
}

const surahs = AYAH_COUNTS.map(() => ({ ar: [], en: [] }))
for (const line of tanzil.split('\n')) {
  const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line.trim())
  if (!m) continue
  const [, s, a, text] = m
  surahs[s - 1].ar.push(a === '1' && s !== '1' && s !== '9' ? splitBasmala(text) : text)
}

let i = 0
for (const s of surahs) {
  for (let a = 0; a < s.ar.length; a++, i++) {
    s.en.push(translation.translations[i].text.replace(/<sup.*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
  }
}

const reference = {}
for (const v of second.verses) {
  const [s] = v.verse_key.split(':')
  ;(reference[s] ??= []).push(createHash('sha256').update(normalizeAyah(v.text_uthmani)).digest('hex').slice(0, 16))
}

const seen = new Map()
for (const j of juzs.juzs) {
  const [s, range] = Object.entries(j.verse_mapping).sort((x, y) => x[0] - y[0])[0]
  seen.set(j.juz_number, [Number(s), Number(range.split('-')[0])])
}

await mkdir('public/data/surah', { recursive: true })
await Promise.all(surahs.map((s, n) => writeFile(`public/data/surah/${n + 1}.json`, JSON.stringify(s))))
await writeFile('scripts/reference/uthmani-hashes.json', JSON.stringify(reference))
await writeFile('src/data/juz.json', JSON.stringify([...seen.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1])))
console.log(`Wrote ${i} verses in ${surahs.length} surahs, ${seen.size} juz`)
