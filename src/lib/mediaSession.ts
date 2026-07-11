// Wires the OS media controls / lock-screen "now playing" to the player.

interface NowPlaying {
  title: string
  artist: string
  artwork?: string | null
}

interface Handlers {
  play: () => void
  pause: () => void
  next: () => void
  prev: () => void
  seekTo: (t: number) => void
  seekBy: (delta: number) => void
}

const has = () => typeof navigator !== 'undefined' && 'mediaSession' in navigator

/** Lock screen shows the surah + reciter (not the website name). */
export function setNowPlaying({ title, artist, artwork }: NowPlaying) {
  if (!has() || typeof MediaMetadata === 'undefined') return
  const art = artwork ?? '/icon-512.svg'
  navigator.mediaSession.metadata = new MediaMetadata({
    title,
    artist,
    album: 'Tilawah · تلاوة',
    artwork: [
      {
        src: art,
        sizes: '512x512',
        type: art.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg',
      },
    ],
  })
}

export function setMediaHandlers(h: Handlers) {
  if (!has()) return
  const ms = navigator.mediaSession
  const set = (action: MediaSessionAction, cb: MediaSessionActionHandler | null) => {
    try {
      ms.setActionHandler(action, cb)
    } catch {
      /* unsupported action */
    }
  }
  set('play', () => h.play())
  set('pause', () => h.pause())
  set('previoustrack', () => h.prev())
  set('nexttrack', () => h.next())
  set('seekbackward', (d) => h.seekBy(-(d.seekOffset ?? 10)))
  set('seekforward', (d) => h.seekBy(d.seekOffset ?? 10))
  set('seekto', (d) => {
    if (d.seekTime != null) h.seekTo(d.seekTime)
  })
}

export function setPlaybackState(state: 'playing' | 'paused' | 'none') {
  if (!has()) return
  navigator.mediaSession.playbackState = state
}

export function setPositionState(duration: number, position: number, rate: number) {
  if (!has() || typeof navigator.mediaSession.setPositionState !== 'function') return
  if (!Number.isFinite(duration) || duration <= 0) return
  try {
    navigator.mediaSession.setPositionState({
      duration,
      position: Math.min(position, duration),
      playbackRate: rate || 1,
    })
  } catch {
    /* invalid state values */
  }
}
