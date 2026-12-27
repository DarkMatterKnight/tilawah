import { Play } from 'lucide-react'
import { Cover, CoverName, Swatch } from '@/components/Cover'
import { nameOf, range } from '@/components/Related'
import { usableNarration } from '@/components/rows'
import { SectionTitle } from '@/components/ui'
import { colours } from '@/data/covers'
import { getSurah } from '@/data/surahs'
import { count, num } from '@/lib/i18n'
import { juzName, juzPages, juzParts } from '@/lib/pages'
import { getText } from '@/lib/quran'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { useSettings } from '@/state/settings'

export function Juz({ juz }: { juz: number }) {
  const { lang, t } = useLang()
  const preferred = useSettings((s) => s.narrationId)
  const parts = juzParts(juz)
  const [first, last] = juzPages(juz)
  const { surah, from } = parts[0]
  const total = parts.reduce((sum, p) => sum + p.to - p.from + 1, 0)
  const name = juzName(juz, lang)
  const opening = getText(surah)?.ar[from - 1]
  const comma = lang === 'ar' ? '، ' : ', '
  return (
    <article className={colours(surah)}>
      <Cover surah={surah} moving={2} className="-mx-5 grid gap-4 px-5 pb-6 pt-4 sm:mx-0 sm:mt-4 sm:grid-cols-2 sm:items-end sm:rounded-xl sm:p-10 lg:mt-8">
        <div className="[container-type:inline-size] sm:order-2">
          <CoverName surah={surah} most={34} />
        </div>
        <div>
          <h1 className="text-3xl font-semibold leading-tight sm:text-5xl">
            {t('juzN', { n: juz })}
            {name && <span className="mt-1 block text-xl font-medium sm:text-2xl">{name}</span>}
          </h1>
          <p className="mt-2 text-[0.9375rem]">
            {[count(total, 'verse', lang), count(parts.length, 'surah', lang)].join(comma)}
          </p>
          <button className="on-cover mt-6 min-h-12 px-7" onClick={() => player.play(usableNarration(preferred, surah), surah, from)}>
            <Play size={20} fill="currentColor" />
            {t('playJuz')}
          </button>
        </div>
      </Cover>
      <div className="mx-auto max-w-[44rem]">
        {opening && (
          <section className="mt-10">
            <h2 className="mb-3 text-sm font-medium text-soft">{t('beginsWith')}</h2>
            <p lang="ar" dir="rtl" className="font-quran text-3xl leading-[2.1]">
              {opening}
            </p>
          </section>
        )}
        <section className="mt-10">
          <SectionTitle>{t('inThisJuz')}</SectionTitle>
          <ul>
            {parts.map((p) => {
              const whole = p.from === 1 && p.to === getSurah(p.surah)!.ayahCount
              return (
                <li key={p.surah} className="row">
                  <Link to={`/surah/${p.surah}${p.from > 1 ? `?v=${p.from}` : ''}`} className="flex min-h-16 items-center gap-3 py-2">
                    <Swatch surah={p.surah}>{num(p.surah, lang)}</Swatch>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{t('surahN', { name: nameOf(p.surah, lang) })}</span>
                      <span className="block truncate text-sm text-soft">
                        {whole
                          ? `${t('wholeSurah')}${comma}${count(p.to, 'verse', lang)}`
                          : t('versesFromTo', { a: p.from, b: p.to })}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="mt-10">
          <SectionTitle>{t('mushafPages')}</SectionTitle>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5">
            {range(first, last).map((p) => (
              <li key={p}>
                <Link
                  to={`/page/${p}`}
                  aria-label={t('pageN', { n: p })}
                  className="flex h-11 items-center justify-center rounded-sm bg-raised text-sm tabular-nums hover:bg-pressed"
                >
                  {num(p, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <nav className="mt-10 grid grid-cols-2 gap-3" aria-label={t('juz')}>
          {[juz - 1, juz + 1].map((j, i) =>
            j >= 1 && j <= 30 ? (
              <Link key={j} to={`/juz/${j}`} className={`rounded-lg bg-raised p-4 hover:bg-pressed ${i ? 'col-start-2 text-end' : ''}`}>
                <span className="block text-sm text-soft">{t(i ? 'nextJuz' : 'previousJuz')}</span>
                <span className="mt-0.5 block font-medium">{t('juzN', { n: j })}</span>
              </Link>
            ) : null,
          )}
        </nav>
      </div>
    </article>
  )
}
