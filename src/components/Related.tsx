import { PASSAGES, SURAH_ALIASES } from '@/data/aliases'
import { colours } from '@/data/covers'
import { getSurah, type Surah } from '@/data/surahs'
import { num } from '@/lib/i18n'
import { juzName, juzOf, pageOf } from '@/lib/pages'
import { useReciters, WELL_KNOWN } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import { SectionTitle, Portrait } from './ui'

const LINK = 'inline-flex min-h-8 items-center underline underline-offset-4 hover:text-soft'

/** Passages people know by name, and the juz most often read on its own. */
export function Passages({ surah }: { surah?: number }) {
  const { lang, t } = useLang()
  const list = PASSAGES.filter((p) => !surah || p.surah === surah).map((p) => ({ to: `/${p.slug}`, name: p.name[lang], surah: p.surah }))
  if (!surah) list.push({ to: '/juz/30', name: juzName(30, lang), surah: 78 })
  if (!list.length) return null
  return (
    <section className="mt-10 sm:mt-14">
      <SectionTitle>{t('passages')}</SectionTitle>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((p) => (
          <li key={p.to}>
            <Link to={p.to} className={`swatch ${colours(p.surah)} flex h-full min-h-16 items-center rounded-lg px-5 py-4 font-medium leading-snug hover:underline`}>
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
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
      <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-[0.9375rem] leading-8">
        <dt className="text-soft">{t('verses')}</dt>
        <dd>{num(s.ayahCount, lang)}</dd>
        <dt className="text-soft">{t('revelation')}</dt>
        <dd>{t(s.revelationType === 'Meccan' ? 'meccan' : 'medinan')}</dd>
        <dt className="text-soft">{t('juz')}</dt>
        <dd className="flex flex-wrap gap-x-4">
          {juz.map((j) => (
            <Link key={j} to={`/juz/${j}`} className={LINK} aria-label={t('juzN', { n: j })}>
              {num(j, lang)}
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
                <Link to={`/reciter/${r.id}`} className="flex min-h-14 items-center gap-3 hover:underline">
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

export const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
export const nameOf = (surah: number, lang: 'en' | 'ar') => (lang === 'ar' ? getSurah(surah)!.nameArabic : getSurah(surah)!.nameTransliteration)
