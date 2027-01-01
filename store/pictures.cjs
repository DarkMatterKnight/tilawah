// Makes the store pictures from the test screenshots: node store/pictures.cjs (needs Playwright)
const { chromium } = require('playwright')
const { readFileSync, mkdirSync } = require('node:fs')
const root = `${__dirname}/..`
const file = (p, type) => `data:${type};base64,${readFileSync(`${root}/${p}`).toString('base64')}`
const font = (n) => file(`app/src/main/res/font/${n}.ttf`, 'font/ttf')
const WORDS = {
  ar: { player: 'تتبّع كل آية أثناء تلاوتها', khatam: 'اختم القرآن بورد كل يوم', page: 'صفحات مصحف المدينة', test: 'اختبر حفظك والآيات مخفية', learn: 'مراجعة يومية لما تحفظ', hear: 'دفتر يساعد المعلّم في التسميع', surah: 'أكثر من ٢٤٠ قارئاً' },
  en: { player: 'Follow every verse as it is recited', khatam: 'Finish the Quran, a part each day', page: 'The pages of the Madinah Mushaf', test: 'Test yourself with the verses hidden', learn: 'A little review every day', hear: 'A notebook for teachers', surah: 'More than 240 reciters' },
}
const css = `@font-face{font-family:R;src:url(${font('readex_semibold')})}@font-face{font-family:Q;src:url(${font('amiri_quran')})}*{margin:0;box-sizing:border-box}body{background:#1b1b21;color:#f2ecdf;font-family:R;overflow:hidden}`
;(async () => {
  const b = await chromium.launch()
  const shoot = async (w, h, html, out) => {
    const p = await b.newPage({ viewport: { width: w, height: h } })
    await p.setContent(`<style>${css}</style>${html}`)
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: `${__dirname}/${out}` })
    await p.close()
  }
  for (const [lang, words] of Object.entries(WORDS)) {
    mkdirSync(`${__dirname}/${lang}`, { recursive: true })
    let n = 1
    for (const [name, text] of Object.entries(words))
      await shoot(1080, 2160, `<div dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="height:2160px;display:flex;flex-direction:column;align-items:center">
        <h1 style="font-size:76px;line-height:1.3;height:330px;padding:0 80px;display:flex;align-items:center;text-align:center;text-wrap:balance">${text}</h1>
        <img src="${file(`app/build/shots/store-${lang}-${name}.png`, 'image/png')}" style="width:900px;border-radius:56px 56px 0 0;border:10px solid #3a3a44;border-bottom:0"></div>`, `${lang}/${n++}-${name}.png`)
    const [title, line] = lang === 'ar' ? ['تلاوة', 'استمع واقرأ واحفظ'] : ['Tilawah', 'Listen, read and memorise']
    await shoot(1024, 500, `<div dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="height:500px;display:flex;align-items:center;justify-content:center;gap:56px"><img src="${file('store/logo.svg', 'image/svg+xml')}" width="380" style="margin:0 -40px"><div><h1 style="font-size:${lang === 'ar' ? 128 : 104}px;line-height:${lang === 'ar' ? 2 : 1.4};font-family:${lang === 'ar' ? 'Q' : 'R'};font-weight:400">${title}</h1><p style="font-size:38px">${line}</p></div></div>`, `${lang}/feature.png`)
  }
  await shoot(512, 512, `<img src="${file('store/logo.svg', 'image/svg+xml')}" width="512" height="512" style="display:block">`, 'icon-512.png')
  await b.close()
})()
