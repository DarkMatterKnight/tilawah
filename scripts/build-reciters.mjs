// Refreshes the bundled reciter list: node scripts/build-reciters.mjs
import { writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

const out = await build({ entryPoints: ['src/lib/reciters.ts'], bundle: true, format: 'esm', platform: 'node', write: false, packages: 'external' })
await writeFile('node_modules/.reciters.mjs', out.outputFiles[0].text)
const { parseReciters, pack } = await import(`${process.cwd()}/node_modules/.reciters.mjs`)

const [en, ar] = await Promise.all(
  ['eng', 'ar'].map(async (l) => (await (await fetch(`https://www.mp3quran.net/api/v3/reciters?language=${l}`)).json()).reciters),
)
const list = parseReciters(en, ar)
await writeFile('public/data/reciters.json', JSON.stringify(pack(list)))
const all = list.flatMap((r) => r.narrations)
console.log(`${list.length} reciters, ${all.length} narrations, ${all.filter((n) => n.hafsNumbering).length} use Hafs numbering`)
console.log([...new Set(all.map((n) => `${n.name.en} | ${n.style?.en}`))].sort().join('\n'))
