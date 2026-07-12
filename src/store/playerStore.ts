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
import { getAyahTimings, ayahAtTime, type AyahTiming } from '@/lib/api/timing'
import { getCuratedAudioUrl, getCuratedTiming } from '@/lib/api/curatedRecitations'
import { cacheGet, cacheSet } from '@/lib/cache'
import { reciterImageUrl } from '@/data/reciterImages'
import { setNowPlaying, setMediaHandlers, setPlaybackState, setPositionState } from '@/lib/mediaSession'
import { useSettingsStore } from './settingsStore'
import { useKhatamStore } from './khatamStore'
import { toast } from './toastStore'
import { tr } from '@/i18n'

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
  queue?: Surah[]
  moshaf?: Moshaf
  startAt?: number
  /** Custom audio URL (famous/live recordings not tied to an mp3quran moshaf). */
  audioUrl?: string
}

interface PlayerState {
  currentSurah: Surah | null
  currentReciter: Reciter | null
  currentMoshaf: Moshaf | null
  customUrl: string | null

  isPlaying: boolean
  currentTime: number
  duration: number
  buffered: number
  volume: number
  muted: boolean

  queue: Surah[]
  queueIndex: number
  order: number[]

  repeatMode: RepeatMode
  shuffle: boolean
  playbackRate: PlaybackRate

  playbackMode: PlaybackMode
  currentAyah: number
  everyayahFolder: string | null
  /** undefined = not yet resolved; null = resolved, confirmed no exact timing exists. */
  ayahTimings: AyahTiming[] | null | undefined

  sleepDeadline: number | null
  isFullscreen: boolean

  attachAudio: (el: HTMLAudioElement) => void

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

  _syncTime: (t: number, d: number) => void
  _syncBuffered: (b: number) => void
  _syncAyahFromTime: (t: number) => void
  _advanceApproxAyah: () => void
  _setPlaying: (p: boolean) => void
  _onEnded: () => void
  _onError: () => void
  _persistProgress: () => void
}

let audio: HTMLAudioElement | null = null
let errorSkips = 0 // guards against looping over un-hosted surahs

function buildShuffleOrder(length: number, keepFirst: number): number[] {
  const idx = Array.from({ length }, (_, i) => i).filter((i) => i !== keepFirst)
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return [keepFirst, ...idx]
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  function srcForCurrent(): string | null {
    const { currentSurah, currentMoshaf, playbackMode, currentAyah, everyayahFolder, customUrl } = get()
    if (!currentSurah) return null
    if (customUrl) return customUrl
    if (playbackMode === 'ayah' && everyayahFolder) {
      return everyayahUrl(everyayahFolder, currentSurah.number, currentAyah)
    }
    return currentMoshaf ? surahAudioUrl(currentMoshaf, currentSurah.number) : null
  }

  function loadAndPlay(startAt = 0) {
    if (!audio) return
    const src = srcForCurrent()
    if (!src) return
    if (audio.src !== src) audio.src = src
    audio.currentTime = startAt
    audio.playbackRate = get().playbackRate
    const p = audio.play()
    if (p) p.catch(() => set({ isPlaying: false }))
  }

  function updateNowPlaying() {
    const { currentSurah, currentReciter } = get()
    if (!currentSurah) return
    setNowPlaying({
      title: `${currentSurah.nameArabic} · ${currentSurah.nameTransliteration}`,
      artist: currentReciter?.name ?? 'Tilawah',
      artwork: reciterImageUrl(currentReciter?.name),
    })
  }

  async function loadTimings() {
    const { currentSurah, currentReciter, currentMoshaf, customUrl } = get()
    if (!currentSurah) {
      set({ ayahTimings: null })
      return
    }

    // Curated (QUL) reciters carry their own exact timing regardless of the
    // moshaf/customUrl split below — they always play via a resolved audioUrl.
    const curatedSlug = currentReciter?.curatedSlug
    if (curatedSlug) {
      const surahNo = currentSurah.number
      const timings = await getCuratedTiming(curatedSlug, surahNo)
      const cur = get()
      if (cur.currentSurah?.number === surahNo && cur.currentReciter?.curatedSlug === curatedSlug) {
        set({ ayahTimings: timings })
      }
      return
    }

    if (!currentMoshaf || customUrl) {
      set({ ayahTimings: null })
      return
    }
    const surahNo = currentSurah.number
    const moshafId = currentMoshaf.id
    const timings = await getAyahTimings(surahNo, moshafId)
    const cur = get()
    if (cur.currentSurah?.number === surahNo && cur.currentMoshaf?.id === moshafId && !cur.customUrl) {
      set({ ayahTimings: timings })
    }
  }

  return {
    currentSurah: null,
    currentReciter: null,
    currentMoshaf: null,
    customUrl: null,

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
    ayahTimings: undefined,

    sleepDeadline: null,
    isFullscreen: false,

    attachAudio: (el) => {
      audio = el
      const settings = useSettingsStore.getState()
      el.volume = settings.defaultVolume
      set({ volume: settings.defaultVolume, playbackRate: settings.defaultPlaybackRate })
      setMediaHandlers({
        play: () => get().resume(),
        pause: () => get().pause(),
        next: () => get().next(),
        prev: () => get().prev(),
        seekTo: (t) => get().seek(t),
        seekBy: (d) => get().seek(get().currentTime + d),
      })
    },

    play: (surah, reciter, ctx = {}) => {
      const audioUrl = ctx.audioUrl ?? null
      const moshaf = ctx.moshaf ?? (audioUrl ? null : defaultMoshaf(reciter))
      if (!moshaf && !audioUrl) {
        toast.error(tr('toast.noRecitation'))
        return
      }
      errorSkips = 0
      const folder = audioUrl ? null : everyayahFolderForReciter(reciter.name)
      const queue = ctx.queue && ctx.queue.length ? ctx.queue : [surah]
      const startIndex = Math.max(0, queue.findIndex((s) => s.number === surah.number))
      const order = get().shuffle
        ? buildShuffleOrder(queue.length, startIndex)
        : queue.map((_, i) => i)

      set({
        currentSurah: surah,
        currentReciter: reciter,
        currentMoshaf: moshaf,
        customUrl: audioUrl,
        queue,
        queueIndex: startIndex,
        order,
        everyayahFolder: folder,
        playbackMode: folder ? get().playbackMode : 'surah',
        currentAyah: 1,
        // Plain custom-URL (famous/live) tracks never get an exact-timing
        // lookup, so "no data" is already confirmed. Curated reciters and
        // normal moshaf tracks both have a real lookup pending.
        ayahTimings: audioUrl && !reciter.curatedSlug ? null : undefined,
        currentTime: 0,
        duration: 0,
      })
      recordRecent({
        surahNumber: surah.number,
        reciterId: reciter.id,
        moshafId: moshaf?.id ?? 0,
        position: 0,
        ts: Date.now(),
      })
      loadAndPlay(ctx.startAt ?? 0)
      updateNowPlaying()
      // Curated reciters always pass an audioUrl (see playSurahWithReciter)
      // but still have exact timing to fetch, unlike a plain famous/live track.
      if (!audioUrl || reciter.curatedSlug) loadTimings()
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

    next: async () => {
      const { order, queueIndex, queue, repeatMode, currentReciter } = get()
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
      const nextSurah = queue[nextIndex]
      const curatedSlug = currentReciter?.curatedSlug
      const audioUrl = curatedSlug ? await getCuratedAudioUrl(curatedSlug, nextSurah.number) : null
      // Bail if the user navigated elsewhere while the curated URL was resolving.
      if (curatedSlug && get().queueIndex !== queueIndex) return
      set({
        queueIndex: nextIndex,
        currentSurah: nextSurah,
        customUrl: audioUrl,
        currentAyah: 1,
        currentTime: 0,
        ayahTimings: undefined,
      })
      loadAndPlay(0)
      updateNowPlaying()
      loadTimings()
    },

    prev: async () => {
      const { order, queueIndex, queue, currentTime, currentReciter } = get()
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
      const prevSurah = queue[prevIndex]
      const curatedSlug = currentReciter?.curatedSlug
      const audioUrl = curatedSlug ? await getCuratedAudioUrl(curatedSlug, prevSurah.number) : null
      if (curatedSlug && get().queueIndex !== queueIndex) return
      set({
        queueIndex: prevIndex,
        currentSurah: prevSurah,
        customUrl: audioUrl,
        currentAyah: 1,
        currentTime: 0,
        ayahTimings: undefined,
      })
      loadAndPlay(0)
      updateNowPlaying()
      loadTimings()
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
      const modes: RepeatMode[] = ['none', 'all', 'one']
      const i = modes.indexOf(get().repeatMode)
      set({ repeatMode: modes[(i + 1) % modes.length] })
    },

    toggleShuffle: () => {
      const shuffle = !get().shuffle
      const { queue, queueIndex } = get()
      const order = shuffle ? buildShuffleOrder(queue.length, queueIndex) : queue.map((_, i) => i)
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
      toast.info(tr('toast.addedToQueue', { s: surah.nameTransliteration }))
    },

    setPlaybackMode: (mode) => {
      if (mode === 'ayah' && !get().everyayahFolder) {
        toast.info(tr('toast.verseUnavailable'))
        return
      }
      const wasPlaying = get().isPlaying
      set({ playbackMode: mode })
      if (get().currentSurah) loadAndPlay(mode === 'ayah' ? 0 : get().currentTime)
      if (!wasPlaying) get().pause()
    },

    goToAyah: (ayah) => {
      const { currentSurah, playbackMode, ayahTimings } = get()
      if (!currentSurah) return
      const clamped = Math.max(1, Math.min(ayah, currentSurah.ayahCount))
      set({ currentAyah: clamped })
      if (playbackMode === 'ayah') {
        loadAndPlay(0)
      } else if (ayahTimings) {
        // surah mode with timing: seek the continuous file to the ayah's start
        const hit = ayahTimings.find((tg) => tg.ayah === clamped)
        if (hit) get().seek(hit.time)
      }
    },

    setSleepMinutes: (minutes) => {
      set({ sleepDeadline: Date.now() + minutes * 60_000 })
      toast.success(tr('toast.sleepSet', { n: minutes }))
    },
    setSleepEndOfSurah: () => {
      set({ sleepDeadline: -1 })
      toast.success(tr('toast.sleepEndSurah'))
    },
    clearSleep: () => set({ sleepDeadline: null }),

    openFullscreen: () => set({ isFullscreen: true }),
    closeFullscreen: () => set({ isFullscreen: false }),

    _syncTime: (t, d) => set({ currentTime: t, duration: Number.isFinite(d) ? d : 0 }),
    _syncBuffered: (b) => set({ buffered: b }),

    _syncAyahFromTime: (t) => {
      const { ayahTimings, playbackMode, currentAyah } = get()
      if (!ayahTimings || playbackMode !== 'surah') return
      const a = ayahAtTime(ayahTimings, t)
      if (a !== currentAyah) set({ currentAyah: a })
    },

    // Only fires from the live silence-detector (see useAudio), which only
    // runs when ayahTimings is confirmed null — exact data always wins.
    _advanceApproxAyah: () => {
      const { currentSurah, currentAyah, playbackMode, ayahTimings } = get()
      if (!currentSurah || playbackMode !== 'surah' || ayahTimings !== null) return
      if (currentAyah < currentSurah.ayahCount) set({ currentAyah: currentAyah + 1 })
    },

    _setPlaying: (p) => {
      if (p) errorSkips = 0
      set({ isPlaying: p })
      setPlaybackState(p ? 'playing' : 'paused')
    },

    _onEnded: () => {
      const { playbackMode, currentSurah, currentAyah, repeatMode, sleepDeadline } = get()

      // A surah "completes" when this isn't a mid-surah ayah-to-ayah advance —
      // i.e. the last ayah just ended, or the single continuous file ended.
      const surahFinished = !!currentSurah && !(playbackMode === 'ayah' && currentAyah < currentSurah.ayahCount)
      if (surahFinished && currentSurah) useKhatamStore.getState().markListened(currentSurah.number)

      if (sleepDeadline === -1) {
        set({ sleepDeadline: null })
        get().pause()
        toast.info(tr('toast.sleepStopped'))
        return
      }

      if (playbackMode === 'ayah' && currentSurah && currentAyah < currentSurah.ayahCount) {
        set({ currentAyah: currentAyah + 1 })
        loadAndPlay(0)
        return
      }

      if (repeatMode === 'one') {
        // Exact-timing surah mode self-corrects from time on the next tick anyway,
        // but the approx-sync tracker only ever increments — it needs the reset.
        set({ currentAyah: 1 })
        loadAndPlay(0)
        return
      }

      get().next()
    },

    _onError: () => {
      const { currentSurah, currentReciter, playbackMode, everyayahFolder, customUrl, queue } = get()
      if (!currentSurah) return

      // Full-surah CDN failed but verse-by-verse exists → switch.
      if (!customUrl && playbackMode === 'surah' && everyayahFolder) {
        toast.info(tr('toast.sourceFailedVerse'))
        set({ playbackMode: 'ayah', currentAyah: 1 })
        loadAndPlay(0)
        return
      }

      // Reciter doesn't host this surah → skip to the next available one.
      // Cap consecutive skips so a broadly-failing source can't run away
      // through the whole queue.
      if (!customUrl && queue.length > 1 && errorSkips < 3) {
        errorSkips++
        toast.info(tr('toast.skippedUnavailable'))
        get().next()
        return
      }

      toast.error(
        currentReciter
          ? tr('toast.audioFailed', { r: currentReciter.name })
          : tr('toast.audioFailedGeneric'),
      )
      set({ isPlaying: false })
    },

    _persistProgress: () => {
      const { currentSurah, currentReciter, currentMoshaf, currentTime, duration, playbackRate } = get()
      setPositionState(duration, currentTime, playbackRate)
      if (!currentSurah || !currentReciter) return
      const entry: ContinueListeningEntry = {
        surahNumber: currentSurah.number,
        reciterId: currentReciter.id,
        moshafId: currentMoshaf?.id ?? 0,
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
