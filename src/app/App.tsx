import { useRef } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { Providers } from './providers'
import { useAudio } from '@/hooks/useAudio'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { useSleepTimerEngine } from '@/hooks/useSleepTimer'
import { useApplyTheme, useAutoIdentityRefresh } from '@/lib/theme'

export default function App() {
  // The single, app-wide <audio> element. Mounted once, controlled by the store.
  const audioRef = useRef<HTMLAudioElement>(null)
  useApplyTheme()
  useAutoIdentityRefresh()
  useAudio(audioRef)
  useKeyboardShortcuts()
  useSleepTimerEngine()

  return (
    <Providers>
      <audio ref={audioRef} preload="metadata" />
      <RouterProvider router={router} />
    </Providers>
  )
}
