import { readFileSync } from 'node:fs'
import { expect, open, test } from './fixtures'

const text = (n: number) => (JSON.parse(readFileSync(`public/data/surah/${n}.json`, 'utf8')) as { ar: string[] }).ar
const title = (html: string) => /<title>(.*?)<\/title>/.exec(html)![1]

test('Arabic titles use the words Arabic speakers search for', async ({ request }) => {
  for (const [url, words] of [
    ['/ar', 'القرآن الكريم مكتوب كاملاً'],
    ['/ar/surah/18', 'سورة الكهف مكتوبة كاملة بالتشكيل'],
    ['/ar/juz/30', 'جزء عم مكتوب كامل'],
    ['/ar/juz/18', 'الجزء الثامن عشر من القرآن الكريم مكتوب كامل'],
    ['/ar/ayat-al-kursi', 'آية الكرسي مكتوبة كاملة'],
    ['/ar/reciter/102/18', 'سورة الكهف بصوت ماهر المعيقلي'],
    ['/ar/memorise', 'موقع تكرار الآيات للحفظ'],
    ['/ar/short-surahs', 'قصار السور مكتوبة'],
    ['/ar/teaching', 'المصحف المعلّم'],
    ['/ar/riwayat/warsh', 'برواية ورش عن نافع'],
    ['/ar/surahs', 'سور القرآن الكريم بالترتيب مع عدد الآيات'],
    ['/ar/page/71', 'صفحة ٧١ من القرآن الكريم'],
  ]) {
    const html = await (await request.get(url)).text()
    expect(title(html), url).toContain(words)
    expect(title(html), url).not.toMatch(/[A-Za-z]/)
    expect(html, url).toContain('/share/ar/')
  }
})

test('a surah page answers how many verses, which juz and which pages, in correct Arabic', async ({ page }) => {
  await open(page, '/ar/surah/18')
  await expect(page.getByText('عدد آياتها ١١٠. تقع في الجزء الخامس عشر والجزء السادس عشر، من الصفحة ٢٩٣ إلى الصفحة ٣٠٤')).toBeVisible()
  await open(page, '/ar/surah/112')
  await expect(page.getByText('تقع في الجزء الثلاثين، في الصفحة ٦٠٤')).toBeVisible()
  await open(page, '/ar/juz/30')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الجزء الثلاثون')
  await open(page, '/ar/reciter/102')
  await expect(page.locator('body')).not.toContainText('روايات')
})

test('a juz page has the whole text, exactly', async ({ page }) => {
  await open(page, '/ar/juz/30')
  await expect(page.locator('.mushaf-part')).toHaveCount(564)
  for (const [n, v] of [[78, 1], [96, 19], [114, 6]]) await expect(page.locator(`[data-verse="${n}:${v}"]`)).toContainText(text(n)[v - 1])
  await open(page, '/ar/short-surahs')
  await expect(page.locator('main h2')).toHaveCount(22)
  await expect(page.locator('[data-verse="93:1"]')).toContainText(text(93)[0])
})

test('the verses of Sakinah are the six that use the word', async ({ page }) => {
  const plain = (s: string) => s.replace(/[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g, '')
  const all = Array.from({ length: 114 }, (_, i) => i + 1).flatMap((n) => text(n).flatMap((t, i) => (/سكين[ةت]/.test(plain(t)) ? [`${n}:${i + 1}`] : [])))
  await open(page, '/ar/ayat-as-sakinah')
  await expect(page.locator('.verse')).toHaveCount(6)
  expect(all).toEqual(['2:248', '9:26', '9:40', '48:4', '48:18', '48:26'])
  await expect(page.locator('.verse').nth(5)).toContainText(text(48)[25])
})

test('search understands how people ask in Arabic', async ({ page }) => {
  await open(page, '/ar/search')
  const box = page.getByRole('searchbox')
  for (const [q, href] of [
    ['سورة الكهف بصوت ماهر المعيقلي', '/ar/surah/18?n=102'],
    ['البقرة المنشاوي', '/ar/surah/2?n=112'],
    ['يس بصوت الشيخ السديس', '/ar/surah/36?n=54'],
    ['سورة الملك مكتوبة كاملة بخط كبير', '/ar/surah/67'],
    ['كم عدد ايات سورة البقرة', '/ar/surah/2'],
    ['كم صفحة سورة الكهف', '/ar/surah/18'],
    ['في اي جزء سورة يوسف', '/ar/surah/12'],
    ['الجزء الثامن عشر', '/ar/juz/18'],
    ['جزء تبارك مكتوب', '/ar/juz/29'],
    ['المعوذتين', '/ar/al-muawwidhat'],
    ['اواخر سورة الحشر مكتوبة', '/ar/last-verses-of-al-hashr'],
    ['اخر ايتين من سورة البقرة', '/ar/last-two-verses-of-al-baqarah'],
    ['ايات السكينة', '/ar/ayat-as-sakinah'],
  ]) {
    await box.fill(q)
    await expect(page.locator(`main a[href="${href}"]`).first(), q).toBeVisible()
  }
  await open(page, '/search')
  await page.getByRole('searchbox').fill('kahf by sudais')
  await expect(page.locator('main a[href="/surah/18?n=54"]')).toBeVisible()
})
