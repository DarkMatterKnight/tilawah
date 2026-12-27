import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getSurah } from '@/data/surahs'
import { triggerDownload } from '@/lib/download'
import { audioUrl, useReciters } from '@/lib/reciters'
import { useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { useSettings } from '@/state/settings'
import { Choices, Dialog, say, Segment, Switch } from './ui'

const SPEEDS = [0.75, 1, 1.25, 1.5]

export function PlayerOptions({ onClose }: { onClose: () => void }) {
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
        <Segment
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
          <Switch label={t('repeatSurah')} on={repeat} onChange={player.toggleRepeat} />
          <Switch label={t('shuffle')} on={shuffle} onChange={player.toggleShuffle} />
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
            style={{ '--fill': `calc(7px + ${volume} * (100% - 14px))` } as React.CSSProperties}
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
