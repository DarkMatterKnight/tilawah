import type { Reciter, Moshaf, Surah } from '@/types'
import { SURAHS, getSurah } from '@/data/surahs'
import type { FamousRecitation } from '@/data/famousRecitations'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { getCuratedAudioUrl } from '@/lib/api/curatedRecitations'
import { usePlayerStore } from '@/store/playerStore'

/**
 * Surahs a reciter actually hosts (per the chosen moshaf). We intentionally do
 * NOT fall back to all 114 when the list is sparse — queueing surahs the
 * reciter doesn't host is exactly what caused "couldn't load" on next().
 */
export function availableSurahs(reciter: Reciter, moshaf?: Moshaf): Surah[] {
  const m = moshaf ?? defaultMoshaf(reciter)
  if (!m) return []
  const set = new Set(m.surahList)
  return SURAHS.filter((s) => set.has(s.number))
}

/**
 * Play a surah with a reciter, queuing the reciter's full available surah list
 * so next/prev work naturally. Reciters sourced from QUL instead of mp3quran
 * (see curatedRecitations.ts) resolve their audio URL from static per-surah
 * data instead of templating one from a moshaf.
 */
export async function playSurahWithReciter(
  surah: Surah,
  reciter: Reciter,
  moshaf?: Moshaf,
  opts?: { startAt?: number },
) {
  if (reciter.curatedSlug) {
    const audioUrl = await getCuratedAudioUrl(reciter.curatedSlug, surah.number)
    if (!audioUrl) return
    const queue = availableSurahs(reciter, moshaf)
    usePlayerStore.getState().play(surah, reciter, { queue, audioUrl, startAt: opts?.startAt })
    return
  }
  const m = moshaf ?? defaultMoshaf(reciter)
  const queue = availableSurahs(reciter, m)
  usePlayerStore.getState().play(surah, reciter, { queue, moshaf: m, startAt: opts?.startAt })
}

/** Play a reciter from the beginning of their available list. */
export async function playReciter(reciter: Reciter, opts?: { shuffle?: boolean; moshaf?: Moshaf }) {
  const queue = availableSurahs(reciter, opts?.moshaf)
  if (queue.length === 0) return
  if (opts?.shuffle && !usePlayerStore.getState().shuffle) {
    usePlayerStore.getState().toggleShuffle()
  }
  if (reciter.curatedSlug) {
    const audioUrl = await getCuratedAudioUrl(reciter.curatedSlug, queue[0].number)
    if (!audioUrl) return
    usePlayerStore.getState().play(queue[0], reciter, { queue, audioUrl })
    return
  }
  usePlayerStore.getState().play(queue[0], reciter, { queue, moshaf: opts?.moshaf })
}

/** Play a curated famous recitation via its direct audio URL. */
export function playFamous(entry: FamousRecitation) {
  const surah = getSurah(entry.surahNumber)
  if (!surah) return
  const reciter: Reciter = {
    id: -Math.abs(hashId(entry.id)),
    name: entry.reciterName,
    arabicName: entry.reciterArabic,
    moshaf: [],
  }
  usePlayerStore.getState().play(surah, reciter, { audioUrl: entry.audioUrl, queue: [surah] })
}

function hashId(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return h || 1
}
