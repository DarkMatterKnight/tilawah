import { BookOpen, GraduationCap, ListMusic, Repeat } from 'lucide-react'
import { ASKED_RECITERS, ASKED_SURAHS, PASSAGES, SURAH_ALIASES } from '@/data/aliases'
import { colours } from '@/data/covers'
import { getSurah, type Surah } from '@/data/surahs'
import { juzLabel, num } from '@/lib/i18n'
import { juzName, juzOf, pageOf } from '@/lib/pages'
import { useReciters, WELL_KNOWN, type Reciter } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import { SectionTitle, Portrait } from './ui'

const LINK = 'inline-flex min-h-11 min-w-11 items-center underline underline-offset-4 hover:text-soft'

/** Passages people know by name, and the juz most often read on its own. */
export function Passages({ surah }: { surah?: number }) {
  const { lang, t } = useLang()
  const list = PASSAGES.filter((p) => !surah || p.parts.some((x) => x.surah === surah)).map((p) => ({ to: `/${p.slug}`, name: p.name[lang], surah: p.parts[0].surah }))
  if (!surah) list.push({ to: '/juz/30', name: juzName(30, lang), surah: 78 })
  if (!list.length) return null
  return (
    <section className="mt-10 sm:mt-14">
      <SectionTitle>{t('passages')}</SectionTitle>
      <ul className="index grid grid-cols-2 gap-x-6 lg:grid-cols-4">
        {list.map((p) => (
          <li key={p.to}>
            <Link to={p.to}>
              <span className="leading-snug [text-wrap:balance]">{p.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The four pages for learning, from the front page. */
export function Learn() {
  const { t } = useLang()
  return (
    <section className="mt-10 sm:mt-14">
      <SectionTitle>{t('learn')}</SectionTitle>
      <ul className="index grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ['/memorise', 'repeatTitle', Repeat],
            ['/teaching', 'teaching', GraduationCap],
            ['/short-surahs', 'shortSurahsTitle', ListMusic],
            ['/mushaf', 'mushafTitle', BookOpen],
          ] as const
        ).map(([to, key, Icon]) => (
          <li key={to}>
            <Link to={to} className="!justify-start">
              <Icon size={20} className="shrink-0 text-soft" />
              <span className="leading-snug">{t(key)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The answers people search for: how many verses, which juz, which pages. */
export function surahFacts(s: Surah, lang: 'en' | 'ar'): string {
  const n = s.number
  const juz = range(juzOf(n, 1), juzOf(n, s.ayahCount))
  const [first, last] = [pageOf(n, 1), pageOf(n, s.ayahCount)]
  if (lang === 'ar') {
    return [
      `سورة ${s.nameArabic} هي السورة رقم ${num(n, 'ar')} في ترتيب المصحف، وهي ${s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}، وعدد آياتها ${num(s.ayahCount, 'ar')}.`,
      `تقع في ${juz.map((j) => juzLabel(j, 'ar', true)).join(' و')}،`,
      first === last ? `في الصفحة ${num(first, 'ar')} من مصحف المدينة.` : `من الصفحة ${num(first, 'ar')} إلى الصفحة ${num(last, 'ar')} من مصحف المدينة.`,
    ].join(' ')
  }
  return [
    `Surah ${s.nameTransliteration} is surah number ${n} of the Quran, ${s.revelationType}, with ${s.ayahCount} verses.`,
    `It is in juz ${juz.join(', ').replace(/, (?=[^,]*$)/, ' and ')},`,
    first === last ? `on page ${first} of the Madinah Mushaf.` : `from page ${first} to page ${last} of the Madinah Mushaf.`,
  ].join(' ')
}

/** Facts about a surah, all taken from the text itself. */
export function AboutSurah({ surah: s }: { surah: Surah }) {
  const { lang, t } = useLang()
  const n = s.number
  const list = useReciters((r) => r.list)
  const juz = range(juzOf(n, 1), juzOf(n, s.ayahCount))
  const pages = [...new Set([pageOf(n, 1), pageOf(n, s.ayahCount)])]
  const others = (SURAH_ALIASES[n] ?? []).filter((a) => /[a-z]/i.test(a) === (lang === 'en'))
  const reciters = WELL_KNOWN.flatMap((id) => list.find((r) => r.id === id && r.narrations.some((x) => x.surahs.includes(n))) ?? []).slice(0, 6)
  const name = lang === 'ar' ? s.nameArabic : s.nameTransliteration
  return (
    <section className="mt-14" aria-labelledby="about-surah">
      <h2 id="about-surah" className="text-xl font-semibold sm:text-2xl">
        {t('aboutSurah', { name })}
      </h2>
      <p className="mt-3 leading-relaxed">{surahFacts(s, lang)}</p>
      <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 items-center text-[0.9375rem] leading-relaxed [&>dt]:min-h-11 [&>dt]:content-center">
        <dt className="text-soft">{t('verses')}</dt>
        <dd>{num(s.ayahCount, lang)}</dd>
        <dt className="text-soft">{t('revelation')}</dt>
        <dd>{t(s.revelationType === 'Meccan' ? 'meccan' : 'medinan')}</dd>
        <dt className="text-soft">{t('juz')}</dt>
        <dd className="flex flex-wrap gap-x-4">
          {juz.map((j) => (
            <Link key={j} to={`/juz/${j}`} className={LINK}>
              {juzLabel(j, lang)}
            </Link>
          ))}
        </dd>
        <dt className="text-soft">{t('mushafPages')}</dt>
        <dd className="flex flex-wrap gap-x-2">
          {pages.map((p, i) => (
            <span key={p} className="inline-flex gap-x-2">
              {i > 0 && <span aria-hidden>–</span>}
              <Link to={`/page/${p}`} className={LINK} aria-label={t('pageN', { n: p })}>
                {num(p, lang)}
              </Link>
            </span>
          ))}
        </dd>
        {others.length > 0 && (
          <>
            <dt className="text-soft">{t('otherNames')}</dt>
            <dd>{others.join(lang === 'ar' ? '، ' : ', ')}</dd>
          </>
        )}
      </dl>
      {reciters.length > 0 && (
        <>
          <h3 className="mb-2 mt-6 font-medium">{t('listenWith')}</h3>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {reciters.map((r) => (
              <li key={r.id}>
                <Link to={asked(r.id, n) ? `/reciter/${r.id}/${n}` : `/reciter/${r.id}`} className="flex min-h-14 items-center gap-3 hover:underline">
                  <Portrait reciter={r} />
                  <span className="truncate">{r.name[lang]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** Whether this reciter and surah have a page together. */
export const asked = (reciter: number, surah: number) => ASKED_RECITERS.includes(reciter) && ASKED_SURAHS.includes(surah)

export const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
export const nameOf = (surah: number, lang: 'en' | 'ar') => (lang === 'ar' ? getSurah(surah)!.nameArabic : getSurah(surah)!.nameTransliteration)

/** On a reciter's page: the surahs people ask for in this voice. */
export function MostAsked({ reciter }: { reciter: Reciter }) {
  const { lang, t } = useLang()
  const list = ASKED_SURAHS.filter((n) => asked(reciter.id, n) && reciter.narrations.some((x) => x.surahs.includes(n)))
  if (!list.length) return null
  return (
    <section className="mb-10">
      <SectionTitle>{t('mostAsked')}</SectionTitle>
      <ul className="flex flex-wrap gap-2">
        {list.map((n) => (
          <li key={n}>
            <Link to={`/reciter/${reciter.id}/${n}`} className={`swatch ${colours(n)} flex min-h-11 items-center rounded-md px-4 font-medium hover:underline`}>
              {nameOf(n, lang)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
