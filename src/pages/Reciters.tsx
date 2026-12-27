import { Bookmark, Play, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MostAsked } from '@/components/Related'
import { listClass, ReciterRow, SurahRow, surahName } from '@/components/rows'
import { shareLink } from '@/components/ShareDialog'
import { Name, Portrait, say, SectionTitle } from '@/components/ui'
import { getSurah } from '@/data/surahs'
import { count } from '@/lib/i18n'
import { narrationLabel, useReciters, type Reciter } from '@/lib/reciters'
import { href, Link, useLang } from '@/lib/router'
import { findReciters, orderReciters } from '@/lib/search'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { toggleReciter, useFavorites } from '@/state/library'
import { useSettings } from '@/state/settings'

export function Reciters() {
  const { lang, t } = useLang()
  const list = useReciters((s) => s.list)
  const [query, setQuery] = useState('')
  const { wellKnown, others } = useMemo(() => orderReciters(list, lang), [list, lang])
  const found = query.trim() ? findReciters(list, query) : null
  return (
    <>
      <h1 className="mb-5 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{t('reciters')}</h1>
      <input
        className="field mb-7 sm:max-w-sm"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('filterReciters')}
        aria-label={t('filterReciters')}
      />
      {!query && (
        <p className="-mt-3 mb-6 flex flex-wrap gap-x-6">
          {(['teaching', 'riwayat'] as const).map((k) => (
            <Link key={k} to={`/${k}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
              {t(k)}
            </Link>
          ))}
        </p>
      )}
      {found ? (
        found.length ? (
          <List reciters={found} />
        ) : (
          <p className="py-6 text-soft">{t('noReciters', { q: query })}</p>
        )
      ) : (
        <>
          <SectionTitle>{t('wellKnown')}</SectionTitle>
          <List reciters={wellKnown} />
          <div className="mt-10">
            <SectionTitle>{t('allReciters')}</SectionTitle>
            <List reciters={others} />
          </div>
        </>
      )}
    </>
  )
}

const List = ({ reciters }: { reciters: Reciter[] }) => (
  <ul className={listClass}>
    {reciters.map((r) => (
      <ReciterRow key={r.id} reciter={r} />
    ))}
  </ul>
)

export function ReciterPage({ reciter }: { reciter: Reciter }) {
  const { lang, t } = useLang()
  const saved = useFavorites((s) => s.reciterIds.includes(reciter.id))
  const preferred = useSettings((s) => s.narrationId)
  const playing = usePlayer((s) => (s.status === 'idle' ? 0 : s.narrationId))
  const own = (id: number) => reciter.narrations.find((n) => n.id === id)
  const [chosen, setChosen] = useState(0)
  const narration = own(chosen) ?? own(playing) ?? own(preferred) ?? reciter.narrations[0]

  const choose = (id: number) => {
    setChosen(id)
    if (!own(playing) || player.switchNarration(id)) return
    say(t('narrationMissing', { name: surahName(getSurah(usePlayer.getState().surah)!, lang) }))
  }

  return (
    <>
      <header className="mb-8 mt-6 flex flex-col items-center gap-5 text-center sm:mt-10 sm:flex-row sm:text-start">
        <Portrait reciter={reciter} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.75rem] font-semibold leading-tight sm:text-4xl">
            <Name>{reciter.name[lang]}</Name>
          </h1>
          <p className="mt-1.5 text-[0.9375rem] text-soft">
            {narrationLabel(narration, lang)}
            {narration.surahs.length < 114 && `${lang === 'ar' ? '، ' : ', '}${count(narration.surahs.length, 'surah', lang)}`}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2 sm:justify-start">
            <button className="btn-action" onClick={() => player.play(narration.id, narration.surahs[0])}>
              <Play size={18} fill="currentColor" />
              {t('playAll')}
            </button>
            <button
              className="icon-btn"
              onClick={() => toggleReciter(reciter.id)}
              aria-pressed={saved}
              aria-label={t(saved ? 'removeReciter' : 'addReciter')}
            >
              <Bookmark size={21} fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button
              className="icon-btn"
              onClick={() => void shareLink(location.origin + href(`/reciter/${reciter.id}`, lang), reciter.name[lang], t('linkCopied'))}
              aria-label={t('share')}
            >
              <Share2 size={20} />
            </button>
          </div>
        </div>
      </header>
      {reciter.narrations.length > 1 && (
        <section className="mb-10">
          <SectionTitle>{t('recitesIn')}</SectionTitle>
          <div role="radiogroup" aria-label={t('recitesIn')} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {reciter.narrations.map((n) => (
              <label key={n.id} className="option">
                <input type="radio" className="sr-only" name="narration" checked={n.id === narration.id} onChange={() => choose(n.id)} />
                <span className="font-medium">{n.name[lang]}</span>
                {n.style && <span className="text-soft">{n.style[lang]}</span>}
              </label>
            ))}
          </div>
        </section>
      )}
      <MostAsked reciter={reciter} />
      <SectionTitle>{t('surahs')}</SectionTitle>
      <ul className={listClass}>
        {narration.surahs.map((n) => (
          <SurahRow key={n} surah={getSurah(n)!} narrationId={narration.id} />
        ))}
      </ul>
    </>
  )
}
