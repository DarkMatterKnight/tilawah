import type { Reciter, Moshaf, Surah } from '@/types'
import { SURAHS } from '@/data/surahs'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { usePlayerStore } from '@/store/playerStore'

/** Surahs a reciter actually has available (per the chosen moshaf). */
export function availableSurahs(reciter: Reciter, moshaf?: Moshaf): Surah[] {
  const m = moshaf ?? defaultMoshaf(reciter)
  if (!m) return []
  const set = new Set(m.surahList)
  const list = SURAHS.filter((s) => set.has(s.number))
  return list.length > 0 ? list : SURAHS
}

/**
 * Play a surah with a reciter, queuing the reciter's full available surah list
 * so next/prev work naturally.
 */
export function playSurahWithReciter(surah: Surah, reciter: Reciter, moshaf?: Moshaf) {
  const m = moshaf ?? defaultMoshaf(reciter)
  const queue = availableSurahs(reciter, m)
  usePlayerStore.getState().play(surah, reciter, { queue, moshaf: m })
}

/** Play a reciter from the beginning of their available list. */
export function playReciter(reciter: Reciter, opts?: { shuffle?: boolean; moshaf?: Moshaf }) {
  const queue = availableSurahs(reciter, opts?.moshaf)
  if (queue.length === 0) return
  if (opts?.shuffle && !usePlayerStore.getState().shuffle) {
    usePlayerStore.getState().toggleShuffle()
  }
  usePlayerStore.getState().play(queue[0], reciter, { queue, moshaf: opts?.moshaf })
}
