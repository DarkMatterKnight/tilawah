import { useMemo } from 'react'
import { Clock, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getRecentlyPlayed } from '@/store/playerStore'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getSurah } from '@/data/surahs'
import { playSurahWithReciter } from '@/lib/playback'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { useT } from '@/i18n'

export default function Recent() {
  const { reciters } = useReciters()
  const t = useT()
  const entries = useMemo(() => getRecentlyPlayed(), [])

  const rows = entries
    .map((e) => ({ entry: e, surah: getSurah(e.surahNumber), reciter: findReciterById(reciters, e.reciterId) }))
    .filter((r) => r.surah)

  return (
    <div className="px-4 py-6 sm:px-8">
      <h1 className="text-2xl font-bold text-text-primary">{t('recent.title')}</h1>

      {rows.length === 0 && (
        <div className="mt-12 flex flex-col items-center justify-center gap-3 rounded-modal border border-border-subtle bg-bg-surface py-20 text-center">
          <Clock size={32} className="text-text-muted" />
          <p className="text-sm text-text-secondary">{t('recent.empty')}</p>
          <Link to="/" className="text-sm font-medium text-primary hover:text-primary-dim">
            {t('recent.find')}
          </Link>
        </div>
      )}

      <div className="mt-6 max-w-2xl space-y-1">
        {rows.map(({ surah, reciter }, i) => (
          <button
            key={`${surah!.number}-${reciter?.id ?? i}`}
            onClick={() => reciter && playSurahWithReciter(surah!, reciter)}
            disabled={!reciter}
            className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-bg-elevated disabled:opacity-60"
          >
            <div className="relative shrink-0">
              <SurahArtwork surahNumber={surah!.number} size={44} />
              <span className="absolute inset-0 flex items-center justify-center rounded-card bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                <Play size={16} className="text-text-primary" fill="currentColor" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-text-primary">
                <span className="font-naskh">{surah!.nameArabic}</span> · {surah!.nameTransliteration}
              </p>
              <p className="truncate text-xs text-text-secondary">{reciter?.name ?? t('recent.unavailable')}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
