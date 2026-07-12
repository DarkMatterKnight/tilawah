import { useEffect, type RefObject } from 'react'
import { usePlayerStore } from '@/store/playerStore'
import { setPositionState } from '@/lib/mediaSession'
import { createApproxTracker, type ApproxAyahTracker } from '@/lib/verseSync'

/**
 * Binds the singleton <audio> element (mounted once in App) to the player store.
 * All playback state flows: store actions → element; element events → store.
 */
export function useAudio(ref: RefObject<HTMLAudioElement>) {
  const attachAudio = usePlayerStore((s) => s.attachAudio)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.crossOrigin = 'anonymous' // required before any src is set, for the approx-sync analyser below
    attachAudio(el)

    const store = usePlayerStore.getState
    let lastPersist = 0

    // Approximate verse sync (see lib/verseSync): only runs when there's no
    // exact timing anywhere for the current recitation. Tracker is recreated
    // (fresh noise-floor state) whenever the surah/reciter changes, or the
    // track restarts from ayah 1 (repeat-one) — it only ever counts forward.
    let tracker: ApproxAyahTracker | null = null
    const unsubscribeTrack = usePlayerStore.subscribe((state, prev) => {
      const trackChanged =
        state.currentSurah?.number !== prev.currentSurah?.number || state.currentReciter?.id !== prev.currentReciter?.id
      const restarted = state.currentAyah === 1 && prev.currentAyah !== 1
      if (trackChanged || restarted) tracker = null
    })
    let rafId = 0
    const tick = () => {
      const s = store()
      if (s.isPlaying && s.playbackMode === 'surah' && s.ayahTimings === null) {
        tracker ??= createApproxTracker(el)
        if (tracker?.tick()) s._advanceApproxAyah()
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    const onPlay = () => store()._setPlaying(true)
    const onPause = () => store()._setPlaying(false)
    const onTimeUpdate = () => {
      store()._syncTime(el.currentTime, el.duration)
      store()._syncAyahFromTime(el.currentTime) // follow-along highlight (timed reciters)
      setPositionState(el.duration, el.currentTime, el.playbackRate)
      // Persist continue-listening roughly every 10s of playback.
      const now = Date.now()
      if (now - lastPersist > 10_000) {
        lastPersist = now
        store()._persistProgress()
      }
    }
    const onLoadedMeta = () => store()._syncTime(el.currentTime, el.duration)
    const onProgress = () => {
      try {
        if (el.buffered.length > 0) {
          store()._syncBuffered(el.buffered.end(el.buffered.length - 1))
        }
      } catch {
        /* ignore */
      }
    }
    const onEnded = () => store()._onEnded()
    const onError = () => store()._onError()

    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onPause)
    el.addEventListener('timeupdate', onTimeUpdate)
    el.addEventListener('loadedmetadata', onLoadedMeta)
    el.addEventListener('progress', onProgress)
    el.addEventListener('ended', onEnded)
    el.addEventListener('error', onError)

    return () => {
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onPause)
      el.removeEventListener('timeupdate', onTimeUpdate)
      el.removeEventListener('loadedmetadata', onLoadedMeta)
      el.removeEventListener('progress', onProgress)
      el.removeEventListener('ended', onEnded)
      el.removeEventListener('error', onError)
      cancelAnimationFrame(rafId)
      unsubscribeTrack()
    }
  }, [ref, attachAudio])
}
