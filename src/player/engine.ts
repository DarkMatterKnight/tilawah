import { create } from 'zustand'
import { getSurah } from '@/data/surahs'
import { audioUrl, findNarration, type Lang, type Narration } from '@/lib/reciters'
import { addRecent, markListened, saveContinue } from '@/state/library'
import { setSettings, useSettings } from '@/state/settings'
import { bindControls, describeTrack, reportProgress } from './mediaSession'
import { ayahAt, getTimings, type Timings } from './timings'

/**
 * idle     nothing chosen yet
 * loading  the listener asked to play and sound has not started (or stalled)
 * playing  sound is coming out
 * paused   stopped by the listener, the system or the sleep timer
 * failed   retried once and still no audio; waiting for the listener
 */
export type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'failed'

/** What to learn, and how. `rounds` of 0 keeps going until stopped. */
export interface Plan {
  from: number
  to: number
  /** How many times each verse is recited before moving on. */
  each: number
  /** How many times the whole range is repeated. */
  rounds: number
  /** After each recitation, leave as long as the verse took to say it yourself. */
  turn: boolean
}

export interface Loop extends Plan {
  /** Where we are: verse, times it has been heard, and rounds completed. */
  ayah: number
  heard: number
  round: number
  /** True while the listener recites. The recording plays on without sound, so
      the time is exactly right and it keeps working with the phone locked. */
  yours: boolean
}

export interface PlayerState {
  status: Status
  surah: number
  narrationId: number
  /** Verse being recited; 0 during the opening basmala or when unknown. */
  ayah: number
  /** undefined while loading; null when this recording cannot be followed. */
  timings: Timings | null | undefined
  position: number
  duration: number
  repeat: boolean
  shuffle: boolean
  sleep: { until: number } | 'surah' | null
  /** Set while memorising. */
  loop: Loop | null
  failure: 'offline' | 'source' | null
  /** Set for one render when the listener completes all 114 surahs. */
  khatamFinished: boolean
}

export const usePlayer = create<PlayerState>(() => ({
  status: 'idle',
  surah: 0,
  narrationId: 0,
  ayah: 0,
  timings: undefined,
  position: 0,
  duration: 0,
  repeat: false,
  shuffle: false,
  sleep: null,
  loop: null,
  failure: null,
  khatamFinished: false,
}))

const get = usePlayer.getState
const set = usePlayer.setState

/** Where to begin once the recording can seek. */
type StartAt = { ayah: number; fraction?: number } | { time: number } | null

const STALL_MS = 15_000
const TIMINGS_WAIT_MS = 5_000

let audio: HTMLAudioElement
let lang: Lang = 'en'
/** Increases with every new recording so late replies for old ones are ignored. */
let generation = 0
let startAt: StartAt = null
let timingsLate = false
/** The place we asked the recording to jump to, until it is really there. */
let landing: { time: number; tries: number } | null = null
let retried = false
let wantsPlay = false
let stallTimer = 0
let frameId = 0
let lastSaved = 0

// ── loading ────────────────────────────────────────────────────────────────

function load(narration: Narration, surah: number, from: StartAt): void {
  const mine = ++generation
  const { loop } = get()
  if (loop && surah !== get().surah) set({ loop: null })
  else if (loop) {
    // Another recording of the same surah: carry on with the same verse.
    from = { ayah: loop.ayah }
    set({ loop: { ...loop, yours: false } })
  }
  startAt = from
  timingsLate = false
  retried = false
  set({
    status: 'loading',
    surah,
    narrationId: narration.id,
    ayah: from && 'ayah' in from ? from.ayah : 0,
    timings: undefined,
    position: from && 'time' in from ? from.time : 0,
    duration: 0,
    failure: null,
  })
  setSettings({ narrationId: narration.id })
  describe()
  addRecent(entry())
  attach(audioUrl(narration, surah))

  getTimings(narration, surah).then((timings) => {
    if (mine !== generation) return
    set({ timings })
    // Without times nobody knows which verse this is, so none is marked.
    if (!timings) set({ ayah: 0 })
    if (get().loop) {
      if (!timings) set({ loop: null })
      // The recording began before we knew where the verse was.
      else if (!startAt) goToAyah(get().loop!.ayah)
    }
    begin()
  })
  if (from && 'ayah' in from) {
    window.setTimeout(() => {
      if (mine !== generation || get().timings !== undefined) return
      timingsLate = true
      set({ ayah: 0 })
      begin()
    }, TIMINGS_WAIT_MS)
  }
}

// One recitation at a time: starting here pauses any other open tab.
let tabs: BroadcastChannel | null = null
const claimSound = () => tabs?.postMessage('playing')

/** Must run inside the tap that asked for sound, or iOS refuses to play. */
function attach(src: string): void {
  wantsPlay = true
  claimSound()
  landing = null
  // Stay silent until we have moved to the right place in the recording.
  audio.muted = startAt !== null || !!get().loop?.yours
  audio.src = src
  audio.playbackRate = useSettings.getState().rate
  watchForStall()
  void audio.play().catch((error: DOMException) => {
    // Other failures also raise an 'error' event, which handles them.
    if (error.name === 'NotAllowedError') settle('paused')
  })
}

/** Moves to the requested verse once both the audio and the timings allow it. */
function begin(): void {
  if (!startAt || audio.readyState < HTMLMediaElement.HAVE_METADATA) return
  let time: number
  if ('time' in startAt) {
    time = startAt.time
  } else {
    const { timings } = get()
    if (timings === undefined && !timingsLate) return
    time =
      timings && startAt.ayah > 0
        ? timings[startAt.ayah - 1]
        : (startAt.fraction ?? 0) * (Number.isFinite(audio.duration) ? audio.duration : 0)
  }
  startAt = null
  landing = { time, tries: 0 }
  audio.currentTime = time
  land()
}

/**
 * iPhones can ignore the first jump in a new recording and start from the
 * beginning. Stay silent and ask again until the audio is where it should be.
 */
function land(): void {
  if (!landing || audio.seeking) return
  if (audio.currentTime < landing.time - 1 && landing.tries < 4) {
    landing.tries++
    audio.currentTime = landing.time
    return
  }
  landing = null
  audio.muted = !!get().loop?.yours
  set({ position: audio.currentTime })
  syncAyah()
}

function settle(status: 'paused' | 'failed', failure: PlayerState['failure'] = null): void {
  wantsPlay = false
  window.clearTimeout(stallTimer)
  set({ status, failure })
  report()
}

function watchForStall(): void {
  window.clearTimeout(stallTimer)
  if (wantsPlay) stallTimer = window.setTimeout(onFailure, STALL_MS)
}

function onFailure(): void {
  if (!wantsPlay) return
  window.clearTimeout(stallTimer)
  if (retried) {
    audio.pause()
    return settle('failed', navigator.onLine ? 'source' : 'offline')
  }
  retried = true
  set({ status: 'loading' })
  reload()
}

function reload(): void {
  const { narrationId, surah, position } = get()
  const narration = findNarration(narrationId)?.narration
  if (!narration) return settle('failed', 'source')
  if (!startAt && position > 0) startAt = { time: position }
  audio.removeAttribute('src')
  attach(audioUrl(narration, surah))
}

// ── following along ────────────────────────────────────────────────────────

function syncAyah(): void {
  const { timings, ayah, loop } = get()
  if (!timings || audio.seeking || startAt || landing) return
  if (loop) return followLoop(false)
  const now = ayahAt(timings, audio.currentTime)
  if (now !== ayah) set({ ayah: now })
}

// ── memorising ─────────────────────────────────────────────────────────────

/** At the end of a verse: say it again, leave the listener a turn, or move on. */
function followLoop(ended: boolean): void {
  const { loop, timings } = get()
  if (!loop || !timings) return
  if (!ended && audio.currentTime < (timings[loop.ayah] ?? Infinity)) {
    if (get().ayah !== loop.ayah) set({ ayah: loop.ayah })
    return
  }
  let { ayah, heard, round, yours } = loop
  let again = true
  if (loop.turn && !yours) yours = true
  else {
    yours = false
    heard++
    if (heard >= loop.each) {
      heard = 0
      again = ayah === loop.to
      if (ayah < loop.to) ayah++
      else {
        ayah = loop.from
        round++
      }
    }
  }
  const finished = loop.rounds > 0 && round >= loop.rounds
  const asleep = round > loop.round && get().sleep === 'surah'
  if (finished || asleep) {
    // Ready to begin again from the top when the listener presses play.
    set({ loop: { ...loop, ayah: loop.from, heard: 0, round: 0, yours: false }, sleep: asleep ? null : get().sleep })
    jump(loop.from)
    return pause()
  }
  set({ loop: { ...loop, ayah, heard, round, yours } })
  // Going straight on to the next verse needs no jump, so there is no gap.
  if (again || ended) jump(ayah)
  else {
    audio.muted = yours
    set({ ayah })
  }
  if (ended) void audio.play().catch(() => settle('paused'))
}

/** Silent until it arrives, so nothing of another verse is heard. */
function jump(ayah: number): void {
  const time = get().timings![ayah - 1]
  audio.muted = true
  landing = { time, tries: 0 }
  audio.currentTime = time
  set({ ayah, position: time })
}

/** timeupdate fires only four times a second; this keeps the verse exact. */
function frame(): void {
  if (get().status !== 'playing') return
  syncAyah()
  frameId = requestAnimationFrame(frame)
}

// ── saved state and system controls ────────────────────────────────────────

function entry() {
  const { surah, narrationId, position, ayah } = get()
  const reciterId = findNarration(narrationId)?.reciter.id ?? 0
  return { surahNumber: surah, reciterId, moshafId: narrationId, position, ayah, ts: Date.now() }
}

function save(): void {
  if (!get().surah || startAt || landing) return
  lastSaved = Date.now()
  saveContinue(entry())
}

function describe(): void {
  const { surah, narrationId } = get()
  const s = getSurah(surah)
  const found = findNarration(narrationId)
  if (!s || !found) return
  describeTrack(lang === 'ar' ? `سورة ${s.nameArabic}` : `Surah ${s.nameTransliteration}`, found.reciter.name[lang])
}

function report(): void {
  const { status, position, duration } = get()
  reportProgress(status === 'playing' || status === 'loading', position, duration, audio.playbackRate)
}

function checkSleep(): void {
  const { sleep } = get()
  if (sleep && sleep !== 'surah' && Date.now() >= sleep.until) {
    set({ sleep: null })
    pause()
  }
}

// ── events ─────────────────────────────────────────────────────────────────

function listen(): void {
  const on = <K extends keyof HTMLMediaElementEventMap>(type: K, fn: () => void) => audio.addEventListener(type, fn)

  on('loadedmetadata', () => {
    if (Number.isFinite(audio.duration)) set({ duration: audio.duration })
    begin()
  })
  on('durationchange', () => Number.isFinite(audio.duration) && set({ duration: audio.duration }))
  on('playing', () => {
    if (!wantsPlay) return
    window.clearTimeout(stallTimer)
    set({ status: 'playing', failure: null })
    report()
    cancelAnimationFrame(frameId)
    frame()
  })
  on('waiting', () => {
    if (!wantsPlay) return
    set({ status: 'loading' })
    watchForStall()
  })
  on('progress', () => get().status === 'loading' && watchForStall())
  on('timeupdate', () => {
    land()
    if (startAt || landing || !audio.src) return
    set({ position: audio.currentTime })
    // Sound is moving again, so a later interruption earns its own retry.
    if (audio.currentTime > 0 && !audio.paused) retried = false
    syncAyah()
    checkSleep()
    if (Date.now() - lastSaved > 5_000) save()
  })
  on('canplay', land)
  on('seeked', () => {
    land()
    if (landing) return
    set({ position: audio.currentTime })
    syncAyah()
    report()
  })
  // A pause we didn't ask for: headphones unplugged, a call, another app.
  on('pause', () => {
    if (audio.ended || !audio.src || get().status === 'failed') return
    if (wantsPlay && audio.error) return
    settle('paused')
    save()
  })
  on('play', () => {
    if (wantsPlay || !audio.src) return
    wantsPlay = true
    set({ status: 'loading' })
  })
  on('error', () => audio.getAttribute('src') && onFailure())
  on('ended', onEnded)

  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save()
    else syncAyah()
  })
}

function onEnded(): void {
  if (get().loop && get().timings) return followLoop(true)
  const { surah, repeat, sleep } = get()
  if (markListened(surah)) set({ khatamFinished: true })
  if (sleep === 'surah') {
    set({ sleep: null, position: 0, ayah: 0 })
    audio.currentTime = 0
    settle('paused')
  } else if (repeat) {
    audio.currentTime = 0
    set({ status: 'paused', position: 0 })
    resume()
  } else if (!step(1)) {
    set({ position: 0, ayah: 0 })
    audio.currentTime = 0
    settle('paused')
  }
}

// ── what the interface can ask for ─────────────────────────────────────────

/** Starts a recording, optionally at a verse. Call from a tap or key press. */
export function play(narrationId: number, surah: number, ayah = 0): void {
  const { status, loop } = get()
  if (loop && ayah && (ayah < loop.from || ayah > loop.to)) stopMemorising()
  if (status !== 'idle' && status !== 'failed' && isLoaded(narrationId, surah)) {
    if (ayah) goToAyah(ayah)
    return resume()
  }
  const narration = findNarration(narrationId)?.narration
  if (narration?.surahs.includes(surah)) load(narration, surah, ayah ? { ayah } : null)
}

export function continueFrom(e: { moshafId: number; surahNumber: number; position: number }): void {
  const narration = findNarration(e.moshafId)?.narration
  if (narration?.surahs.includes(e.surahNumber)) {
    load(narration, e.surahNumber, e.position > 3 ? { time: e.position } : null)
  }
}

/** Repeats a range of verses the way the plan says. Call from a tap. */
export function memorise(narrationId: number, surah: number, plan: Plan): void {
  const loop: Loop = { ...plan, ayah: plan.from, heard: 0, round: 0, yours: false }
  const { status, timings } = get()
  set({ loop: null })
  if (timings && status !== 'idle' && status !== 'failed' && isLoaded(narrationId, surah)) {
    set({ loop })
    goToAyah(plan.from)
    return resume()
  }
  const narration = findNarration(narrationId)?.narration
  if (!narration?.surahs.includes(surah)) return
  load(narration, surah, { ayah: plan.from })
  set({ loop })
}

export function stopMemorising(): void {
  if (!get().loop) return
  set({ loop: null })
  if (!startAt && !landing) audio.muted = false
}

/** Swaps reciter or narration and carries on from the same verse. */
export function switchNarration(narrationId: number): boolean {
  const { surah, ayah, position, duration, status } = get()
  const narration = findNarration(narrationId)?.narration
  if (!narration?.surahs.includes(surah)) return false
  if (narrationId === get().narrationId && status !== 'failed') return true
  const fraction = duration > 0 ? position / duration : 0
  const from: StartAt = ayah > 0 ? { ayah, fraction } : fraction > 0.02 ? { ayah: 0, fraction } : null
  load(narration, surah, from)
  return true
}

export const isLoaded = (narrationId: number, surah: number) =>
  get().surah === surah && get().narrationId === narrationId

export function resume(): void {
  const { status } = get()
  if (status === 'idle' || status === 'playing') return
  if (status === 'failed') return retry()
  wantsPlay = true
  claimSound()
  set({ status: 'loading' })
  watchForStall()
  void audio.play().catch((error: DOMException) => error.name === 'NotAllowedError' && settle('paused'))
}

export function pause(): void {
  if (get().status === 'idle') return
  settle('paused')
  audio.pause()
  save()
}

export function toggle(): void {
  const { status } = get()
  if (status === 'playing' || status === 'loading') pause()
  else resume()
}

export function retry(): void {
  retried = false
  set({ status: 'loading', failure: null })
  reload()
  if (get().timings !== null) return
  const { narrationId, surah } = get()
  const narration = findNarration(narrationId)?.narration
  const mine = generation
  if (narration) void getTimings(narration, surah).then((timings) => mine === generation && set({ timings }))
}

export function seek(time: number): void {
  if (get().status === 'idle') return
  let target = Math.max(0, Math.min(time, get().duration || time))
  const { loop, timings } = get()
  if (loop && timings) {
    // Stay inside the verses being learned.
    const ayah = Math.max(loop.from, Math.min(loop.to, ayahAt(timings, target)))
    target = Math.max(timings[ayah - 1], Math.min(target, (timings[ayah] ?? get().duration) - 0.2))
    set({ loop: { ...loop, ayah, heard: 0, yours: false }, ayah })
    audio.muted = startAt !== null || landing !== null
  }
  if (startAt) startAt = { time: target }
  else {
    if (landing) landing = { time: target, tries: 0 }
    audio.currentTime = target
  }
  set({ position: target })
}

export function goToAyah(ayah: number): void {
  const { timings } = get()
  if (!timings) return
  set({ ayah })
  seek(timings[ayah - 1])
}

/** Moves to the next (1) or previous (-1) surah this narration includes. */
export function step(direction: 1 | -1): boolean {
  const { narrationId, surah, shuffle } = get()
  const narration = findNarration(narrationId)?.narration
  if (!narration) return false
  const list = narration.surahs
  let target: number | undefined
  if (shuffle && list.length > 1) {
    do target = list[Math.floor(Math.random() * list.length)]
    while (target === surah)
  } else {
    target = direction === 1 ? list.find((n) => n > surah) : [...list].reverse().find((n) => n < surah)
  }
  if (target === undefined) return false
  load(narration, target, null)
  return true
}

/** Like every music player: back to the start first, then the surah before. */
export function previous(): void {
  if (get().position > 4 || !step(-1)) seek(0)
}

export function setRate(rate: number): void {
  setSettings({ rate })
  audio.playbackRate = rate
  report()
}

export function setVolume(volume: number): void {
  setSettings({ volume })
  audio.volume = volume
}

export function setSleep(sleep: number | 'surah' | null): void {
  set({ sleep: typeof sleep === 'number' ? { until: Date.now() + sleep * 60_000 } : sleep })
}

export const toggleRepeat = () => set((s) => ({ repeat: !s.repeat }))
export const toggleShuffle = () => set((s) => ({ shuffle: !s.shuffle }))
export const dismissKhatam = () => set({ khatamFinished: false })

export function setPlayerLanguage(next: Lang): void {
  lang = next
  if (get().surah) describe()
}

export function setupPlayer(): void {
  audio = document.createElement('audio')
  audio.preload = 'auto'
  audio.volume = useSettings.getState().volume
  document.body.append(audio)
  listen()
  if (typeof BroadcastChannel !== 'undefined') {
    tabs = new BroadcastChannel('tilawah')
    tabs.onmessage = () => ['playing', 'loading'].includes(get().status) && pause()
  }
  bindControls({ play: resume, pause, next: () => step(1), previous, seek })
  window.setInterval(checkSleep, 1_000)
}
