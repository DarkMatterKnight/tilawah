// Downloads the page layout of the Madinah Mushaf (1421 AH edition): which
// words are on which line of which page. Run by hand; the result is committed
// and checked by verify-text.mjs on every build: node scripts/build-pages.mjs
import { mkdir, writeFile } from 'node:fs/promises'

const get = async (url, tries = 5) => {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      return await res.json()
    } catch (e) {
      if (i === tries) throw e
      await new Promise((r) => setTimeout(r, i * 1000))
    }
  }
}

const chapters = {}
const queue = Array.from({ length: 114 }, (_, i) => i + 1)
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      chapters[c] = []
      for (let page = 1; page; ) {
        const d = await get(
          `https://api.quran.com/api/v4/verses/by_chapter/${c}?words=true&per_page=50&page=${page}&mushaf=1&word_fields=code_v2,line_v2,v2_page`,
        )
        chapters[c].push(...d.verses)
        page = d.pagination.next_page
      }
    }
  }),
)

const pages = Array.from({ length: 604 }, () => new Map())
for (let c = 1; c <= 114; c++) {
  for (const v of chapters[c]) {
    for (const w of v.words) {
      const lines = pages[w.v2_page - 1]
      if (!lines.has(w.line_v2)) lines.set(w.line_v2, [])
      lines.get(w.line_v2).push({ surah: c, ayah: v.verse_number, code: w.code_v2, end: w.char_type_name === 'end' })
    }
  }
}

// On these pages the source puts one word a line too early. Measured in the
// page's own font, that line is 17.3 to 18.4 wide and the next 13.3 to 14.1;
// with the word moved, both are 15.5 to 15.9 like every other full line.
for (const [page, line] of [[27, 14], [177, 11], [400, 5], [443, 12]]) {
  const lines = pages[page - 1]
  lines.get(line + 1).unshift(lines.get(line).pop())
}

await mkdir('public/data/page', { recursive: true })
const starts = []
const headless = []
const all = []
await Promise.all(
  pages.map(async (lines, i) => {
    const rows = []
    const order = [...lines.keys()].sort((a, b) => a - b)
    starts[i] = [lines.get(order[0])[0].surah, lines.get(order[0])[0].ayah]
    let before = 0
    for (const at of order) {
      const line = []
      const first = lines.get(at)[0]
      const opens = first.ayah === 1 && (at === order[0] || lines.get(before).at(-1).surah !== first.surah)
      if (opens) {
        // The name can be on the last line of the page before.
        const room = at - before - 1
        const basmala = first.surah !== 1 && first.surah !== 9
        if (room >= (basmala ? 2 : 1)) rows.push(first.surah)
        else headless.push([i, first.surah])
        if (basmala) rows.push(0)
      }
      before = at
      for (const w of lines.get(at)) {
        const last = line[line.length - 1]
        if (last && last[0] === w.surah && last[1] === w.ayah && last.length === 3) {
          if (w.end) last.push(w.code)
          else last[2] += w.code
        } else line.push(w.end ? [w.surah, w.ayah, '', w.code] : [w.surah, w.ayah, w.code])
      }
      rows.push(line)
    }
    all[i] = rows
  }),
)
for (const [i, surah] of headless) all[i - 1].push(surah)
await Promise.all(all.map((rows, i) => writeFile(`public/data/page/${i + 1}.json`, JSON.stringify(rows))))
await writeFile('src/data/pages.json', JSON.stringify(starts))
console.log(`${all.length} pages written; most rows on one page: ${Math.max(...all.map((r) => r.length))}`)
