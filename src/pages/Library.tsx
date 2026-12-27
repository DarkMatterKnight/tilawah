import { useState } from 'react'
import { listClass, ReciterRow, SurahCard, surahName } from '@/components/rows'
import { SectionTitle } from '@/components/ui'
import { colours } from '@/data/covers'
import { getSurah, SURAHS } from '@/data/surahs'
import { num } from '@/lib/i18n'
import { findNarration, findReciter } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import { usePlayer } from '@/player/engine'
import { getRecent, restartKhatam, useFavorites, useKhatam } from '@/state/library'

export function Library() {
  const { lang, t } = useLang()
  const { reciterIds, surahNumbers } = useFavorites()
  const { completed, khatamCount } = useKhatam()
  usePlayer((s) => s.surah) // a new surah changes the recent list
  const recent = typeof window === 'undefined' ? [] : getRecent()
  const [confirming, setConfirming] = useState(false)
  const heard = new Set(completed)
  const reciters = reciterIds.flatMap((id) => findReciter(id) ?? [])

  return (
    <div data-live>
      <h1 className="mb-6 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{t('library')}</h1>

      <section>
        <SectionTitle>{t('favorites')}</SectionTitle>
        {surahNumbers.length > 0 && (
          <ul className="covers">
            {surahNumbers.map((n) => (
              <SurahCard key={n} surah={getSurah(n)!} />
            ))}
          </ul>
        )}
        {reciters.length > 0 && (
          <ul className={`${listClass} ${surahNumbers.length ? 'mt-6' : ''}`}>
            {reciters.map((r) => (
              <ReciterRow key={r.id} reciter={r} />
            ))}
          </ul>
        )}
        {!reciters.length && !surahNumbers.length && <p className="rounded-lg bg-raised p-5 text-soft">{t('favoritesEmpty')}</p>}
      </section>

      <section className="mt-12">
        <SectionTitle>{t('recent')}</SectionTitle>
        {recent.length ? (
          <ul className="covers">
            {recent.slice(0, 6).flatMap((e) => {
              const found = findNarration(e.moshafId)
              return found ? (
                <SurahCard
                  key={`${e.surahNumber}-${e.moshafId}`}
                  surah={getSurah(e.surahNumber)!}
                  narrationId={e.moshafId}
                  note={found.reciter.name[lang]}
                />
              ) : (
                []
              )
            })}
          </ul>
        ) : (
          <p className="rounded-lg bg-raised p-5 text-soft">{t('recentEmpty')}</p>
        )}
      </section>

      <div className="mt-12">
        <SectionTitle>{t('khatam')}</SectionTitle>
        <p className="font-medium">{t('khatamProgress', { n: heard.size })}</p>
        <p className="mt-1 text-sm text-soft">
          {t('khatamHint')}
          {khatamCount > 0 && ` ${khatamCount === 1 ? t('khatamCountOne') : t('khatamCount', { n: khatamCount })}.`}
        </p>
        <ol className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
          {SURAHS.map((s) => (
            <li key={s.number}>
              <Link
                to={`/surah/${s.number}`}
                title={surahName(s, lang)}
                data-heard={heard.has(s.number)}
                className={`${colours(s.number)} flex h-11 items-center justify-center rounded-sm bg-raised text-sm tabular-nums text-soft hover:bg-pressed data-[heard=true]:bg-accent data-[heard=true]:font-medium data-[heard=true]:text-on-accent`}
              >
                {num(s.number, lang)}
                <span className="sr-only"> {t('surahN', { name: surahName(s, lang) })}</span>
              </Link>
            </li>
          ))}
        </ol>
        {heard.size > 0 &&
          (confirming ? (
            <div className="mt-5">
              <p className="mb-3 text-[0.9375rem]">{t('khatamConfirm')}</p>
              <div className="flex gap-3">
                <button
                  className="btn-action"
                  onClick={() => {
                    restartKhatam()
                    setConfirming(false)
                  }}
                >
                  {t('khatamRestart')}
                </button>
                <button className="btn-quiet" onClick={() => setConfirming(false)}>
                  {t('close')}
                </button>
              </div>
            </div>
          ) : (
            <button className="btn-quiet mt-5" onClick={() => setConfirming(true)}>
              {t('khatamRestart')}
            </button>
          ))}
      </div>
    </div>
  )
}
