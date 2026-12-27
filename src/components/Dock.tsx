import { Download, Ellipsis, LoaderCircle, Pause, Play, RotateCw, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getSurah } from '@/data/surahs'
import { triggerDownload } from '@/lib/download'
import { clock } from '@/lib/i18n'
import { audioUrl, useReciters } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { useSettings } from '@/state/settings'
import { Choices, Dialog, say } from './ui'

/** The player. Always in the same place, on every screen, once something plays. */
export function Dock() {
  const { lang, t } = useLang()
  const status = usePlayer((s) => s.status)
  const surah = getSurah(usePlayer((s) => s.surah))
  const narrationId = usePlayer((s) => s.narrationId)
  const failure = usePlayer((s) => s.failure)
  const found = useReciters((s) => s.byNarration.get(narrationId))
  const [options, setOptions] = useState(false)
  if (status === 'idle' || !surah || !found) return null

  const name = lang === 'ar' ? surah.nameArabic : surah.nameTransliteration
  const active = status === 'playing' || status === 'loading'
  return (
    <section aria-label={t('player')} className="border-t border-line bg-page" data-status={status}>
      <div className="mx-auto max-w-5xl px-3 pt-1 sm:px-5">
        <Scrubber />
        <div className="grid h-14 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-1 pb-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          {status === 'failed' ? (
            <p role="alert" className="ps-2 text-sm leading-snug text-danger">
              {t(failure === 'offline' ? 'failedOffline' : 'failedSource')}
            </p>
          ) : (
            <Link to={`/surah/${surah.number}`} className="min-w-0 rounded-sm px-2 py-1 hover:bg-raised">
              <span className="block truncate text-[0.9375rem] font-semibold leading-snug">{t('surahN', { name })}</span>
              <span className="block truncate text-sm leading-snug text-soft">{found.reciter.name[lang]}</span>
            </Link>
          )}
          {/* Transport controls keep the same order in every language. */}
          <div dir="ltr" className="flex items-center">
            <button className="icon-btn" onClick={player.previous} aria-label={t('previousSurah')}>
              <SkipBack size={20} fill="currentColor" />
            </button>
            {status === 'failed' ? (
              <button className="btn-action mx-1 px-4" onClick={player.retry}>
                <RotateCw size={18} />
                {t('tryAgain')}
              </button>
            ) : (
              <button
                className="mx-1 flex h-12 w-12 items-center justify-center rounded-full bg-action text-on-action transition-colors hover:bg-action-hover"
                onClick={player.toggle}
                aria-label={t(active ? 'pause' : 'play')}
              >
                {status === 'loading' ? (
                  <LoaderCircle size={22} className="spin" aria-label={t('loading')} />
                ) : active ? (
                  <Pause size={22} fill="currentColor" />
                ) : (
                  <Play size={22} fill="currentColor" className="translate-x-px" />
                )}
              </button>
            )}
            <button className="icon-btn" onClick={() => player.step(1)} aria-label={t('nextSurah')}>
              <SkipForward size={20} fill="currentColor" />
            </button>
          </div>
          <div className="flex justify-end">
            <button className="icon-btn" onClick={() => setOptions(true)} aria-label={t('options')} aria-haspopup="dialog">
              <Ellipsis size={22} />
            </button>
          </div>
        </div>
      </div>
      {options && <Options onClose={() => setOptions(false)} />}
    </section>
  )
}

function Scrubber() {
  const { lang, t } = useLang()
  const position = usePlayer((s) => s.position)
  const duration = usePlayer((s) => s.duration)
  // While dragging, the handle follows the finger and not the sound.
  const [drag, setDrag] = useState<number | null>(null)
  const value = drag ?? position
  const commit = () => {
    if (drag === null) return
    player.seek(drag)
    setDrag(null)
  }
  return (
    <div dir="ltr" className="flex items-center gap-2.5 px-2 text-xs tabular-nums text-soft">
      <span className="min-w-9">{clock(value, lang)}</span>
      <input
        type="range"
        className="slider"
        min={0}
        max={duration || 1}
        step={1}
        value={value}
        disabled={!duration}
        style={{ '--fill': `${duration ? (value / duration) * 100 : 0}%` } as React.CSSProperties}
        aria-label={t('position')}
        aria-valuetext={`${clock(value, lang)} / ${clock(duration, lang)}`}
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
      <span className="min-w-9 text-end">{clock(duration, lang)}</span>
    </div>
  )
}

const SPEEDS = [0.75, 1, 1.25, 1.5]

function Options({ onClose }: { onClose: () => void }) {
  const { lang, t } = useLang()
  const { repeat, shuffle, sleep, surah, narrationId } = usePlayer()
  const { rate, volume } = useSettings()
  const found = useReciters((s) => s.byNarration.get(narrationId))
  const [saving, setSaving] = useState(false)
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 10_000)
    return () => clearInterval(timer)
  }, [])

  const left = sleep && sleep !== 'surah' ? Math.max(1, Math.ceil((sleep.until - Date.now()) / 60_000)) : 0
  const download = async () => {
    if (!found) return
    setSaving(true)
    const s = getSurah(surah)!
    const file = `${String(surah).padStart(3, '0')} ${s.nameTransliteration} - ${found.reciter.name.en}.mp3`
    const ok = await triggerDownload(audioUrl(found.narration, surah), file)
    setSaving(false)
    if (!ok) say(t('downloadFailed'))
  }

  return (
    <Dialog title={t('options')} onClose={onClose}>
      <div className="grid gap-7">
        <Choices
          name="speed"
          label={t('speed')}
          value={rate}
          options={SPEEDS.map((v) => ({ value: v, label: `${lang === 'ar' ? String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]).replace('.', '٫') : v}×` }))}
          onChange={player.setRate}
        />
        <div>
          <Choices<string | number>
            name="sleep"
            label={t('sleepTimer')}
            value={sleep === 'surah' ? 'surah' : sleep ? 'time' : 'off'}
            options={[
              { value: 'off', label: t('sleepOff') },
              ...[15, 30, 60].map((n) => ({ value: n, label: t('minutes', { n }) })),
              { value: 'surah', label: t('endOfSurah') },
            ]}
            onChange={(v) => player.setSleep(v === 'off' ? null : (v as number | 'surah'))}
          />
          {sleep && <p className="mt-2.5 text-sm text-soft">{sleep === 'surah' ? t('sleepAtEnd') : t('sleepLeft', { n: left })}</p>}
        </div>
        <div className="grid gap-1">
          <Toggle label={t('repeatSurah')} on={repeat} onChange={player.toggleRepeat} />
          <Toggle label={t('shuffle')} on={shuffle} onChange={player.toggleShuffle} />
        </div>
        {/* Phones control volume with their own buttons. */}
        <label className="hidden items-center gap-4 text-[0.9375rem] font-medium [@media(hover:hover)]:flex">
          <span className="shrink-0">{t('volume')}</span>
          <input
            type="range"
            dir="ltr"
            className="slider"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            style={{ '--fill': `${volume * 100}%` } as React.CSSProperties}
            onChange={(e) => player.setVolume(Number(e.target.value))}
          />
        </label>
        <button className="btn-quiet" onClick={() => void download()} disabled={saving}>
          <Download size={18} />
          {t(saving ? 'downloading' : 'download')}
        </button>
      </div>
    </Dialog>
  )
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-[0.9375rem] font-medium">
      {label}
      <input type="checkbox" className="h-5 w-5" checked={on} onChange={onChange} />
    </label>
  )
}
