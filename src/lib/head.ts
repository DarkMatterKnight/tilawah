import { getSurah, SURAHS } from '@/data/surahs'
import { PASSAGES, SURAH_ALIASES } from '@/data/aliases'
import { count, num } from './i18n'
import { firstOn, juzName, juzOf, juzPages, juzParts, PAGE_COUNT, versesOn } from './pages'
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

/** What people most often type for a surah we spell another way. */
const TYPED: Record<number, string> = { 36: 'Yaseen', 56: 'Waqiah', 73: 'Muzammil', 78: 'Amma', 108: 'Kausar' }

/** Search results cut titles at about 60 letters, so the least useful part goes first. */
const LIMIT = 60
const fit = (...options: string[]) => options.find((o) => o.length <= LIMIT) ?? options[options.length - 1]
/** Whole sentences, as many as fit. */
const sentences = (...parts: string[]) => parts.reduce((all, p) => (all && all.length + p.length + 1 > 158 ? all : all ? `${all} ${p}` : p), '')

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
    title: fit(`${title} | ${brand}`, title),
    description,
    ...more,
  })

  const home: [string, string] = [ar ? 'الرئيسية' : 'Home', '/']
  const surahsPage: [string, string] = [ar ? 'السور' : 'Surahs', '/surahs']
  const surahCrumb = (n: number): [string, string] => [
    ar ? `سورة ${getSurah(n)!.nameArabic}` : `Surah ${getSurah(n)!.nameTransliteration}`,
    `/surah/${n}`,
  ]

  const [, section, id] = path.split('/')
  if (path === '/') {
    return {
      ...base,
      title: ar ? 'تلاوة | القرآن الكريم استماع وقراءة مع تتبّع الآيات' : 'Tilawah | Listen to the Quran and follow every verse',
      description: ar
        ? sentences(
            `استمع إلى القرآن الكريم كاملاً بصوت ${num(reciters, 'ar')} قارئاً، وتابع كل آية أثناء تلاوتها.`,
            'اقرأ المصحف واحفظ وحمّل التلاوات mp3.',
            'مجاناً وبلا إعلانات ولا حساب.',
          )
        : sentences(
            `Listen to all 114 surahs from ${reciters} reciters and follow every verse as it is recited.`,
            'Read, memorise and download.',
            'Free, no ads, no account.',
          ),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${SITE}/#website`,
            name: brand,
            alternateName: [ar ? 'Tilawah' : 'تلاوة', 'quran.4ys.org'],
            url: `${SITE}/`,
            inLanguage: lang,
            publisher: { '@id': `${SITE}/#publisher` },
          },
          {
            '@type': 'Organization',
            '@id': `${SITE}/#publisher`,
            name: brand,
            url: `${SITE}/`,
            logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png`, width: 512, height: 512 },
          },
        ],
      },
    }
  }
  const surah = section === 'surah' ? getSurah(Number(id)) : undefined
  if (surah) {
    const verses = count(surah.ayahCount, 'verse', lang)
    const typed = TYPED[surah.number]
    const name = `Surah ${surah.nameTransliteration}${typed ? ` (${typed})` : ''}`
    const able = useReciters.getState().list.filter((r) => r.narrations.some((n) => n.surahs.includes(surah.number))).length
    const [from, to] = [juzOf(surah.number, 1), juzOf(surah.number, surah.ayahCount)]
    const juz = from === to ? num(from, lang) : `${num(from, lang)}–${num(to, lang)}`
    const others = (SURAH_ALIASES[surah.number] ?? []).filter((n) => /[a-z]/i.test(n)).slice(0, 3)
    return page(
      ar
        ? `سورة ${surah.nameArabic} مكتوبة كاملة: قراءة واستماع`
        : fit(`${name}${surah.nameEnglish === surah.nameTransliteration ? '' : `, ${surah.nameEnglish}`}: Read and Listen`, `${name}: Read and Listen`),
      ar
        ? sentences(
            `سورة ${surah.nameArabic} مكتوبة بالرسم العثماني والتشكيل، ${verses}، ${surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}، الجزء ${juz}.`,
            `استمع إليها بصوت ${num(able, 'ar')} قارئاً مع تتبّع الآيات، أو حمّلها mp3.`,
          )
        : sentences(
            `Read Surah ${surah.nameTransliteration} in Arabic with English translation and listen to ${able} reciters, verse by verse.`,
            `${verses}, ${surah.revelationType}, juz ${juz}.`,
            others.length ? `Also written ${others.join(', ')}.` : '',
          ).trim(),
      { image: `${SITE}/share/surah-${surah.number}.jpg`, jsonLd: crumbs(lang, [surahsPage, surahCrumb(surah.number)]) },
    )
  }
  const juz = section === 'juz' && /^([1-9]|[12]\d|30)$/.test(id ?? '') ? Number(id) : 0
  if (juz) {
    const parts = juzParts(juz)
    const [first, last] = juzPages(juz)
    const known = juzName(juz, lang)
    const ends = [parts[0], parts[parts.length - 1]].map((p) => surahCrumb(p.surah)[0])
    return page(
      ar
        ? `الجزء ${num(juz, 'ar')}${known ? ` (${known})` : ''} من القرآن: قراءة واستماع`
        : `Juz ${juz}${known ? ` (${known})` : ''} of the Quran: Read and Listen`,
      ar
        ? sentences(
            `اقرأ الجزء ${num(juz, 'ar')}${known ? ` (${known})` : ''} من القرآن الكريم واستمع إليه بصوت قارئك المفضّل.`,
            ends[0] === ends[1] ? `من ${ends[0]}.` : `من ${ends[0]} إلى ${ends[1]}، الصفحات ${num(first, 'ar')} إلى ${num(last, 'ar')}.`,
          )
        : sentences(
            `Read and listen to juz ${juz}${known ? ` (${known})` : ''} of the Quran from the reciter you prefer.`,
            ends[0] === ends[1] ? `From ${ends[0]}, pages ${first} to ${last}.` : `From ${ends[0]} to ${ends[1]}, pages ${first} to ${last}.`,
          ),
      {
        image: `${SITE}/share/surah-${parts[0].surah}.jpg`,
        jsonLd: crumbs(lang, [surahsPage, [ar ? `الجزء ${num(juz, 'ar')}` : `Juz ${juz}`, path]]),
      },
    )
  }
  const passage = PASSAGES.find((p) => p.slug === section)
  if (passage && !id) {
    const { surah: n, from, to } = passage
    const where = `${num(n, lang)}:${num(from, lang)}${to > from ? `–${num(to, lang)}` : ''}`
    return page(
      ar ? `${passage.name.ar} مكتوبة: قراءة واستماع` : `${passage.name.en} (Quran ${where}): Read and Listen`,
      ar
        ? `${passage.name.ar} مكتوبة بالرسم العثماني والتشكيل (${where}). استمع إليها بصوت قارئك المفضّل، وكرّرها للحفظ.`
        : `${passage.name.en} (Quran ${where}) in Arabic with English translation. Listen from the reciter you prefer and repeat it to memorise.`,
      { image: `${SITE}/share/surah-${n}.jpg`, jsonLd: crumbs(lang, [surahsPage, surahCrumb(n), [passage.name[lang], path]]) },
    )
  }
  const number = section === 'page' && /^[1-9]\d*$/.test(id ?? '') ? Number(id) : 0
  if (number && number <= PAGE_COUNT) {
    const s = getSurah(firstOn(number)[0])!
    return page(
      ar ? `الصفحة ${num(number, 'ar')} من المصحف، سورة ${s.nameArabic}` : `Page ${number} of the Quran, Surah ${s.nameTransliteration}`,
      ar
        ? `الصفحة ${num(number, 'ar')} من مصحف المدينة كما طُبعت، الجزء ${num(juzOf(...firstOn(number)), 'ar')}، ${count(versesOn(number).length, 'verse', 'ar')}. اقرأها واستمع إليها بصوت قارئك المفضّل.`
        : `Page ${number} of the Madinah Mushaf, line for line as it is printed: juz ${juzOf(...firstOn(number))}, ${count(versesOn(number).length, 'verse', 'en')}. Read it and listen from the reciter you prefer.`,
      {
        image: `${SITE}/share/surah-${s.number}.jpg`,
        jsonLd: crumbs(lang, [surahsPage, surahCrumb(s.number), [ar ? `الصفحة ${num(number, 'ar')}` : `Page ${number}`, path]]),
      },
    )
  }
  const reciter = section === 'reciter' ? findReciter(Number(id)) : undefined
  if (reciter) {
    const total = Math.max(...reciter.narrations.map((n) => n.surahs.length))
    const name = reciter.name[lang]
    return page(
      ar
        ? fit(`القارئ ${name}: القرآن الكريم استماع وتحميل`, `${name}: القرآن استماع وتحميل`)
        : fit(`${name}: Quran Recitation, Listen and Download`, `${name}: Quran Recitation`),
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
      ar ? 'سور القرآن الكريم كاملة: قراءة واستماع' : 'All 114 Surahs of the Quran: Read and Listen',
      ar
        ? 'قائمة سور القرآن الكريم الـ١١٤ والأجزاء الثلاثين، بالرسم العثماني، للقراءة والاستماع مع تتبّع الآيات.'
        : 'The full list of the 114 surahs and 30 juz of the Quran, in Arabic with English translation, to read and listen to.',
      { jsonLd: crumbs(lang, [home, surahsPage]) },
    )
  }
  if (!id && section === 'reciters') {
    return page(
      ar ? 'قرّاء القرآن الكريم: استماع وتحميل' : `${reciters} Quran Reciters: Listen and Download`,
      ar
        ? `استمع إلى ${num(reciters, 'ar')} من قرّاء القرآن الكريم، منهم العفاسي والسديس وعبد الباسط والحصري والمنشاوي، بروايات حفص وورش وقالون وغيرها.`
        : `Choose from ${reciters} Quran reciters, including Alafasy, Al-Sudais, Abdul Basit, Al-Husary and El-Minshawi, in Hafs, Warsh, Qalun and more.`,
      { jsonLd: crumbs(lang, [home, [ar ? 'القرّاء' : 'Reciters', '/reciters']]) },
    )
  }
  if (!id && section === 'about') {
    return page(
      ar ? 'عن الموقع والمصادر' : 'About and sources',
      ar
        ? 'من أين يأتي نص القرآن والترجمة والتلاوات وتوقيت الآيات وصور القرّاء في موقع تلاوة، وكيف يُراجَع النص قبل كل تحديث.'
        : 'Where the Quran text, translation, recordings, verse timings and photos on Tilawah come from, and how the text is checked.',
      { jsonLd: crumbs(lang, [home, [ar ? 'عن الموقع' : 'About', '/about']]) },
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

/** Every address worth finding, without the language prefix, by sitemap. */
export const indexedPaths = (): Record<string, string[]> => ({
  main: ['/', '/surahs', '/reciters', '/about', ...PASSAGES.map((p) => `/${p.slug}`)],
  surahs: SURAHS.map((s) => `/surah/${s.number}`),
  juz: Array.from({ length: 30 }, (_, i) => `/juz/${i + 1}`),
  reciters: useReciters.getState().list.map((r) => `/reciter/${r.id}`),
  mushaf: Array.from({ length: PAGE_COUNT }, (_, i) => `/page/${i + 1}`),
})
