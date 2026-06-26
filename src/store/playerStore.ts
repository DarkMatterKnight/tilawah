import { create } from 'zustand'
import type {
  Surah,
  Reciter,
  Moshaf,
  RepeatMode,
  PlaybackMode,
  PlaybackRate,
  ContinueListeningEntry,
} from '@/types'
import { surahAudioUrl } from '@/lib/audioUrl'
import { everyayahFolderForReciter, everyayahUrl } from '@/lib/api/everyayah'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { cacheGet, cacheSet } from '@/lib/cache'
import { useSettingsStore } from './settingsStore'
import { toast } from './toastStore'

const CONTINUE_KEY = 'continue-listening'
const RECENT_KEY = 'recently-played'
const RECENT_MAX = 16

function recordRecent(entry: ContinueListeningEntry) {
  const list = cacheGet<ContinueListeningEntry[]>(RECENT_KEY) ?? []
  const deduped = list.filter(
    (e) => !(e.surahNumber === entry.surahNumber && e.reciterId === entry.reciterId),
  )
  deduped.unshift(entry)
  cacheSet(RECENT_KEY, deduped.slice(0, RECENT_MAX))
}

interface PlayCtx {
  /** Optional queue (defaults to just the played surah). */
  queue?: Surah[]
  /** Optional explicit moshaf (defaults to the reciter's largest set). */
  moshaf?: Moshaf
  /** Start position in seconds (used to resume). */
  startAt?: number
}

interface PlayerState {
  currentSurah: Surah | null
  currentReciter: Reciter | null
  currentMoshaf: Moshaf | null

  isPlaying: boolean
  currentTime: number
  duration: number
  buffered: number
  volume: number
  muted: boolean

  queue: Surah[]
  queueIndex: number
  order: number[] // play order over queue indices (handles shuffle)

  repeatMode: RepeatMode
  shuffle: boolean
  playbackRate: PlaybackRate

  playbackMode: PlaybackMode
  currentAyah: number // 1-based, used in ayah mode + highlight
  everyayahFolder: string | null // null → verse mode unavailable for reciter

  sleepDeadline: number | null // epoch ms or null
  isFullscreen: boolean

  // ── internal wiring ──
  attachAudio: (el: HTMLAudioElement) => void

  // ── transport ──
  play: (surah: Surah, reciter: Reciter, ctx?: PlayCtx) => void
  togglePlay: () => void
  pause: () => void
  resume: () => void
  seek: (time: number) => void
  next: () => void
  prev: () => void

  setVolume: (v: number) => void
  toggleMute: () => void
  setRepeat: (mode: RepeatMode) => void
  cycleRepeat: () => void
  toggleShuffle: () => void
  setPlaybackRate: (r: PlaybackRate) => void

  setQueue: (surahs: Surah[], startIndex: number) => void
  addToQueue: (surah: Surah) => void

  setPlaybackMode: (mode: PlaybackMode) => void
  goToAyah: (ayah: number) => void

  setSleepMinutes: (minutes: number) => void
  setSleepEndOfSurah: () => void
  clearSleep: () => void

  openFullscreen: () => void
  closeFullscreen: () => void

  // ── event-driven (called by useAudio) ──
  _syncTime: (t: number, d: number) => void
  _syncBuffered: (b: number) => void
  _setPlaying: (p: boolean) => void
  _onEnded: () => void
  _onError: () => void
  _persistProgress: () => void
}

let audio: HTMLAudioElement | null = null

function buildShuffleOrder(length: number, keepFirst: number): number[] {
  const idx = Array.from({ length }, (_, i) => i).filter((i) => i !== keepFirst)
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return [keepFirst, ...idx]
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  /** Build the correct src for the current surah/mode and start playback. */
  function loadAndPlay(startAt = 0) {
    const { currentSurah, currentMoshaf, playbackMode, currentAyah, everyayahFolder } = get()
    if (!audio || !currentSurah || !currentMoshaf) return

    const src =
      playbackMode === 'ayah' && everyayahFolder
        ? everyayahUrl(everyayahFolder, currentSurah.number, currentAyah)
        : surahAudioUrl(currentMoshaf, currentSurah.number)

    if (audio.src !== src) audio.src = src
    audio.currentTime = startAt
    audio.playbackRate = get().playbackRate
    const p = audio.play()
    if (p) p.catch(() => set({ isPlaying: false }))
  }

  return {
    currentSurah: null,
    currentReciter: null,
    currentMoshaf: null,

    isPlaying: false,
    currentTime: 0,
    duration: 0,
    buffered: 0,
    volume: 0.9,
    muted: false,

    queue: [],
    queueIndex: 0,
    order: [],

    repeatMode: 'none',
    shuffle: false,
    playbackRate: 1,

    playbackMode: 'surah',
    currentAyah: 1,
    everyayahFolder: null,

    sleepDeadline: null,
    isFullscreen: false,

    attachAudio: (el) => {
      audio = el
      const settings = useSettingsStore.getState()
      el.volume = settings.defaultVolume
      set({ volume: settings.defaultVolume, playbackRate: settings.defaultPlaybackRate })
    },

    play: (surah, reciter, ctx = {}) => {
      const moshaf = ctx.moshaf ?? defaultMoshaf(reciter)
      if (!moshaf) {
        toast.error('This reciter has no available recitation.')
        return
      }
      const folder = everyayahFolderForReciter(reciter.name)
      const queue = ctx.queue && ctx.queue.length ? ctx.queue : [surah]
      const startIndex = Math.max(0, queue.findIndex((s) => s.number === surah.number))
      const order = get().shuffle
        ? buildShuffleOrder(queue.length, startIndex)
        : queue.map((_, i) => i)

      set({
        currentSurah: surah,
        currentReciter: reciter,
        currentMoshaf: moshaf,
        queue,
        queueIndex: startIndex,
        order,
        everyayahFolder: folder,
        // Reset to surah mode unless the reciter supports verse mode AND the
        // user was already in verse mode.
        playbackMode: folder ? get().playbackMode : 'surah',
        currentAyah: 1,
        currentTime: 0,
        duration: 0,
      })
      recordRecent({
        surahNumber: surah.number,
        reciterId: reciter.id,
        moshafId: moshaf.id,
        position: 0,
        ts: Date.now(),
      })
      loadAndPlay(ctx.startAt ?? 0)
    },

    togglePlay: () => (get().isPlaying ? get().pause() : get().resume()),

    pause: () => {
      audio?.pause()
      set({ isPlaying: false })
      get()._persistProgress()
    },

    resume: () => {
      if (!audio || !get().currentSurah) return
      if (!audio.src) {
        loadAndPlay(get().currentTime)
        return
      }
      const p = audio.play()
      if (p) p.catch(() => set({ isPlaying: false }))
    },

    seek: (time) => {
      if (!audio) return
      audio.currentTime = Math.max(0, Math.min(time, audio.duration || time))
      set({ currentTime: audio.currentTime })
    },

    next: () => {
      const { order, queueIndex, queue, repeatMode } = get()
      if (queue.length === 0) return
      const pos = order.indexOf(queueIndex)
      let nextPos = pos + 1
      if (nextPos >= order.length) {
        if (repeatMode === 'all') nextPos = 0
        else {
          get().pause()
          return
        }
      }
      const nextIndex = order[nextPos]
      set({ queueIndex: nextIndex, currentSurah: queue[nextIndex], currentAyah: 1, currentTime: 0 })
      loadAndPlay(0)
    },

    prev: () => {
      const { order, queueIndex, queue, currentTime } = get()
      if (queue.length === 0) return
      if (currentTime > 3) {
        get().seek(0)
        return
      }
      const pos = order.indexOf(queueIndex)
      const prevPos = pos - 1
      if (prevPos < 0) {
        get().seek(0)
        return
      }
      const prevIndex = order[prevPos]
      set({ queueIndex: prevIndex, currentSurah: queue[prevIndex], currentAyah: 1, currentTime: 0 })
      loadAndPlay(0)
    },

    setVolume: (v) => {
      const vol = Math.max(0, Math.min(1, v))
      if (audio) audio.volume = vol
      set({ volume: vol, muted: vol === 0 })
    },

    toggleMute: () => {
      const muted = !get().muted
      if (audio) audio.muted = muted
      set({ muted })
    },

    setRepeat: (repeatMode) => set({ repeatMode }),
    cycleRepeat: () => {
      const order: RepeatMode[] = ['none', 'all', 'one']
      const i = order.indexOf(get().repeatMode)
      set({ repeatMode: order[(i + 1) % order.length] })
    },

    toggleShuffle: () => {
      const shuffle = !get().shuffle
      const { queue, queueIndex } = get()
      const order = shuffle
        ? buildShuffleOrder(queue.length, queueIndex)
        : queue.map((_, i) => i)
      set({ shuffle, order })
    },

    setPlaybackRate: (playbackRate) => {
      if (audio) audio.playbackRate = playbackRate
      set({ playbackRate })
    },

    setQueue: (surahs, startIndex) => {
      const order = get().shuffle
        ? buildShuffleOrder(surahs.length, startIndex)
        : surahs.map((_, i) => i)
      set({ queue: surahs, queueIndex: startIndex, order })
    },

    addToQueue: (surah) => {
      const queue = [...get().queue, surah]
      const order = get().shuffle ? [...get().order, queue.length - 1] : queue.map((_, i) => i)
      set({ queue, order })
      toast.info(`Added “${surah.nameTransliteration}” to queue`)
    },

    setPlaybackMode: (mode) => {
      if (mode === 'ayah' && !get().everyayahFolder) {
        toast.info('Verse-by-verse is not available for this reciter.')
        return
      }
      const wasPlaying = get().isPlaying
      set({ playbackMode: mode })
      if (get().currentSurah) loadAndPlay(mode === 'ayah' ? 0 : get().currentTime)
      if (!wasPlaying) get().pause()
    },

    goToAyah: (ayah) => {
      const { currentSurah, playbackMode } = get()
      if (!currentSurah) return
      const clamped = Math.max(1, Math.min(ayah, currentSurah.ayahCount))
      set({ currentAyah: clamped })
      if (playbackMode === 'ayah') loadAndPlay(0)
    },

    setSleepMinutes: (minutes) => {
      set({ sleepDeadline: Date.now() + minutes * 60_000 })
      toast.success(`Sleep timer set for ${minutes} minutes`)
    },
    setSleepEndOfSurah: () => {
      set({ sleepDeadline: -1 }) // sentinel: stop when current surah ends
      toast.success('Will stop at the end of this surah')
    },
    clearSleep: () => set({ sleepDeadline: null }),

    openFullscreen: () => set({ isFullscreen: true }),
    closeFullscreen: () => set({ isFullscreen: false }),

    _syncTime: (t, d) => set({ currentTime: t, duration: Number.isFinite(d) ? d : 0 }),
    _syncBuffered: (b) => set({ buffered: b }),
    _setPlaying: (p) => set({ isPlaying: p }),

    _onEnded: () => {
      const { playbackMode, currentSurah, currentAyah, repeatMode, sleepDeadline } = get()

      // End-of-surah sleep sentinel.
      if (sleepDeadline === -1) {
        set({ sleepDeadline: null })
        get().pause()
        toast.info('Sleep timer: playback stopped')
        return
      }

      // Verse mode: advance ayah within the surah first.
      if (playbackMode === 'ayah' && currentSurah && currentAyah < currentSurah.ayahCount) {
        set({ currentAyah: currentAyah + 1 })
        loadAndPlay(0)
        return
      }

      if (repeatMode === 'one') {
        set({ currentAyah: playbackMode === 'ayah' ? 1 : get().currentAyah })
        loadAndPlay(0)
        return
      }

      get().next()
    },

    _onError: () => {
      const { currentSurah, currentReciter, playbackMode, everyayahFolder } = get()
      if (!currentSurah) return
      // Fallback: full-surah CDN failed but verse-by-verse is available.
      if (playbackMode === 'surah' && everyayahFolder) {
        toast.info('Audio source failed — switching to verse-by-verse.')
        set({ playbackMode: 'ayah', currentAyah: 1 })
        loadAndPlay(0)
        return
      }
      toast.error(
        `Couldn't load audio${currentReciter ? ` for ${currentReciter.name}` : ''}. Try another reciter.`,
      )
      set({ isPlaying: false })
    },

    _persistProgress: () => {
      const { currentSurah, currentReciter, currentMoshaf, currentTime } = get()
      if (!currentSurah || !currentReciter || !currentMoshaf) return
      const entry: ContinueListeningEntry = {
        surahNumber: currentSurah.number,
        reciterId: currentReciter.id,
        moshafId: currentMoshaf.id,
        position: currentTime,
        ts: Date.now(),
      }
      cacheSet(CONTINUE_KEY, entry)
    },
  }
})

export function getContinueListening(): ContinueListeningEntry | null {
  return cacheGet<ContinueListeningEntry>(CONTINUE_KEY)
}

export function getRecentlyPlayed(): ContinueListeningEntry[] {
  return cacheGet<ContinueListeningEntry[]>(RECENT_KEY) ?? []
}
