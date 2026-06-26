// Deterministic geometry helpers — every avatar and surah artwork is generated
// purely from a seed (name hash / surah number). No images anywhere.

/** Cheap, stable 32-bit string hash. */
export function hashCode(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Mulberry32 seeded PRNG → deterministic sequence in [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface ColorPair {
  from: string
  to: string
}

/**
 * Two low-saturation, dark colors derived from a seed string — used for card
 * gradients and reciter banners so the palette stays cohesive and "Islamic"
 * rather than garish.
 */
export function colorPairFromSeed(seed: string): ColorPair {
  const h = hashCode(seed)
  const hue = h % 360
  const hue2 = (hue + 28) % 360
  return {
    from: `hsl(${hue}, 32%, 18%)`,
    to: `hsl(${hue2}, 38%, 9%)`,
  }
}

/** Single accent hue for a seed (used for subtle highlights). */
export function hueFromSeed(seed: string): number {
  return hashCode(seed) % 360
}

/** Points for an n-pointed star centered at (cx, cy). */
export function starPoints(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points: number,
  rotation = 0,
): string {
  const step = Math.PI / points
  const coords: string[] = []
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = i * step - Math.PI / 2 + rotation
    coords.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`)
  }
  return coords.join(' ')
}

/** Regular polygon points. */
export function polygonPoints(
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotation = 0,
): string {
  const coords: string[] = []
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2 + rotation
    coords.push(`${(cx + radius * Math.cos(a)).toFixed(2)},${(cy + radius * Math.sin(a)).toFixed(2)}`)
  }
  return coords.join(' ')
}

export interface ArtworkConfig {
  from: string
  to: string
  stroke: string
  /** number of concentric rings/polygons */
  rings: number
  sides: number
  rotation: number
  starPoints: number
  hasStar: boolean
}

/**
 * Deterministic geometric artwork config for a surah number (1..114).
 * Produces 114 visually distinct, reproducible thumbnails.
 */
export function surahArtwork(surahNumber: number): ArtworkConfig {
  const rng = seededRandom(surahNumber * 2654435761)
  const hue = Math.floor(rng() * 360)
  const useGold = surahNumber % 3 === 0
  const stroke = useGold ? '#C9A84C' : '#1DB88A'
  return {
    from: `hsl(${hue}, 30%, 16%)`,
    to: `hsl(${(hue + 35) % 360}, 36%, 8%)`,
    stroke,
    rings: 2 + Math.floor(rng() * 3),
    sides: 5 + Math.floor(rng() * 4),
    rotation: rng() * Math.PI,
    starPoints: 6 + Math.floor(rng() * 3),
    hasStar: rng() > 0.4,
  }
}

/** Up to two initials for an avatar (Latin or Arabic). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2)
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
