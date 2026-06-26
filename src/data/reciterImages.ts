// Maps well-known reciters to a committed photo in /public/reciters/{slug}.jpg.
// Matching is by lowercase name token so it works across the mp3quran naming.
// Reciters with no entry (or a missing file) fall back to the geometric avatar.

export interface ReciterImage {
  slug: string
  /** lowercase tokens matched against the reciter's name */
  match: string[]
}

export const RECITER_IMAGES: ReciterImage[] = [
  { slug: 'alafasy', match: ['alafasy', 'afasy'] },
  { slug: 'sudais', match: ['sudais', 'sudays'] },
  { slug: 'shuraim', match: ['shuraim', 'shuraym'] },
  { slug: 'husary', match: ['husary', 'hosary', 'huzaifi'] },
  { slug: 'minshawi', match: ['minshawi', 'minshawy'] },
  { slug: 'abdulbasit', match: ['abdul basit', 'abdulbasit', 'abdul-basit', 'basit'] },
  { slug: 'maher', match: ['maher', 'muaiqly', 'muaikly'] },
  { slug: 'ghamdi', match: ['ghamdi', 'ghamadi'] },
  { slug: 'ajmi', match: ['ajmi', 'ajamy'] },
  { slug: 'shatri', match: ['shatri', 'shaatri', 'shaatree'] },
  { slug: 'dosari', match: ['dosari', 'dossari', 'dussary', 'dussari'] },
  { slug: 'hudhaify', match: ['hudhaify', 'huthaify', 'huzaifi'] },
  { slug: 'ayyoub', match: ['ayyoub', 'ayyub', 'ayoub'] },
  { slug: 'rifai', match: ['rifai', 'rifa'] },
  { slug: 'qatami', match: ['qatami'] },
  { slug: 'juhany', match: ['juhany', 'jahani', 'johany'] },
  { slug: 'bukhatir', match: ['bukhatir'] },
  { slug: 'tablawi', match: ['tablawi', 'tablaway'] },
  { slug: 'banna', match: ['banna', 'bana'] },
  { slug: 'abdulsamad', match: ['abdul samad', 'abdus-samad', 'abd al-samad'] },
  { slug: 'sded', match: ['saad al-ghamdi'] },
  { slug: 'yasser', match: ['yasser'] },
  { slug: 'akhdar', match: ['akhdar'] },
  { slug: 'jibreel', match: ['jibreel', 'jibril'] },
  { slug: 'tunaiji', match: ['tunaiji'] },
  { slug: 'kurdi', match: ['kurdi'] },
  { slug: 'matrood', match: ['matrood', 'matroud'] },
  { slug: 'qahtani', match: ['qahtani'] },
  { slug: 'abdullah-matrood', match: ['abdullah matrood'] },
  { slug: 'thubaity', match: ['thubaity', 'thubaiti'] },
  { slug: 'baleela', match: ['baleela', 'bleela'] },
  { slug: 'dukhain', match: ['dukhain'] },
  { slug: 'budair', match: ['budair', 'bdair'] },
  { slug: 'humaid', match: ['humaid'] },
  { slug: 'taleb', match: ['talib', 'taleb'] },
  { slug: 'muaiqly', match: ['muaiqly'] },
  { slug: 'kasogi', match: ['kasogi'] },
  { slug: 'qazabri', match: ['qazabri'] },
  { slug: 'aiyub', match: ['aiyub'] },
  { slug: 'fares', match: ['fares', 'abbad'] },
]

/** Resolve a committed photo path for a reciter name, or null. */
export function reciterImageUrl(name: string | undefined | null): string | null {
  if (!name) return null
  const lower = name.toLowerCase()
  const hit = RECITER_IMAGES.find((r) => r.match.some((m) => lower.includes(m)))
  return hit ? `/reciters/${hit.slug}.jpg` : null
}
