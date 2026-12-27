import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { getSurah } from '@/data/surahs'
import { isRecord, saved, whole } from '@/lib/storage'
import type { Plan } from '@/player/engine'

interface Memorising {
  /** The last plan used for each surah. */
  plans: Record<number, Plan>
  hideText: boolean
}

/** Whether a plan makes sense for this surah. */
export function fits(surah: number, p: unknown): boolean {
  const last = getSurah(surah)?.ayahCount
  return (
    !!last &&
    isRecord(p) &&
    whole(p.from, 1, last) &&
    whole(p.to, p.from, last) &&
    whole(p.each, 1, 20) &&
    whole(p.rounds, 0, 20) &&
    typeof p.turn === 'boolean'
  )
}

export const useMemorise = create<Memorising>()(
  persist(() => ({ plans: {}, hideText: false }) as Memorising, {
    name: 'tilawah:memorise',
    storage: saved as PersistStorage<Memorising>,
    merge: (state) => ({
      hideText: isRecord(state) && state.hideText === true,
      plans: Object.fromEntries(Object.entries(isRecord(state) && isRecord(state.plans) ? state.plans : {}).filter(([n, p]) => fits(Number(n), p))) as Record<
        number,
        Plan
      >,
    }),
  }),
)

export const planFor = (surah: number): Plan =>
  useMemorise.getState().plans[surah] ?? { from: 1, to: Math.min(5, getSurah(surah)!.ayahCount), each: 3, rounds: 1, turn: false }

export const savePlan = (surah: number, plan: Plan) => useMemorise.setState((s) => ({ plans: { ...s.plans, [surah]: plan } }))
export const setHideText = (hideText: boolean) => useMemorise.setState({ hideText })
export const toggleHideText = () => useMemorise.setState((s) => ({ hideText: !s.hideText }))
