import { useState } from 'react'
import { listClass, SurahRow, surahName } from '@/components/rows'
import { Segment } from '@/components/ui'
import { getSurah, JUZ_STARTS } from '@/data/surahs'
import { juzLabel, num } from '@/lib/i18n'
import { juzName } from '@/lib/pages'
import { Link, useLang } from '@/lib/router'
import { findSurahs } from '@/lib/search'

export function Surahs() {
  const { lang, t } = useLang()
  const [by, setBy] = useState<'surah' | 'juz'>('surah')
  const [query, setQuery] = useState('')
  const found = findSurahs(query)
  return (
    <>
      <h1 className="mb-5 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{t('surahsTitle')}</h1>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Segment
          label={t('surahs')}
          hideLabel
          value={by}
          options={[
            { value: 'surah', label: t('bySurah') },
            { value: 'juz', label: t('byJuz') },
          ]}
          onChange={setBy}
        />
        {by === 'surah' && (
          <input
            className="field sm:max-w-sm"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('filterSurahs')}
            aria-label={t('filterSurahs')}
          />
        )}
      </div>
      {by === 'juz' ? (
        <ol className={listClass}>
          {JUZ_STARTS.map(([surah, verse], i) => (
            <li key={i}>
              <Link to={`/juz/${i + 1}`} className="flex min-h-16 items-center justify-between gap-4 rounded-md px-3 hover:bg-raised">
                <span className="font-medium">
                  {juzLabel(i + 1, lang)}
                  {juzName(i + 1, lang) && <span className="text-soft"> {juzName(i + 1, lang)}</span>}
                </span>
                <span className="text-sm text-soft">{t('juzStart', { surah: surahName(getSurah(surah)!, lang), n: num(verse, lang) })}</span>
              </Link>
            </li>
          ))}
        </ol>
      ) : found.length ? (
        <ul className={listClass}>
          {found.map((s) => (
            <SurahRow key={s.number} surah={s} />
          ))}
        </ul>
      ) : (
        <p className="py-10 text-soft">{t('noSurahs', { q: query })}</p>
      )}
    </>
  )
}
