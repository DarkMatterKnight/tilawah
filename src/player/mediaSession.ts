// Lock-screen and headphone controls.

interface Handlers {
  play: () => void
  pause: () => void
  next: () => void
  previous: () => void
  seek: (time: number) => void
}

const session = () => (typeof navigator !== 'undefined' && 'mediaSession' in navigator ? navigator.mediaSession : null)

export function describeTrack(title: string, artist: string): void {
  const ms = session()
  if (!ms || typeof MediaMetadata === 'undefined') return
  ms.metadata = new MediaMetadata({
    title,
    artist,
    artwork: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  })
}

export function bindControls(h: Handlers): void {
  const ms = session()
  if (!ms) return
  const on = (action: MediaSessionAction, handler: MediaSessionActionHandler) => {
    try {
      ms.setActionHandler(action, handler)
    } catch {
      // This browser doesn't offer the control.
    }
  }
  on('play', h.play)
  on('pause', h.pause)
  // No 10-second skips: iOS shows those instead of previous/next surah.
  on('previoustrack', h.previous)
  on('nexttrack', h.next)
  on('seekto', (d) => d.seekTime != null && h.seek(d.seekTime))
}

export function reportProgress(playing: boolean, position: number, duration: number, rate: number): void {
  const ms = session()
  if (!ms) return
  ms.playbackState = playing ? 'playing' : 'paused'
  if (!(duration > 0) || !ms.setPositionState) return
  try {
    ms.setPositionState({ duration, position: Math.min(position, duration), playbackRate: rate })
  } catch {
    // Position briefly out of range while a new recording loads.
  }
}
