import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { DEFAULT_NARRATION, findNarration, narrationLabel } from '@/lib/reciters'
import { useLang } from '@/lib/router'
import { getTimings } from '@/player/timings'
import { NarrationPicker } from './NarrationPicker'
import { usableNarration } from './rows'
import { Portrait } from './ui'

/**
 * The wanted recording if its verse times are known, otherwise the default:
 * without them a recording can't start at a verse or stop at one.
 */
export function useTimedNarration(wanted: number, surah: number): number {
  const id = usableNarration(wanted, surah)
  const [usable, setUsable] = useState(id)
  useEffect(() => {
    let gone = false
    setUsable(id)
    const narration = findNarration(id)?.narration
    if (narration) void getTimings(narration, surah).then((times) => !gone && !times && setUsable(DEFAULT_NARRATION))
    return () => void (gone = true)
  }, [id, surah])
  return usable
}

/** The chosen reciter, on a cover; tapping it opens the list. */
export function ReciterChoice({ surah, narrationId, onChoose }: { surah: number; narrationId: number; onChoose: (id: number) => void }) {
  const { lang, t } = useLang()
  const [picking, setPicking] = useState(false)
  const found = findNarration(narrationId)
  if (!found) return null
  return (
    <>
      <button className="on-cover-quiet min-h-14 min-w-0 !justify-start !gap-3 py-1.5 !pe-4 !ps-2 text-start" onClick={() => setPicking(true)} aria-haspopup="dialog">
        <span className="sr-only">{t('changeReciter')}: </span>
        <Portrait reciter={found.reciter} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium leading-snug">{found.reciter.name[lang]}</span>
          <span className="block truncate text-sm font-normal leading-snug">{narrationLabel(found.narration, lang)}</span>
        </span>
        <ChevronDown size={20} className="shrink-0" />
      </button>
      {picking && <NarrationPicker surah={surah} selected={narrationId} onChoose={onChoose} onClose={() => setPicking(false)} />}
    </>
  )
}
