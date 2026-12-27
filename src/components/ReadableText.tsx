import { useEffect, useState } from 'react'
import { getText, loadText } from '@/lib/quran'
import { findNarration } from '@/lib/reciters'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { setSettings, useSettings } from '@/state/settings'
import { FlowingText } from './FlowingText'
import { MemoriseDialog } from './Memorise'
import { NarrationPicker } from './NarrationPicker'
import { usableNarration } from './rows'
import { VerseDialog } from './ShareDialog'

/** Flowing text where every verse can be played, shared or memorised. */
export function ReadableText({ verses, bare }: { verses: [number, number][]; bare?: boolean }) {
  const preferred = useSettings((s) => s.narrationId)
  const loaded = usePlayer((s) => (s.status === 'idle' ? 0 : s.narrationId))
  const narrationFor = (s: number) => (loaded && findNarration(loaded)?.narration.surahs.includes(s) ? loaded : usableNarration(preferred, s))
  const [opened, setOpened] = useState<[number, number] | null>(null)
  const [learning, setLearning] = useState<[number, number] | null>(null)
  const [picking, setPicking] = useState(0)
  const [, ready] = useState(0)
  const needed = [...new Set(verses.map(([s]) => s))].join()
  useEffect(() => {
    const missing = needed.split(',').map(Number).filter((s) => !getText(s))
    if (missing.length) void Promise.allSettled(missing.map(loadText)).then(() => ready((n) => n + 1))
  }, [needed])
  const play = (s: number, a: number) => player.play(narrationFor(s), s, a)
  return (
    <>
      <FlowingText verses={verses} bare={bare} onPlay={play} onOpen={(s, a) => setOpened([s, a])} />
      {opened && (
        <VerseDialog
          surah={opened[0]}
          ayah={opened[1]}
          onPlay={(a) => play(opened[0], a)}
          onMemorise={(a) => setLearning([opened[0], a])}
          onClose={() => setOpened(null)}
        />
      )}
      {learning && (
        <MemoriseDialog
          surah={learning[0]}
          narrationId={narrationFor(learning[0])}
          from={learning[1]}
          onReciter={() => {
            setPicking(learning[0])
            setLearning(null)
          }}
          onClose={() => setLearning(null)}
        />
      )}
      {picking > 0 && (
        <NarrationPicker
          surah={picking}
          selected={narrationFor(picking)}
          onChoose={(id) => (loaded && player.switchNarration(id) ? undefined : setSettings({ narrationId: id }))}
          onClose={() => setPicking(0)}
        />
      )}
    </>
  )
}
