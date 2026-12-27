import { Play, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Swatch } from '@/components/Cover'
import { CoverHeader } from '@/components/CoverHeader'
import { MemoriseStatus, PlanFields } from '@/components/Memorise'
import { ReciterChoice, useTimedNarration } from '@/components/ReciterChoice'
import { listClass, surahName } from '@/components/rows'
import { shareLink } from '@/components/ShareDialog'
import { SectionTitle } from '@/components/ui'
import { VerseLines } from '@/components/VerseLines'
import { colours } from '@/data/covers'
import { getSurah, SURAHS } from '@/data/surahs'
import { count, num } from '@/lib/i18n'
import { planPath, readPlan } from '@/lib/plan'
import { findNarration } from '@/lib/reciters'
import { href, Link, useLang, useLocation } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer, type Plan } from '@/player/engine'
import { planFor, savePlan, setHideText, useMemorise } from '@/state/memorise'
import { setSettings, useSettings } from '@/state/settings'

/** What this is, and every surah to choose from. */
export function MemoriseHome() {
  const { lang, t } = useLang()
  return (
    <>
      <h1 className="mt-6 text-[1.75rem] font-semibold leading-tight sm:mt-10 sm:text-4xl">{t('repeatTitle')}</h1>
      <p className="mt-3 max-w-[44rem] leading-relaxed text-soft">{t('repeatIntro')}</p>
      <section className="mt-6 max-w-[44rem] rounded-lg bg-raised p-5">
        <h2 className="font-semibold">{t('forTeachers')}</h2>
        <p className="mt-1.5 leading-relaxed">{t('teachersIntro')}</p>
      </section>
      <section className="mt-10">
        <SectionTitle>{t('chooseSurah')}</SectionTitle>
        <ul className={listClass}>
          {SURAHS.map((s) => (
            <li key={s.number} className="row">
              <Link to={`/memorise/${s.number}`} className="flex min-h-14 items-center gap-3 py-2">
                <Swatch surah={s.number}>{num(s.number, lang)}</Swatch>
                <span className="min-w-0 flex-1 truncate font-medium">{surahName(s, lang)}</span>
                <span className="text-sm text-soft">{count(s.ayahCount, 'verse', lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

/** One surah's plan: made here, or opened from a teacher's link. */
export function MemorisePage({ n }: { n: number }) {
  const { lang, t } = useLang()
  const { query } = useLocation()
  const surah = getSurah(n)!
  const [sent] = useState(() => readPlan(n, query))
  const preferred = useSettings((s) => s.narrationId)
  const [plan, setPlan] = useState<Plan>(() => sent?.plan ?? planFor(n))
  const savedHide = useMemorise((m) => m.hideText)
  const [hide, setHide] = useState(sent?.hideText ?? savedHide)
  const [editing, setEditing] = useState(!sent)
  const [wanted, setWanted] = useState(() => (sent && findNarration(sent.narrationId)?.narration.surahs.includes(n) ? sent.narrationId : 0))
  const narrationId = useTimedNarration(wanted || preferred, n)
  const looping = usePlayer((s) => s.surah === n && s.loop !== null)
  const name = surahName(surah, lang)
  const comma = lang === 'ar' ? '، ' : ', '

  const start = () => {
    savePlan(n, plan)
    setHideText(hide)
    player.memorise(narrationId, n, plan)
  }
  const send = () =>
    shareLink(location.origin + href(planPath(n, { plan, narrationId, hideText: hide }), lang), t('memoriseSurah', { name }), t('linkCopied'))

  const summary = [
    plan.each === 1 ? t('planEachOnce') : t('planEach', { n: plan.each }),
    plan.rounds === 0 ? t('planOpen') : plan.rounds > 1 && t('planRounds', { n: plan.rounds }),
    plan.turn && t('planTurn'),
    hide && t('planHidden'),
  ].filter((x): x is string => !!x)

  return (
    <article className={colours(n)}>
      <CoverHeader
        surah={n}
        title={t('memoriseSurah', { name })}
        note={plan.from === plan.to ? t('verseN', { n: plan.from }) : t('versesFromTo', { a: plan.from, b: plan.to })}
      >
        <ReciterChoice
          surah={n}
          narrationId={narrationId}
          onChoose={(id) => {
            setWanted(id)
            if (looping) player.switchNarration(id)
            else setSettings({ narrationId: id })
          }}
        />
        <button data-play className="on-cover min-h-12 justify-self-start px-8 text-base" onClick={start}>
          <Play size={20} fill="currentColor" />
          {t('start')}
        </button>
      </CoverHeader>
      <div className="mx-auto max-w-[44rem]">
        {looping && (
          <div className="mt-4 border-b border-line pb-1">
            <MemoriseStatus />
          </div>
        )}
        <section className="mt-6 rounded-lg border border-line p-5" data-live>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t('plan')}</h2>
            {!editing && (
              <button className="min-h-11 font-medium underline underline-offset-4" onClick={() => setEditing(true)}>
                {t('changePlan')}
              </button>
            )}
          </div>
          {editing ? (
            <PlanFields
              last={surah.ayahCount}
              plan={plan}
              onChange={(patch) => setPlan((p) => ({ ...p, ...patch }))}
              hideText={hide}
              onHideText={() => setHide(!hide)}
            />
          ) : (
            <ul className="grid gap-1.5 leading-relaxed">
              {summary.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <button className="btn-quiet mt-5 min-h-12 w-full" onClick={() => void send()}>
            <Share2 size={18} />
            {t('sendPlan')}
          </button>
        </section>
        <section className="mt-8" aria-label={t('verseText')}>
          <VerseLines surah={n} from={plan.from} to={plan.to} />
        </section>
        <p className="mt-6 flex flex-wrap gap-x-6">
          <Link to={`/surah/${n}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {[t('surahN', { name }), t('wholeSurah')].join(comma)}
          </Link>
          <Link to="/memorise" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('repeatTitle')}
          </Link>
        </p>
      </div>
    </article>
  )
}
