import { useEffect, useState, type ComponentType } from 'react'
import { useLang } from '@/lib/router'
import { closeNowPlaying, useView } from '@/state/view'
import { say } from './ui'

const load = () => import('./NowPlaying').then((m) => m.default)

/** Fetches the full-screen player ahead of time, so it opens at once. */
export const warmNowPlaying = () => void load().catch(() => {})

export function NowPlayingHost() {
  const { t } = useLang()
  const open = useView((s) => s.nowPlaying)
  const [Screen, setScreen] = useState<ComponentType | null>(null)
  useEffect(() => {
    if (!open || Screen) return
    load().then(
      (S) => setScreen(() => S),
      () => {
        void closeNowPlaying()
        say(t('loadFailed'))
      },
    )
  }, [open, Screen, t])
  return open && Screen ? <Screen /> : null
}
