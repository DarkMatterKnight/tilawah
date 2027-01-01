import { SURAHS } from '@/data/surahs'
import { firstOn, pageOf } from '@/lib/pages'
import { markPages } from '@/state/library'
import { usePlayer } from './engine'

/**
 * Counts a Mushaf page as heard when its recitation ran from its first verse
 * to its last without a jump. Skipping ahead never counts.
 */
export function followPages(finished: () => void): () => void {
  /** The page being heard from its beginning, or 0. */
  let whole = 0
  return usePlayer.subscribe((s, was) => {
    if (s.surah === was.surah && s.ayah === was.ayah) return
    if (!s.timings || s.loop || s.status === 'idle') return void (whole = 0)
    const sameSurah = s.surah === was.surah
    const next = sameSurah ? s.ayah === was.ayah + 1 : s.surah === was.surah + 1 && was.ayah === SURAHS[was.surah - 1]?.ayahCount && s.ayah <= 1
    // The pause before verse 1 belongs to neither page.
    if (s.ayah === 0) return void (next || (whole = 0))
    const page = pageOf(s.surah, s.ayah)
    const [surah, ayah] = firstOn(page)
    if (next && whole && page === whole + 1 && markPages(whole)) finished()
    if (surah === s.surah && ayah === s.ayah) whole = page
    else if (!next || (whole && page !== whole)) whole = 0
  })
}
