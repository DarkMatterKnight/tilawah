// Generates public/og.png (1200×630) with the preinstalled Chromium.
// Best-effort: if playwright-core / Chromium isn't available, it skips quietly
// so it never breaks a build (the committed og.png is used as-is).
import { writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'og.png')

const html = `<!doctype html><html><head><meta charset="utf-8"/>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Inter:wght@400;700;800&display=swap');
  * { margin:0; box-sizing:border-box; }
  body { width:1200px; height:630px; background:#121317; color:#F2EFEA;
    font-family:Inter,sans-serif; position:relative; overflow:hidden; }
  .glow { position:absolute; inset:0;
    background: radial-gradient(ellipse 70% 60% at 50% -10%, rgba(29,184,138,0.18), transparent 70%); }
  .wrap { position:relative; height:100%; display:flex; flex-direction:column;
    align-items:center; justify-content:center; gap:18px; text-align:center; padding:0 80px; }
  .ar { font-family:'Amiri Quran',serif; font-size:150px; color:#C9A84C; line-height:1; }
  .en { font-size:30px; letter-spacing:14px; text-transform:uppercase; color:#ADA9A2; font-weight:700; }
  .sub { font-size:40px; font-weight:800; margin-top:8px; }
  .meta { font-size:24px; color:#1DB88A; font-weight:700; letter-spacing:1px; }
  .star { position:absolute; width:520px; height:520px; opacity:0.06; }
  .tl { top:-160px; left:-120px; } .br { bottom:-160px; right:-120px; }
</style></head>
<body>
  <div class="glow"></div>
  <svg class="star tl" viewBox="0 0 100 100"><polygon points="50,4 60,32 90,32 66,52 76,84 50,64 24,84 34,52 10,32 40,32" fill="none" stroke="#C9A84C" stroke-width="1.2"/></svg>
  <svg class="star br" viewBox="0 0 100 100"><polygon points="50,4 60,32 90,32 66,52 76,84 50,64 24,84 34,52 10,32 40,32" fill="none" stroke="#1DB88A" stroke-width="1.2"/></svg>
  <div class="wrap">
    <div class="ar">تلاوة</div>
    <div class="en">Tilawah</div>
    <div class="sub">Listen to the Holy Quran</div>
    <div class="meta">150+ reciters · 114 surahs · synced text &amp; translation</div>
  </div>
</body></html>`

async function run() {
  let chromium
  try {
    ;({ chromium } = await import('playwright-core'))
  } catch {
    console.warn('og: playwright-core not installed — skipping (keeping existing og.png)')
    return
  }
  const candidates = [
    process.env.CHROMIUM_PATH,
    '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  ].filter(Boolean)
  const execPath = candidates.find((p) => p && existsSync(p))
  if (!execPath) {
    console.warn('og: no Chromium binary found — skipping')
    return
  }
  const browser = await chromium.launch({ executablePath: execPath })
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.setContent(html, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  const buf = await page.screenshot({ type: 'png' })
  await writeFile(OUT, buf)
  await browser.close()
  console.log(`og.png written → ${OUT}`)
}

run().catch((e) => {
  console.warn('og: generation failed —', e?.message || e)
})
