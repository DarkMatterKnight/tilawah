import { listClass, ReciterRow, SurahCard } from '@/components/rows'
import { KhatamShelf } from '@/components/Today'
import { SectionTitle } from '@/components/ui'
import { getSurah } from '@/data/surahs'
import { findNarration, findReciter } from '@/lib/reciters'
import { useLang } from '@/lib/router'
import { usePlayer } from '@/player/engine'
import { getRecent, useFavorites } from '@/state/library'

export function Library() {
  const { lang, t } = useLang()
  const { reciterIds, surahNumbers } = useFavorites()
  usePlayer((s) => s.surah) // a new surah changes the recent list
  const recent = typeof window === 'undefined' ? [] : getRecent()
  const reciters = reciterIds.flatMap((id) => findReciter(id) ?? [])

  return (
    <div data-live>
      <h1 className="mb-6 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{t('library')}</h1>

      <div className="mb-12">
        <KhatamShelf />
      </div>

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

    </div>
  )
}
