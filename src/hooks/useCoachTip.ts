import { useState } from 'react'
import { cacheGet, cacheSet } from '@/lib/cache'

export const TIP_IDS = ['narration', 'expand', 'download', 'identity'] as const
export type TipId = (typeof TIP_IDS)[number]

const KEY = 'onboarding-seen'

function seenTips(): TipId[] {
  return cacheGet<TipId[]>(KEY) ?? []
}

function markSeen(id: TipId): TipId[] {
  const next = seenTips().includes(id) ? seenTips() : [...seenTips(), id]
  cacheSet(KEY, next)
  return next
}

/**
 * One-shot onboarding coach-mark: shows once per `id`, forever, then never
 * again. "Skip" opts out of every remaining tip in one action.
 */
export function useCoachTip(id: TipId) {
  const [seen, setSeen] = useState(() => seenTips())

  return {
    show: !seen.includes(id),
    gotIt: () => setSeen(markSeen(id)),
    skip: () => {
      cacheSet(KEY, [...TIP_IDS])
      setSeen([...TIP_IDS])
    },
  }
}
