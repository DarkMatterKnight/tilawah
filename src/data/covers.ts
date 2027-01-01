import palettes from './palettes.json' with { type: 'json' }

export type PaletteName = keyof typeof palettes
export const PALETTES = palettes
const NAMES = Object.keys(palettes) as PaletteName[]

/** Surahs whose name or subject suggests a colour. The rest take turns. */
const CHOSEN: Partial<Record<number, PaletteName>> = {
  1: 'dusk', // The Opening
  2: 'ochre', // The Cow
  5: 'clay', // The Table
  6: 'forest', // Cattle
  10: 'lagoon', // Jonah
  12: 'violet', // Joseph
  13: 'slate', // Thunder
  16: 'ochre', // The Bee
  17: 'sky', // The Night Journey
  18: 'forest', // The Cave
  19: 'rose', // Mary
  24: 'ember', // Light
  26: 'dusk', // The Poets
  27: 'olive', // The Ant
  29: 'sand', // The Spider
  36: 'indigo', // Ya-Sin
  46: 'sand', // The Dunes
  52: 'clay', // The Mount
  53: 'violet', // The Star
  54: 'slate', // The Moon
  55: 'mint', // The Merciful
  56: 'plum', // The Event
  57: 'slate', // Iron
  67: 'lagoon', // Sovereignty
  71: 'sky', // Noah
  72: 'violet', // The Jinn
  78: 'clay', // The Tidings
  85: 'indigo', // The Constellations
  89: 'rose', // The Dawn
  91: 'ember', // The Sun
  92: 'dusk', // The Night
  93: 'ochre', // The Morning Light
  95: 'olive', // The Fig
  97: 'violet', // The Night of Power
  108: 'sky', // Abundance
  112: 'dusk', // Sincerity
  113: 'rose', // The Daybreak
  114: 'forest', // Mankind
}

export const paletteOf = (surah: number): PaletteName => CHOSEN[surah] ?? NAMES[(surah * 7) % NAMES.length]

/** The same colours for people, so a reciter without a photo keeps one look. */
export const reciterColours = (id: number) => `pal-${NAMES[(id * 5) % NAMES.length]}`

/** The class that puts a surah's colours on an element and everything in it. */
export const colours = (surah: number) => `pal-${paletteOf(surah)}`

/** Settings that give each cover its own movement, so shared colours still differ. */
export const coverShape = (surah: number) => ({
  angle: (surah * 47) % 360,
  bands: 1 + (surah % 3),
  flow: 0.7 + ((surah * 13) % 7) / 10,
  scale: 0.85 + ((surah * 5) % 6) / 10,
  silk: 0.3 + ((surah * 11) % 5) / 10,
  variation: surah,
})
