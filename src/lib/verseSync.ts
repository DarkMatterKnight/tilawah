// Approximate, real-time ayah-boundary detection from the actual audio
// signal, for the ~54% of recitations with no exact timing data anywhere
// (neither mp3quran's ayat_timing API nor a per-ayah everyayah.com folder).
// Quran recitation always pauses at ayah ends (waqf) regardless of reciter
// or style, so a silence gate on the live signal is the one approach that
// can reach every recitation without a backend.
//
// ponytail: heuristic, not real alignment. A long melismatic mujawwad hold
// can misfire as a pause; a fast murattal reciter barely pausing can under-
// fire. Upgrade path: swap in real per-ayah timing the day a source covers
// these reciters — this is a fallback for when none exists, not a
// replacement for exact data (see playerStore: only runs when
// ayahTimings === null).

let audioCtx: AudioContext | null = null
let analyser: AnalyserNode | null = null
let wiredEl: HTMLAudioElement | null = null

/** Wires the shared <audio> element into a Web Audio analyser exactly once. */
function ensureAnalyser(el: HTMLAudioElement): AnalyserNode | null {
  if (analyser && wiredEl === el) return analyser
  try {
    const AudioCtxCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audioCtx = audioCtx ?? new AudioCtxCtor()
    const source = audioCtx.createMediaElementSource(el)
    const node = audioCtx.createAnalyser()
    node.fftSize = 2048
    // Route through the analyser to destination — required or the element
    // goes silent once tapped by Web Audio.
    source.connect(node)
    node.connect(audioCtx.destination)
    analyser = node
    wiredEl = el
    return node
  } catch {
    return null // unsupported browser, or already wired elsewhere — approx sync just won't run
  }
}

const MIN_SILENCE_MS = 350
const COOLDOWN_MS = 1200
const THRESHOLD_RATIO = 0.15

export class ApproxAyahTracker {
  private data: Float32Array<ArrayBuffer>
  private state: 'speech' | 'silence' = 'speech'
  private silenceStartedAt = 0
  private lastAdvanceAt = 0
  private peakRms = 0.01

  constructor(private node: AnalyserNode) {
    this.data = new Float32Array(new ArrayBuffer(node.fftSize * Float32Array.BYTES_PER_ELEMENT))
  }

  /** Call once per animation frame while playing. Returns true right as a new ayah begins. */
  tick(): boolean {
    this.node.getFloatTimeDomainData(this.data)
    let sumSquares = 0
    for (let i = 0; i < this.data.length; i++) sumSquares += this.data[i] * this.data[i]
    const rms = Math.sqrt(sumSquares / this.data.length)
    // Slow decay so the noise floor adapts if the recording's loudness drifts.
    this.peakRms = Math.max(rms, this.peakRms * 0.999)

    const now = performance.now()
    const isSilent = rms < this.peakRms * THRESHOLD_RATIO

    if (isSilent) {
      if (this.state === 'speech') {
        this.state = 'silence'
        this.silenceStartedAt = now
      }
      return false
    }

    if (this.state === 'silence') {
      const pauseLength = now - this.silenceStartedAt
      this.state = 'speech'
      if (pauseLength >= MIN_SILENCE_MS && now - this.lastAdvanceAt >= COOLDOWN_MS) {
        this.lastAdvanceAt = now
        return true
      }
    }
    return false
  }
}

/** Null when Web Audio / cross-origin tapping isn't available — caller just skips approx sync. */
export function createApproxTracker(el: HTMLAudioElement): ApproxAyahTracker | null {
  audioCtx?.resume()
  const node = ensureAnalyser(el)
  return node ? new ApproxAyahTracker(node) : null
}
