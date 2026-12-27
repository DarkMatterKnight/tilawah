import { getSurah, SURAHS } from '@/data/surahs'
import { count, num } from './i18n'
import { firstOn, PAGE_COUNT } from './pages'
import { findReciter, useReciters, type Lang } from './reciters'
import { href, type Location } from './router'

export const SITE = 'https://quran.4ys.org'

export interface Head {
  title: string
  description: string
  /** Absolute address, or null for pages that shouldn't be indexed. */
  canonical: string | null
  alternates: Record<Lang, string>
  image: string
  jsonLd: object | null
}

const crumbs = (lang: Lang, items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + href(path, lang) })),
})

/** Title, description and sharing details for any address. */
export function headFor({ lang, path }: Location): Head {
  const ar = lang === 'ar'
  const reciters = useReciters.getState().list.length
  const brand = ar ? 'تلاوة' : 'Tilawah'
  const base = {
    canonical: SITE + href(path, lang),
    alternates: { en: SITE + href(path, 'en'), ar: SITE + href(path, 'ar') },
    image: `${SITE}/share/tilawah.jpg`,
    jsonLd: null as object | null,
  }
  const page = (title: string, description: string, more: Partial<Head> = {}): Head => ({
    ...base,
    title: `${title} | ${brand}`,
    description,
    ...more,
  })

  const [, section, id] = path.split('/')
  if (path === '/') {
    return {
      ...base,
      title: ar ? 'تلاوة | استمع إلى القرآن الكريم مع تتبّع الآيات' : 'Tilawah | Listen to the Quran and follow every verse',
      description: ar
        ? `استمع إلى القرآن الكريم بأصوات ${count(reciters, 'surah', 'ar').split(' ')[0]} قارئاً، وتابع كل آية أثناء تلاوتها. مجاناً وبلا حساب.`
        : `Listen to all 114 surahs from ${reciters} reciters and follow every verse as it is recited, in Arabic and English. Free, no account.`,
      jsonLd: { '@context': 'https://schema.org', '@type': 'WebSite', name: brand, alternateName: ar ? 'Tilawah' : 'تلاوة', url: base.canonical, inLanguage: lang },
    }
  }
  const surah = section === 'surah' ? getSurah(Number(id)) : undefined
  if (surah) {
    const facts = `${count(surah.ayahCount, 'verse', lang)}`
    return page(
      ar ? `سورة ${surah.nameArabic} استماع وقراءة` : `Surah ${surah.nameTransliteration} (${surah.nameEnglish}): listen and read`,
      ar
        ? `استمع إلى سورة ${surah.nameArabic} كاملة (${facts}) بصوت قارئك المفضّل، واقرأها بالرسم العثماني مع تتبّع الآيات.`
        : `Listen to Surah ${surah.nameTransliteration}, ${surah.nameEnglish}, from the reciter you prefer. Read all ${facts} in Arabic with English translation as they are recited.`,
      {
        image: `${SITE}/share/surah-${surah.number}.jpg`,
        jsonLd: crumbs(lang, [
          [ar ? 'السور' : 'Surahs', '/surahs'],
          [ar ? `سورة ${surah.nameArabic}` : `Surah ${surah.nameTransliteration}`, path],
        ]),
      },
    )
  }
  const number = section === 'page' && /^[1-9]\d*$/.test(id ?? '') ? Number(id) : 0
  if (number && number <= PAGE_COUNT) {
    const s = getSurah(firstOn(number)[0])!
    return page(
      ar ? `الصفحة ${num(number, 'ar')} من المصحف، سورة ${s.nameArabic}` : `Page ${number} of the Quran, Surah ${s.nameTransliteration}`,
      ar
        ? `اقرأ الصفحة ${num(number, 'ar')} من مصحف المدينة كما طُبعت، واستمع إليها بصوت قارئك المفضّل.`
        : `Read page ${number} of the Madinah Mushaf line for line as it is printed, and listen to it from the reciter you prefer.`,
      { image: `${SITE}/share/surah-${s.number}.jpg` },
    )
  }
  const reciter = section === 'reciter' ? findReciter(Number(id)) : undefined
  if (reciter) {
    const total = Math.max(...reciter.narrations.map((n) => n.surahs.length))
    const name = reciter.name[lang]
    return page(
      ar ? `${name}: تلاوات القرآن الكريم` : `${name}: Quran recitation`,
      ar
        ? `استمع إلى تلاوات القارئ ${name}: ${count(total, 'surah', 'ar')} و${count(reciter.narrations.length, 'narration', 'ar')}، مع تتبّع الآيات.`
        : `Listen to ${name} reciting ${total === 114 ? 'the complete Quran' : count(total, 'surah', 'en')}. ${count(reciter.narrations.length, 'narration', 'en')}, with the text to follow along.`,
      {
        jsonLd: crumbs(lang, [
          [ar ? 'القرّاء' : 'Reciters', '/reciters'],
          [name, path],
        ]),
      },
    )
  }
  if (!id && section === 'surahs') {
    return page(
      ar ? 'سور القرآن الكريم' : 'All 114 surahs',
      ar ? 'جميع سور القرآن الكريم الـ١١٤ والأجزاء الثلاثون، للاستماع والقراءة.' : 'All 114 surahs and 30 juz of the Quran, to listen to and read.',
    )
  }
  if (!id && section === 'reciters') {
    return page(
      ar ? 'قرّاء القرآن الكريم' : 'Quran reciters',
      ar ? 'اختر من أشهر قرّاء القرآن الكريم، برواياتهم المختلفة.' : `Choose from ${reciters} Quran reciters, including Hafs, Warsh and Qalun narrations.`,
    )
  }
  if (!id && section === 'about') {
    return page(
      ar ? 'عن الموقع والمصادر' : 'About and sources',
      ar ? 'مصادر النص والتلاوات والصور في موقع تلاوة.' : 'Where the text, recordings and portraits on Tilawah come from.',
    )
  }
  const personal: Record<string, [string, string]> = { library: ['Library', 'مكتبتي'], settings: ['Settings', 'الإعدادات'], search: ['Search', 'بحث'] }
  const title = !id && personal[section] ? personal[section][ar ? 1 : 0] : ar ? 'الصفحة غير موجودة' : 'Page not found'
  return page(title, '', { canonical: null })
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** The same details as HTML, for pre-built pages. */
export function headHtml(h: Head, lang: Lang): string {
  const meta = (attr: string, key: string, value: string) => `<meta ${attr}="${key}" content="${escape(value)}" />`
  return [
    `<title>${escape(h.title)}</title>`,
    h.description && meta('name', 'description', h.description),
    ...(h.canonical
      ? [
          `<link rel="canonical" href="${h.canonical}" />`,
          `<link rel="alternate" hreflang="en" href="${h.alternates.en}" />`,
          `<link rel="alternate" hreflang="ar" href="${h.alternates.ar}" />`,
          `<link rel="alternate" hreflang="x-default" href="${h.alternates.en}" />`,
          meta('property', 'og:url', h.canonical),
        ]
      : [meta('name', 'robots', 'noindex')]),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', lang === 'ar' ? 'تلاوة' : 'Tilawah'),
    meta('property', 'og:locale', lang === 'ar' ? 'ar_SA' : 'en_US'),
    meta('property', 'og:title', h.title),
    h.description && meta('property', 'og:description', h.description),
    meta('property', 'og:image', h.image),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('name', 'twitter:card', 'summary_large_image'),
    h.jsonLd && `<script type="application/ld+json">${JSON.stringify(h.jsonLd).replace(/</g, '\\u003c')}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ')
}

/** Every address worth pre-building, without the language prefix. */
export const indexedPaths = (): string[] => [
  '/',
  '/surahs',
  '/reciters',
  '/about',
  ...SURAHS.map((s) => `/surah/${s.number}`),
  ...useReciters.getState().list.map((r) => `/reciter/${r.id}`),
  ...Array.from({ length: PAGE_COUNT }, (_, i) => `/page/${i + 1}`),
]
