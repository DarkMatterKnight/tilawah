// Deterministic geometry helpers — every avatar and surah artwork is generated
// purely from a seed (name hash / surah number). No images anywhere.

import { useSettingsStore, type Identity } from '@/store/settingsStore'
import { resolveIdentity } from './theme'

// Artwork motif accent per identity. Manuscript/Muqarnas alternate two hues
// like the original gold/emerald pairing; Night Vigil is deliberately
// single-accent, so both slots resolve to the same moonlight color.
const ARTWORK_ACCENT: Record<Exclude<Identity, 'auto'>, { a: string; aFrame: string; b: string; bFrame: string }> = {
  manuscript: { a: '#C9A24A', aFrame: 'rgba(201,162,74,0.35)', b: '#7C1F17', bFrame: 'rgba(124,31,23,0.32)' },
  muqarnas: { a: '#E8D9B5', aFrame: 'rgba(232,217,181,0.35)', b: '#C4622D', bFrame: 'rgba(196,98,45,0.32)' },
  nightVigil: { a: '#A9C4D9', aFrame: 'rgba(169,196,217,0.35)', b: '#A9C4D9', bFrame: 'rgba(169,196,217,0.35)' },
}

/** The current identity's motif accent — shared by surahArtwork() and GeometricAvatar. */
export function motifAccent(useAlt: boolean): string {
  const accent = ARTWORK_ACCENT[resolveIdentity(useSettingsStore.getState().identity)]
  return useAlt ? accent.b : accent.a
}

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
  /** jewel-tone gradient background */
  from: string
  to: string
  /** primary motif stroke (gold or emerald jewel tone) */
  stroke: string
  /** softer secondary stroke for the outer frame */
  frame: string
  /** small rotation of the star motif, in degrees */
  rotation: number
  gold: boolean
}

/**
 * Deterministic artwork config for a surah (1..114). Every surah shares the
 * same refined Islamic motif (an 8-point khatam star in a framed octagon) so
 * the set reads as a cohesive collection; only the jewel-tone palette and a
 * slight rotation vary. Colors are fixed (album-art style) so they look right
 * on any UI theme.
 */
export function surahArtwork(surahNumber: number): ArtworkConfig {
  const rng = seededRandom(surahNumber * 2654435761)
  const hue = Math.floor(rng() * 360)
  const gold = surahNumber % 4 !== 0 // mostly the "a" accent, every 4th the "b" accent
  // Snapshot read, not reactive — safe because any identity change forces a
  // full page reload (see useAutoIdentityRefresh / Settings), so this is
  // always fresh on the render that matters.
  const accent = ARTWORK_ACCENT[resolveIdentity(useSettingsStore.getState().identity)]
  return {
    from: `hsl(${hue}, 44%, 21%)`,
    to: `hsl(${(hue + 26) % 360}, 58%, 9%)`,
    stroke: gold ? accent.a : accent.b,
    frame: gold ? accent.aFrame : accent.bFrame,
    rotation: rng() * 30 - 15,
    gold,
  }
}

/** Up to two initials for an avatar (Latin or Arabic). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2)
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
