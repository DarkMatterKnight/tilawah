import { Download, Play } from 'lucide-react'
import { useState } from 'react'
import { Swatch } from '@/components/Cover'
import { CoverHeader } from '@/components/CoverHeader'
import { ReadableText } from '@/components/ReadableText'
import { ReciterChoice, useTimedNarration } from '@/components/ReciterChoice'
import { nameOf, range, surahFacts } from '@/components/Related'
import { listClass } from '@/components/rows'
import { Portrait, say, SectionTitle } from '@/components/ui'
import { ASKED_RECITERS, ASKED_SURAHS, findRiwayah, RIWAYAT } from '@/data/aliases'
import { colours } from '@/data/covers'
import { getSurah } from '@/data/surahs'
import { triggerDownload } from '@/lib/download'
import { count, juzLabel, num } from '@/lib/i18n'
import { juzName, juzPages } from '@/lib/pages'
import { audioUrl, narrationLabel, useReciters, type Narration, type Reciter } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { setSettings, useSettings } from '@/state/settings'
import { Controls } from './Passage'

function Intro({ title, children }: { title: string; children: string }) {
  return (
    <>
      <h1 className="mt-6 text-[1.75rem] font-semibold leading-tight sm:mt-10 sm:text-4xl">{title}</h1>
      <p className="mb-8 mt-3 max-w-[44rem] leading-relaxed text-soft">{children}</p>
    </>
  )
}

/** One recording in a list: its reciter, what it holds, and a play button. */
function Recording({ reciter, narration }: { reciter: Reciter; narration: Narration }) {
  const { lang, t } = useLang()
  const first = narration.surahs[0]
  return (
    <li className="row flex items-center gap-1">
      <Link to={`/reciter/${reciter.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2">
        <Portrait reciter={reciter} />
        <span className="min-w-0">
          <span className="block truncate font-medium">{reciter.name[lang]}</span>
          <span className="block truncate text-sm text-soft">
            {[narrationLabel(narration, lang), count(narration.surahs.length, 'surah', lang)].join(lang === 'ar' ? '، ' : ', ')}
          </span>
        </span>
      </Link>
      <button
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-pressed"
        aria-label={`${t('playSurah', { name: nameOf(first, lang) })}${lang === 'ar' ? '، ' : ', '}${reciter.name[lang]}`}
        onClick={() => player.play(narration.id, first)}
      >
        <Play size={20} fill="currentColor" className="translate-x-px" />
      </button>
    </li>
  )
}

const recordings = (list: Reciter[], fits: (n: Narration) => boolean) =>
  list.flatMap((reciter) => reciter.narrations.filter(fits).map((narration) => ({ reciter, narration })))

export function Teaching() {
  const { t } = useLang()
  const list = useReciters((s) => s.list)
  // The two known by name come first.
  const order = [118, 112]
  const found = recordings(list, (n) => n.style?.en === 'Teaching').sort(
    (a, b) => (order.indexOf(a.reciter.id) + 1 || 9) - (order.indexOf(b.reciter.id) + 1 || 9),
  )
  return (
    <>
      <Intro title={t('teaching')}>{t('teachingIntro')}</Intro>
      <ul className={listClass}>
        {found.map((r) => (
          <Recording key={r.narration.id} {...r} />
        ))}
      </ul>
    </>
  )
}

/** Base name, so "Warsh, Al-Azraq" counts as Warsh. */
const ofRiwayah = (en: string) => (n: Narration) => n.name.en === en || n.name.en.startsWith(`${en},`)

export function Riwayat() {
  const { lang, t } = useLang()
  const list = useReciters((s) => s.list)
  return (
    <>
      <Intro title={t('riwayatTitle')}>{t('riwayatIntro')}</Intro>
      <ul className={listClass}>
        {RIWAYAT.map((r) => (
          <li key={r.slug} className="row">
            <Link to={`/riwayat/${r.slug}`} className="flex min-h-16 items-center justify-between gap-4 py-2">
              <span className="font-medium">{r[lang]}</span>
              <span className="text-sm text-soft">{num(new Set(recordings(list, ofRiwayah(r.en)).map((x) => x.reciter.id)).size, lang)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export function Riwayah({ slug }: { slug: string }) {
  const { lang, t } = useLang()
  const list = useReciters((s) => s.list)
  const riwayah = findRiwayah(slug)!
  return (
    <>
      <Intro title={t('inRiwayah', { name: riwayah[lang] })}>{t('riwayatIntro')}</Intro>
      <ul className={listClass}>
        {recordings(list, ofRiwayah(riwayah.en)).map((r) => (
          <Recording key={r.narration.id} {...r} />
        ))}
      </ul>
      <p className="mt-8">
        <Link to="/riwayat" className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t('riwayatTitle')}
        </Link>
      </p>
    </>
  )
}

export const SHORT = range(93, 114)

export function ShortSurahs() {
  const { lang, t } = useLang()
  const preferred = useSettings((s) => s.narrationId)
  const narrationId = useTimedNarration(preferred, 112)
  return (
    <article className={colours(112)}>
      <CoverHeader surah={112} title={t('shortSurahsTitle')} note={t('shortSurahsIntro')}>
        <ReciterChoice surah={112} narrationId={narrationId} onChoose={(id) => player.switchNarration(id) || setSettings({ narrationId: id })} />
      </CoverHeader>
      <div className="mx-auto max-w-[44rem]">
        {SHORT.map((n) => {
          const last = getSurah(n)!.ayahCount
          return (
            <section key={n} className={`${colours(n)} mt-10`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                <h2 className="flex items-center gap-3 text-lg font-semibold">
                  <Swatch surah={n}>{num(n, lang)}</Swatch>
                  <Link to={`/surah/${n}`} className="hover:underline">
                    {t('surahN', { name: nameOf(n, lang) })}
                  </Link>
                </h2>
                <Controls part={{ surah: n, from: 1, to: last }} narrationId={narrationId} />
              </div>
              <ReadableText bare verses={range(1, last).map((a): [number, number] => [n, a])} />
            </section>
          )
        })}
      </div>
    </article>
  )
}

/** Every page of the Mushaf, by juz. */
export function MushafHome() {
  const { lang, t } = useLang()
  return (
    <>
      <Intro title={t('mushafTitle')}>{t('mushafIntro')}</Intro>
      <ol className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
        {range(1, 30).map((j) => {
          const [first, last] = juzPages(j)
          return (
            <li key={j}>
              <h2 className="mb-2 font-semibold">
                <Link to={`/juz/${j}`} className="hover:underline">
                  {juzLabel(j, lang)}
                  {juzName(j, lang) && <span className="font-normal text-soft"> {juzName(j, lang)}</span>}
                </Link>
              </h2>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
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
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** One surah by one reciter, for the pairs people ask for. */
export function Recorded({ reciter, surah }: { reciter: Reciter; surah: number }) {
  const { lang, t } = useLang()
  const list = useReciters((s) => s.list)
  const s = getSurah(surah)!
  const narrations = reciter.narrations.filter((n) => n.surahs.includes(surah))
  const [chosen, setChosen] = useState(0)
  const narration = narrations.find((n) => n.id === chosen) ?? narrations[0]
  const [saving, setSaving] = useState(false)
  const download = async () => {
    setSaving(true)
    const ok = await triggerDownload(audioUrl(narration, surah), `${String(surah).padStart(3, '0')} ${s.nameTransliteration} - ${reciter.name.en}.mp3`)
    setSaving(false)
    if (!ok) say(t('downloadFailed'))
  }
  return (
    <article className={colours(surah)}>
      <CoverHeader
        surah={surah}
        title={t('recordedBy', { name: nameOf(surah, lang), reciter: reciter.name[lang] })}
        note={[narrationLabel(narration, lang), count(s.ayahCount, 'verse', lang)].join(lang === 'ar' ? '، ' : ', ')}
      >
        <div className="flex flex-wrap gap-3">
          <button data-play className="on-cover min-h-12 px-7" onClick={() => player.play(narration.id, surah)}>
            <Play size={20} fill="currentColor" />
            {t('play')}
          </button>
          <Link to={`/surah/${surah}?n=${narration.id}`} className="on-cover-quiet min-h-12 px-5">
            {t('readAlong')}
          </Link>
          <button className="on-cover-quiet min-h-12 px-5" onClick={() => void download()} disabled={saving}>
            <Download size={18} />
            {t(saving ? 'downloading' : 'download')}
          </button>
        </div>
      </CoverHeader>
      <div className="mx-auto max-w-[44rem]">
        {narrations.length > 1 && (
          <section className="mt-8">
            <SectionTitle>{t('recitesIn')}</SectionTitle>
            <div role="radiogroup" aria-label={t('recitesIn')} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {narrations.map((n) => (
                <label key={n.id} className="option">
                  <input type="radio" className="sr-only" name="recording" checked={n.id === narration.id} onChange={() => setChosen(n.id)} />
                  <span className="font-medium">{n.name[lang]}</span>
                  {n.style && <span className="text-soft">{n.style[lang]}</span>}
                </label>
              ))}
            </div>
          </section>
        )}
        <p className="mt-8 leading-relaxed">{surahFacts(s, lang)}</p>
        <section className="mt-10">
          <SectionTitle>{t('moreByReciter', { name: reciter.name[lang] })}</SectionTitle>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {ASKED_SURAHS.filter((n) => n !== surah && reciter.narrations.some((x) => x.surahs.includes(n))).map((n) => (
              <li key={n}>
                <Link to={`/reciter/${reciter.id}/${n}`} className="flex min-h-14 items-center gap-3 hover:underline">
                  <Swatch surah={n}>{num(n, lang)}</Swatch>
                  {t('surahN', { name: nameOf(n, lang) })}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-10">
          <SectionTitle>{t('moreReciters')}</SectionTitle>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {ASKED_RECITERS.flatMap((id) => list.find((r) => r.id === id && id !== reciter.id && r.narrations.some((x) => x.surahs.includes(surah))) ?? []).map((r) => (
              <li key={r.id}>
                <Link to={`/reciter/${r.id}/${surah}`} className="flex min-h-14 items-center gap-3 hover:underline">
                  <Portrait reciter={r} />
                  <span className="truncate">{r.name[lang]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  )
}
