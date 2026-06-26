// Lightweight, approximate Tajweed coloring over Uthmani text.
//
// This is a *visual aid*, not a scholarly tajweed renderer (true tajweed needs a
// dedicated tagged edition). It groups each base letter with its combining marks
// and colors a few easily-detectable rules:
//   - ghunnah   : ن/م carrying a shadda
//   - madd      : a cluster carrying the maddah sign
//   - qalqalah  : ق ط ب ج د carrying a sukun
//
// Everything else renders in the normal Arabic color.

export type TajweedClass = 'normal' | 'ghunnah' | 'madd' | 'qalqalah'

export interface TajweedSegment {
  text: string
  cls: TajweedClass
}

const COMBINING = /[ً-ٰٟۖ-ۭ]/
const SHADDA = 'ّ'
const SUKUN = 'ْ'
const MADDAH = 'ٓ'
const QALQALAH = new Set(['ق', 'ط', 'ب', 'ج', 'د'])

export function tajweedSegments(input: string): TajweedSegment[] {
  const clusters: { text: string; base: string }[] = []
  let i = 0
  while (i < input.length) {
    const base = input[i]
    let cluster = base
    let j = i + 1
    while (j < input.length && COMBINING.test(input[j])) {
      cluster += input[j]
      j++
    }
    clusters.push({ text: cluster, base })
    i = j
  }

  const segments: TajweedSegment[] = []
  for (const { text, base } of clusters) {
    let cls: TajweedClass = 'normal'
    if ((base === 'ن' || base === 'م') && text.includes(SHADDA)) cls = 'ghunnah'
    else if (text.includes(MADDAH)) cls = 'madd'
    else if (QALQALAH.has(base) && text.includes(SUKUN)) cls = 'qalqalah'

    const last = segments[segments.length - 1]
    if (last && last.cls === cls) last.text += text
    else segments.push({ text, cls })
  }
  return segments
}

export const TAJWEED_COLOR: Record<TajweedClass, string> = {
  normal: 'inherit',
  ghunnah: '#E07A5F',
  madd: '#1DB88A',
  qalqalah: '#C9A84C',
}
