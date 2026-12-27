import { useEffect, useState } from 'react'
import { listClass, ReciterRow, SurahRow, surahName } from '@/components/rows'
import { Portrait, SectionTitle } from '@/components/ui'
import { colours } from '@/data/covers'
import { getText, loadText } from '@/lib/quran'
import { useReciters } from '@/lib/reciters'
import { href, Link, navigate, useLang, useLocation } from '@/lib/router'
import { findNamed, findRecorded, findReciters, findSurahs, findVerse } from '@/lib/search'

export function Search() {
  const { lang, t } = useLang()
  const { query: params } = useLocation()
  const list = useReciters((s) => s.list)
  const [query, setQuery] = useState(params.get('q') ?? '')

  // Keep the address in step so Back returns to these results.
  useEffect(() => {
    const timer = setTimeout(() => {
      const url = href('/search', lang) + (query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '')
      if (url !== location.pathname + location.search) void navigate(url, { replace: true, keepScroll: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [query, lang])

  const typed = query.trim()
  const verse = findVerse(typed)
  const surahs = typed ? findSurahs(typed) : []
  const recorded = typed ? findRecorded(list, typed) : []
  const named = typed ? findNamed(typed) : []
  const reciters = typed && !/^[\d٠-٩:\s]+$/.test(typed) ? findReciters(list, typed) : []
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!verse) return
    let stale = false
    loadText(verse.surah.number)
      .then(() => !stale && setPreview(`${verse.surah.number}:${verse.ayah}`))
      .catch(() => {})
    return () => void (stale = true)
  }, [verse?.surah.number, verse?.ayah]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <h1 className="mb-5 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{t('search')}</h1>
      <input
        className="field mb-7 h-14 text-lg"
        type="search"
        enterKeyHint="search"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={t('search')}
      />
      {!typed && <p className="text-soft">{t('searchHint')}</p>}
      {verse && (
        <Link to={`/surah/${verse.surah.number}?v=${verse.ayah}`} className="mb-8 block rounded-md bg-raised p-5 hover:bg-pressed">
          <span className="font-medium">{t('goToVerse', { name: surahName(verse.surah, lang), n: verse.ayah })}</span>
          {preview === `${verse.surah.number}:${verse.ayah}` && (
            <span lang="ar" dir="rtl" className="mt-2 line-clamp-2 font-quran text-2xl leading-[2.1]">
              {getText(verse.surah.number)!.ar[verse.ayah - 1]}
            </span>
          )}
        </Link>
      )}
      {named.length > 0 && (
        <ul className="mb-8 grid gap-3 sm:grid-cols-2">
          {named.map((n) => (
            <li key={n.to}>
              <Link to={n.to} className={`swatch ${colours(n.surah)} flex min-h-16 items-center rounded-lg px-5 py-4 font-medium hover:underline`}>
                {n.name[lang]}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {recorded.length > 0 && (
        <ul className={`${listClass} mb-8`}>
          {recorded.map((r) => (
            <li key={r.reciter.id} className="row">
              <Link to={`/surah/${r.surah.number}?n=${r.narrationId}`} className="flex min-h-16 items-center gap-3 py-2">
                <Portrait reciter={r.reciter} />
                <span className="font-medium">{t('recordedBy', { name: surahName(r.surah, lang), reciter: r.reciter.name[lang] })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {surahs.length > 0 && !verse && (
        <section className="mb-10">
          <SectionTitle>{t('surahs')}</SectionTitle>
          <ul className={listClass}>
            {surahs.slice(0, 20).map((s) => (
              <SurahRow key={s.number} surah={s} />
            ))}
          </ul>
        </section>
      )}
      {reciters.length > 0 && (
        <section>
          <SectionTitle>{t('reciters')}</SectionTitle>
          <ul className={listClass}>
            {reciters.slice(0, 40).map((r) => (
              <ReciterRow key={r.id} reciter={r} />
            ))}
          </ul>
        </section>
      )}
      {typed && !verse && !named.length && !recorded.length && !surahs.length && !reciters.length && <p className="text-soft">{t('noResults', { q: typed })}</p>}
    </>
  )
}
