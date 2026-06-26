// Curated famous recitations — the legendary recordings people search for
// (the ones on reels / Spotify). Audio is streamed directly from QuranicAudio
// (download.quranicaudio.com), a stable public archive. These are curated and
// best-effort: verify playback after deploy and swap any dead link's `audioUrl`.

export interface FamousRecitation {
  id: string
  reciterName: string
  reciterArabic: string
  surahNumber: number
  /** short descriptor, e.g. "Mujawwad", "Live" */
  tag: string
  audioUrl: string
  source: string
}

const QA = 'https://download.quranicaudio.com/quran'
const p3 = (n: number) => String(n).padStart(3, '0')

interface Seed {
  id: string
  reciterName: string
  reciterArabic: string
  surahNumber: number
  tag: string
  slug: string
}

const SEEDS: Seed[] = [
  { id: 'minshawi-taha', reciterName: 'Muhammad Siddiq Al-Minshawi', reciterArabic: 'محمد صديق المنشاوي', surahNumber: 20, tag: 'Mujawwad', slug: 'minshawi_mujawwad' },
  { id: 'ayyoub-taha', reciterName: 'Muhammad Ayyoub', reciterArabic: 'محمد أيوب', surahNumber: 20, tag: 'Murattal', slug: 'muhammad_ayyoub' },
  { id: 'dosari-rahman', reciterName: 'Yasser Al-Dosari', reciterArabic: 'ياسر الدوسري', surahNumber: 55, tag: 'Live', slug: 'yasser_ad-dussary' },
  { id: 'dosari-mulk', reciterName: 'Yasser Al-Dosari', reciterArabic: 'ياسر الدوسري', surahNumber: 67, tag: 'Live', slug: 'yasser_ad-dussary' },
  { id: 'husary-fatiha', reciterName: 'Mahmoud Khalil Al-Husary', reciterArabic: 'محمود خليل الحصري', surahNumber: 1, tag: 'Mujawwad', slug: 'husary_mujawwad' },
  { id: 'abdulbasit-takwir', reciterName: 'Abdul Basit Abdus-Samad', reciterArabic: 'عبد الباسط عبد الصمد', surahNumber: 81, tag: 'Mujawwad', slug: 'abdul_basit_mujawwad' },
  { id: 'abdulbasit-buruj', reciterName: 'Abdul Basit Abdus-Samad', reciterArabic: 'عبد الباسط عبد الصمد', surahNumber: 85, tag: 'Mujawwad', slug: 'abdul_basit_mujawwad' },
  { id: 'minshawi-haqqa', reciterName: 'Muhammad Siddiq Al-Minshawi', reciterArabic: 'محمد صديق المنشاوي', surahNumber: 69, tag: 'Mujawwad', slug: 'minshawi_mujawwad' },
  { id: 'sudais-kahf', reciterName: 'Abdul Rahman Al-Sudais', reciterArabic: 'عبد الرحمن السديس', surahNumber: 18, tag: 'Live', slug: 'abdurrahmaan_as-sudais' },
  { id: 'alafasy-mulk', reciterName: 'Mishary Rashid Alafasy', reciterArabic: 'مشاري راشد العفاسي', surahNumber: 67, tag: 'Murattal', slug: 'mishaari_raashid_al_3afaasee' },
  { id: 'maher-rahman', reciterName: 'Maher Al-Muaiqly', reciterArabic: 'ماهر المعيقلي', surahNumber: 55, tag: 'Live', slug: 'maher_al_muaiqly' },
  { id: 'shuraim-yaseen', reciterName: 'Saud Al-Shuraim', reciterArabic: 'سعود الشريم', surahNumber: 36, tag: 'Live', slug: 'saood_ash-shuraym' },
]

export const FAMOUS_RECITATIONS: FamousRecitation[] = SEEDS.map((s) => ({
  id: s.id,
  reciterName: s.reciterName,
  reciterArabic: s.reciterArabic,
  surahNumber: s.surahNumber,
  tag: s.tag,
  audioUrl: `${QA}/${s.slug}/${p3(s.surahNumber)}.mp3`,
  source: 'quranicaudio.com',
}))
