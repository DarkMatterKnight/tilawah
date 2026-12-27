import type { Plan } from '@/player/engine'
import { fits } from '@/state/memorise'

/** Everything a teacher chose, carried by the link itself: no account, no server. */
export interface SharedPlan {
  plan: Plan
  /** 0 when the link leaves the reciter to the listener. */
  narrationId: number
  hideText: boolean
}

/** /memorise/18?v=1-10&n=118&x=3&r=2&t=1&h=1 */
export function planPath(surah: number, { plan, narrationId, hideText }: SharedPlan): string {
  const q = [`v=${plan.from}-${plan.to}`, `n=${narrationId}`, `x=${plan.each}`, `r=${plan.rounds}`]
  if (plan.turn) q.push('t=1')
  if (hideText) q.push('h=1')
  return `/memorise/${surah}?${q.join('&')}`
}

/** Reads such a link. Anything out of range makes it no plan at all, never a wrong one. */
export function readPlan(surah: number, query: URLSearchParams): SharedPlan | null {
  const verses = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(query.get('v') ?? '')
  if (!verses) return null
  const number = (key: string, otherwise: number) => {
    const value = query.get(key)
    return value === null ? otherwise : /^\d{1,8}$/.test(value) ? Number(value) : NaN
  }
  const plan: Plan = {
    from: Number(verses[1]),
    to: Number(verses[2] ?? verses[1]),
    each: number('x', 3),
    rounds: number('r', 1),
    turn: query.get('t') === '1',
  }
  return fits(surah, plan) ? { plan, narrationId: number('n', 0) || 0, hideText: query.get('h') === '1' } : null
}
