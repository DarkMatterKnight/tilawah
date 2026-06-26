import { useEffect } from 'react'
import { usePlayerStore } from '@/store/playerStore'

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable
}

/**
 * Global media shortcuts:
 *   Space → play/pause · ←/→ → seek ±10s · M → mute · J/K → prev/next surah
 * Ignored while typing in an input/textarea/contenteditable.
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
      const s = usePlayerStore.getState()
      if (!s.currentSurah && e.code !== 'Space') return

      switch (e.code) {
        case 'Space':
          e.preventDefault()
          if (s.currentSurah) s.togglePlay()
          break
        case 'ArrowLeft':
          e.preventDefault()
          s.seek(s.currentTime - 10)
          break
        case 'ArrowRight':
          e.preventDefault()
          s.seek(s.currentTime + 10)
          break
        case 'KeyM':
          s.toggleMute()
          break
        case 'KeyJ':
          s.prev()
          break
        case 'KeyK':
          s.next()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
