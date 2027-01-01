import { getSurah, SURAHS } from '@/data/surahs'
import { ASKED_RECITERS, ASKED_SURAHS, PASSAGES, RIWAYAT, SURAH_ALIASES } from '@/data/aliases'
import { surahFacts } from '@/components/Related'
import { count, juzLabel, num, translate } from './i18n'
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
    image: `${SITE}/share/${ar ? 'ar/' : ''}tilawah.jpg`,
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

  const [, section, id, extra] = path.split('/')
  if (path === '/') {
    return {
      ...base,
      title: ar ? 'القرآن الكريم مكتوب كاملاً، قراءة واستماع | تلاوة' : 'Tilawah | Listen to the Quran and follow every verse',
      description: ar
        ? sentences(
            `القرآن الكريم مكتوب كاملاً بالتشكيل، واستماع بصوت ${count(reciters, 'reciter', 'ar')} مع تتبّع كل آية.`,
            'مصحف وتكرار للحفظ وتحميل mp3،',
            'مجاناً وبلا إعلانات.',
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
        ? fit(`سورة ${surah.nameArabic} مكتوبة كاملة بالتشكيل، قراءة واستماع`, `سورة ${surah.nameArabic} مكتوبة كاملة بالتشكيل`)
        : fit(`${name}${surah.nameEnglish === surah.nameTransliteration ? '' : `, ${surah.nameEnglish}`}: Read and Listen`, `${name}: Read and Listen`),
      ar
        ? sentences(
            `سورة ${surah.nameArabic} كاملة مكتوبة بالتشكيل وبخط كبير: ${verses}، ${surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}، الجزء ${juz}.`,
            `استمع إليها بصوت ${count(able, 'reciter', 'ar')}، أو كرّرها للحفظ، أو حمّلها mp3.`,
          )
        : sentences(
            `Read Surah ${surah.nameTransliteration} in Arabic with English translation and listen to ${able} reciters, verse by verse.`,
            `${verses}, ${surah.revelationType}, juz ${juz}.`,
            others.length ? `Also written ${others.join(', ')}.` : '',
          ).trim(),
      { image: `${SITE}/share/${ar ? 'ar/' : ''}surah-${surah.number}.jpg`, jsonLd: crumbs(lang, [surahsPage, surahCrumb(surah.number)]) },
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
        ? known
          ? `${known} مكتوب كامل بالتشكيل، ${juzLabel(juz, 'ar')} من القرآن`
          : `${juzLabel(juz, 'ar')} من القرآن الكريم مكتوب كامل، واستماع`
        : `Juz ${juz}${known ? ` (${known})` : ''} of the Quran: Read and Listen`,
      ar
        ? sentences(
            `${juzLabel(juz, 'ar')}${known ? ` (${known})` : ''} من القرآن الكريم مكتوب كامل بالتشكيل، ${count(parts.length, 'surah', 'ar')}، واستماع بصوت قارئك المفضّل.`,
            ends[0] === ends[1] ? `من ${ends[0]}.` : `من ${ends[0]} إلى ${ends[1]}، الصفحات ${num(first, 'ar')} إلى ${num(last, 'ar')}.`,
          )
        : sentences(
            `Read and listen to juz ${juz}${known ? ` (${known})` : ''} of the Quran from the reciter you prefer.`,
            ends[0] === ends[1] ? `From ${ends[0]}, pages ${first} to ${last}.` : `From ${ends[0]} to ${ends[1]}, pages ${first} to ${last}.`,
          ),
      {
        image: `${SITE}/share/${ar ? 'ar/' : ''}surah-${parts[0].surah}.jpg`,
        jsonLd: crumbs(lang, [surahsPage, [juzLabel(juz, lang), path]]),
      },
    )
  }
  const passage = PASSAGES.find((p) => p.slug === section)
  if (passage && !id) {
    const n = passage.parts[0].surah
    const where = [...new Set(passage.parts.map((p) => p.surah))].length > 1
      ? passage.parts.map((p) => (p.from === 1 ? num(p.surah, lang) : `${num(p.surah, lang)}:${num(p.from, lang)}`)).join(ar ? '، ' : ', ')
      : passage.parts.map(({ surah: s, from, to }) => `${num(s, lang)}:${num(from, lang)}${to > from ? `–${num(to, lang)}` : ''}`).join(ar ? '، ' : ', ')
    return page(
      ar
        ? fit(`${passage.name.ar} مكتوبة كاملة بالتشكيل، واستماع وتكرار`, `${passage.name.ar} مكتوبة كاملة بالتشكيل`)
        : fit(`${passage.name.en} (Quran ${where}): Read and Listen`, `${passage.name.en}: Read and Listen`),
      ar
        ? `${passage.name.ar} مكتوبة كاملة بالتشكيل وبخط كبير (${where}). استمع إليها بصوت قارئك المفضّل، وكرّرها للحفظ.`
        : `${passage.name.en} (Quran ${where}) in Arabic with English translation. Listen from the reciter you prefer and repeat it to memorise.`,
      { image: `${SITE}/share/${ar ? 'ar/' : ''}surah-${n}.jpg`, jsonLd: crumbs(lang, [surahsPage, surahCrumb(n), [passage.name[lang], path]]) },
    )
  }
  const number = section === 'page' && /^[1-9]\d*$/.test(id ?? '') ? Number(id) : 0
  if (number && number <= PAGE_COUNT) {
    const s = getSurah(firstOn(number)[0])!
    return page(
      ar ? `صفحة ${num(number, 'ar')} من القرآن الكريم، سورة ${s.nameArabic}` : `Page ${number} of the Quran, Surah ${s.nameTransliteration}`,
      ar
        ? `صفحة ${num(number, 'ar')} من القرآن الكريم كما في مصحف المدينة، ${juzLabel(juzOf(...firstOn(number)), 'ar')}، ${count(versesOn(number).length, 'verse', 'ar')}. اقرأها واستمع إليها بصوت قارئك المفضّل.`
        : `Page ${number} of the Madinah Mushaf, line for line as it is printed: juz ${juzOf(...firstOn(number))}, ${count(versesOn(number).length, 'verse', 'en')}. Read it and listen from the reciter you prefer.`,
      {
        image: `${SITE}/share/${ar ? 'ar/' : ''}surah-${s.number}.jpg`,
        jsonLd: crumbs(lang, [[translate(lang, 'mushafTitle'), '/mushaf'], [ar ? `الصفحة ${num(number, 'ar')}` : `Page ${number}`, path]]),
      },
    )
  }
  const plan = section === 'memorise' && id ? getSurah(Number(id)) : undefined
  if (plan) {
    return page(
      ar ? `سورة ${plan.nameArabic}: تكرار الآيات للحفظ` : `Memorise Surah ${plan.nameTransliteration}: Repeat Each Verse`,
      ar
        ? `احفظ سورة ${plan.nameArabic} بتكرار الآيات: اختر الآيات والقارئ وعدد التكرار، مع وقت للترديد وإخفاء النص. ${count(plan.ayahCount, 'verse', 'ar')}.`
        : `Memorise Surah ${plan.nameTransliteration} by repeating its ${count(plan.ayahCount, 'verse', 'en')}: choose the verses, the reciter and the repeats, with time to recite and the text hidden.`,
      {
        image: `${SITE}/share/${ar ? 'ar/' : ''}surah-${plan.number}.jpg`,
        jsonLd: crumbs(lang, [[translate(lang, 'repeatTitle'), '/memorise'], [surahCrumb(plan.number)[0], path]]),
      },
    )
  }
  const riwayah = section === 'riwayat' && id ? RIWAYAT.find((r) => r.slug === id) : undefined
  if (riwayah) {
    const people = useReciters.getState().list.filter((r) => r.narrations.some((n) => n.name.en === riwayah.en || n.name.en.startsWith(`${riwayah.en},`)))
    const names = people.slice(0, 3).map((r) => r.name[lang])
    return page(
      ar ? `القرآن الكريم برواية ${riwayah.ar}: استماع وتحميل` : `The Quran in ${riwayah.en}: Listen and Download`,
      ar
        ? `استمع إلى القرآن الكريم برواية ${riwayah.ar} وحمّله mp3 بأصوات ${num(people.length, 'ar')} من القرّاء، منهم ${names.join(' و')}.`
        : `Listen to and download the Quran in the narration of ${riwayah.en}, from ${people.length} reciters including ${names.join(', ')}.`,
      { jsonLd: crumbs(lang, [[translate(lang, 'riwayatTitle'), '/riwayat'], [riwayah[lang], path]]) },
    )
  }
  const collections: Record<string, [title: string, description: string]> = {
    memorise: ar
      ? ['موقع تكرار الآيات للحفظ بصوت قارئك المفضّل', 'كرّر آيات القرآن للحفظ: اختر السورة والآيات والقارئ وعدد التكرار، مع وقت للترديد وإخفاء النص. وللمعلّمين رابط جاهز لكل واجب. مجاناً وبلا حساب.']
      : ['Repeat Quran Verses to Memorise Them', 'Repeat any verses of the Quran to memorise them: choose the reciter and the repeats, with time to recite. Teachers can send a ready-made link. Free, no account.'],
    privacy: ar
      ? ['الخصوصية في الموقع والتطبيق', 'ما يحفظه موقع تلاوة وتطبيقه على جهازك، وما يُجلب من الإنترنت، وأذونات التطبيق. بلا حسابات ولا إعلانات ولا بيع للبيانات.']
      : ['Privacy on the Website and in the App', 'What the Tilawah website and Android app keep on your device, what they fetch from the internet, and why the app asks for permissions.'],
    khatam: ar
      ? ['جدول ختم القرآن في رمضان أو في شهر أو أسبوع', 'اختم القرآن الكريم في المدة التي تختارها: ورد يومي بالصفحات، في رمضان أو في شهر أو ١٠ أيام أو أسبوع، قراءة أو استماعاً، مع تذكير يومي. مجاناً.']
      : ['Finish the Quran in Ramadan or Any Number of Days', 'Finish the whole Quran in Ramadan, a month, ten days or a week. Each day has its pages to read or hear, with a daily reminder. Free, no account.'],
    teaching: ar
      ? ['المصحف المعلّم للأطفال والكبار: الحصري والمنشاوي', 'المصحف المعلّم بصوت محمود خليل الحصري ومحمد صديق المنشاوي وغيرهما، تلاوة متأنّية للتعليم والحفظ، استماع وتحميل mp3 مع تتبّع الآيات.']
      : ['Teaching Recitations of the Quran for Children and Adults', 'Slow recitations of the Quran made for learning, by Al-Husary, El-Minshawi and others, with the text to follow and downloads.'],
    'short-surahs': ar
      ? ['قصار السور مكتوبة ومكرّرة للحفظ والأطفال', 'قصار السور مكتوبة كاملة بالتشكيل وبالترتيب، من سورة الضحى إلى سورة الناس، مع الاستماع إلى كل سورة وتكرارها للحفظ. مناسبة للأطفال.']
      : ['Short Surahs to Read, Hear and Memorise', 'The short surahs of the Quran from Ad-Duha to An-Nas, with the full Arabic text. Play each one or repeat it until you know it. Good for children.'],
    mushaf: ar
      ? ['المصحف مكتوب كاملاً: صفحات القرآن الكريم', 'المصحف الشريف مكتوب كاملاً، ٦٠٤ صفحات من مصحف المدينة كما طُبعت سطراً بسطر، مرتّبة حسب الأجزاء، مع التلاوة وتتبّع الآيات.']
      : ['The Whole Quran, Page by Page (Madinah Mushaf)', 'All 604 pages of the Madinah Mushaf, line for line as printed, arranged by juz, with recitation that follows along.'],
    riwayat: ar
      ? ['روايات القرآن الكريم: ورش وقالون والدوري وغيرها', 'استمع إلى القرآن الكريم برواية ورش عن نافع وقالون عن نافع والدوري وشعبة والسوسي وخلف وغيرها، مع قرّاء كل رواية، وحمّل التلاوات mp3.']
      : ['Riwayat of the Quran: Warsh, Qalun, Al-Duri and More', 'Listen to the Quran in the narrations of Warsh, Qalun, Al-Duri, Shu\'bah, Al-Susi, Khalaf and others, with the reciters of each.'],
  }
  if (!id && collections[section]) {
    const [title, description] = collections[section]
    return page(title, description, { jsonLd: crumbs(lang, [home, [title.split(':')[0], path]]) })
  }
  const reciter = section === 'reciter' ? findReciter(Number(id)) : undefined
  const recorded = reciter && ASKED_RECITERS.includes(reciter.id) && ASKED_SURAHS.includes(Number(extra)) ? getSurah(Number(extra)) : undefined
  if (reciter && recorded) {
    const [narration] = reciter.narrations.filter((n) => n.surahs.includes(recorded.number))
    return page(
      ar ? `سورة ${recorded.nameArabic} بصوت ${reciter.name.ar} كاملة` : fit(`Surah ${recorded.nameTransliteration} by ${reciter.name.en}: Listen and Download`, `Surah ${recorded.nameTransliteration} by ${reciter.name.en}`),
      ar
        ? sentences(
            `سورة ${recorded.nameArabic} كاملة بصوت القارئ ${reciter.name.ar}${narration ? ` برواية ${narration.name.ar}` : ''}، استماع مع تتبّع الآيات وتحميل mp3.`,
            surahFacts(recorded, 'ar').split('.')[0].replace(/^.*?، وهي /, 'السورة ') + '.',
          )
        : sentences(
            `Listen to Surah ${recorded.nameTransliteration} recited by ${reciter.name.en}, follow every verse, and download it.`,
            `${count(recorded.ayahCount, 'verse', 'en')}, ${recorded.revelationType}.`,
          ),
      {
        image: `${SITE}/share/${ar ? 'ar/' : ''}surah-${recorded.number}.jpg`,
        jsonLd: crumbs(lang, [[ar ? 'القرّاء' : 'Reciters', '/reciters'], [reciter.name[lang], `/reciter/${reciter.id}`], [surahCrumb(recorded.number)[0], path]]),
      },
    )
  }
  if (reciter) {
    const total = Math.max(...reciter.narrations.map((n) => n.surahs.length))
    const name = reciter.name[lang]
    return page(
      ar
        ? fit(total === 114 ? `القرآن كاملاً بصوت ${name}: استماع وتحميل` : `القرآن الكريم بصوت ${name}: استماع وتحميل`, `القرآن بصوت ${name}`)
        : fit(`${name}: Quran Recitation, Listen and Download`, `${name}: Quran Recitation`),
      ar
        ? `${total === 114 ? 'القرآن الكريم كاملاً' : count(total, 'surah', 'ar')} بصوت القارئ ${name}، ${count(reciter.narrations.length, 'recording', 'ar')}، استماع مباشر وتحميل mp3 مع تتبّع الآيات أثناء التلاوة.`
        : `Listen to ${name} reciting ${total === 114 ? 'the complete Quran' : count(total, 'surah', 'en')}. ${count(reciter.narrations.length, 'recording', 'en')}, with the text to follow along.`,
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
      ar ? 'سور القرآن الكريم بالترتيب مع عدد الآيات' : 'All 114 Surahs of the Quran: Read and Listen',
      ar
        ? 'سور القرآن الكريم بالترتيب من الفاتحة إلى الناس، ١١٤ سورة مع عدد آيات كل سورة، مكتوبة كاملة بالتشكيل للقراءة والاستماع.'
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
  main: [
    '/',
    '/surahs',
    '/reciters',
    '/about',
    '/privacy',
    '/memorise',
    '/khatam',
    '/teaching',
    '/short-surahs',
    '/mushaf',
    '/riwayat',
    ...RIWAYAT.map((r) => `/riwayat/${r.slug}`),
    ...PASSAGES.map((p) => `/${p.slug}`),
  ],
  memorise: SURAHS.map((s) => `/memorise/${s.number}`),
  recordings: useReciters
    .getState()
    .list.filter((r) => ASKED_RECITERS.includes(r.id))
    .flatMap((r) => ASKED_SURAHS.filter((n) => r.narrations.some((x) => x.surahs.includes(n))).map((n) => `/reciter/${r.id}/${n}`)),
  surahs: SURAHS.map((s) => `/surah/${s.number}`),
  juz: Array.from({ length: 30 }, (_, i) => `/juz/${i + 1}`),
  reciters: useReciters.getState().list.map((r) => `/reciter/${r.id}`),
  mushaf: Array.from({ length: PAGE_COUNT }, (_, i) => `/page/${i + 1}`),
})
