import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getSurah } from '@/data/surahs'
import type { Plan } from '@/player/engine'

interface Memorising {
  /** The last plan used for each surah. */
  plans: Record<number, Plan>
  hideText: boolean
}

export const useMemorise = create<Memorising>()(
  persist(() => ({ plans: {}, hideText: false }) as Memorising, { name: 'tilawah:memorise' }),
)

export const planFor = (surah: number): Plan =>
  useMemorise.getState().plans[surah] ?? { from: 1, to: Math.min(5, getSurah(surah)!.ayahCount), each: 3, rounds: 1, turn: false }

export const savePlan = (surah: number, plan: Plan) => useMemorise.setState((s) => ({ plans: { ...s.plans, [surah]: plan } }))
export const toggleHideText = () => useMemorise.setState((s) => ({ hideText: !s.hideText }))
