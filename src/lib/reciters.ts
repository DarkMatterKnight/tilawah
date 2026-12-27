import { create } from 'zustand'
import { read, write } from './storage'

export type Lang = 'en' | 'ar'
type Names = Record<Lang, string>

export interface Narration {
  /** mp3quran's id for one recording set; also the id of its verse timings. */
  id: number
  name: Names
  style: Names | null
  server: string
  surahs: number[]
  /** Uses the same verse numbering as the Hafs text shown in the app. */
  hafsNumbering: boolean
}

export interface Reciter {
  id: number
  name: Names
  narrations: Narration[]
}

const API = 'https://www.mp3quran.net/api/v3/reciters'
const DAY = 86_400_000

export const DEFAULT_NARRATION = 123 // Mishary Alafasy, Hafs

/** Reciters most listeners look for first, in display order. */
export const WELL_KNOWN = [123, 54, 51, 118, 112, 102, 92, 31, 30, 5, 125, 86, 4, 109, 217, 221]

/** The source spells some well-known names in unusual ways. */
const NAMES: Record<number, Names> = {
  4: { en: 'Abu Bakr Al-Shatri', ar: 'أبو بكر الشاطري' },
  5: { en: 'Ahmad Al-Ajmi', ar: 'أحمد العجمي' },
  9: { en: 'Ahmad Nuaina', ar: 'أحمد نعينع' },
  12: { en: 'Idris Abkar', ar: 'إدريس أبكر' },
  20: { en: 'Khalid Al-Jalil', ar: 'خالد الجليل' },
  43: { en: 'Salah Al-Budair', ar: 'صلاح البدير' },
  46: { en: 'Salah Bukhatir', ar: 'صلاح بوخاطر' },
  51: { en: 'Abdul Basit Abdul Samad', ar: 'عبد الباسط عبد الصمد' },
  54: { en: 'Abdul Rahman Al-Sudais', ar: 'عبد الرحمن السديس' },
  59: { en: 'Abdullah Al-Matroud', ar: 'عبد الله المطرود' },
  60: { en: 'Abdullah Basfar', ar: 'عبد الله بصفر' },
  62: { en: 'Abdullah Al-Juhany', ar: 'عبد الله الجهني' },
  67: { en: 'Abdul Muhsin Al-Qasim', ar: 'عبد المحسن القاسم' },
  74: { en: 'Ali Al-Hudhaify', ar: 'علي الحذيفي' },
  86: { en: 'Nasser Al-Qatami', ar: 'ناصر القطامي' },
  89: { en: 'Hani Ar-Rifai', ar: 'هاني الرفاعي' },
  102: { en: 'Maher Al-Muaiqly', ar: 'ماهر المعيقلي' },
  106: { en: 'Mohammad Al-Tablawi', ar: 'محمد الطبلاوي' },
  109: { en: 'Muhammad Ayyub', ar: 'محمد أيوب' },
  111: { en: 'Muhammad Jibreel', ar: 'محمد جبريل' },
  112: { en: 'Mohamed Siddiq El-Minshawi', ar: 'محمد صديق المنشاوي' },
  118: { en: 'Mahmoud Khalil Al-Husary', ar: 'محمود خليل الحصري' },
  121: { en: 'Mahmoud Ali Al-Banna', ar: 'محمود علي البنا' },
  123: { en: 'Mishary Alafasy', ar: 'مشاري العفاسي' },
  162: { en: 'Hussain Al Al-Sheikh', ar: 'حسين آل الشيخ' },
  217: { en: 'Bandar Baleela', ar: 'بندر بليلة' },
  221: { en: 'Raad Al-Kurdi', ar: 'رعد الكردي' },
}

/**
 * Narrations, matched on the Arabic label because the English ones vary.
 * `kufan` marks readings that count verses the way the Hafs text does.
 */
const NARRATIONS: { match: RegExp; en: string; ar: string; kufan: boolean }[] = [
  { match: /حفص/, en: "Hafs 'an 'Asim", ar: 'حفص عن عاصم', kufan: true },
  { match: /شعبة/, en: "Shu'bah 'an 'Asim", ar: 'شعبة عن عاصم', kufan: true },
  { match: /خلف عن حمزة/, en: "Khalaf 'an Hamzah", ar: 'خلف عن حمزة', kufan: true },
  { match: /الدوري عن الكسائي/, en: "Al-Duri 'an Al-Kisa'i", ar: 'الدوري عن الكسائي', kufan: true },
  { match: /ورش/, en: "Warsh 'an Nafi'", ar: 'ورش عن نافع', kufan: false },
  { match: /قالون/, en: "Qalun 'an Nafi'", ar: 'قالون عن نافع', kufan: false },
  { match: /الدوري عن أبي عمرو/, en: "Al-Duri 'an Abu 'Amr", ar: 'الدوري عن أبي عمرو', kufan: false },
  { match: /السوسي/, en: "Al-Susi 'an Abu 'Amr", ar: 'السوسي عن أبي عمرو', kufan: false },
  { match: /البزي وقنبل/, en: "Al-Bazzi and Qunbul 'an Ibn Kathir", ar: 'البزي وقنبل عن ابن كثير', kufan: false },
  { match: /البزي/, en: "Al-Bazzi 'an Ibn Kathir", ar: 'البزي عن ابن كثير', kufan: false },
  { match: /قنبل/, en: "Qunbul 'an Ibn Kathir", ar: 'قنبل عن ابن كثير', kufan: false },
  { match: /ابن ذكوان/, en: "Ibn Dhakwan 'an Ibn 'Amir", ar: 'ابن ذكوان عن ابن عامر', kufan: false },
  { match: /هشام/, en: "Hisham 'an Ibn 'Amir", ar: 'هشام عن ابن عامر', kufan: false },
  { match: /يعقوب/, en: "Ruways and Rawh 'an Ya'qub", ar: 'رويس وروح عن يعقوب', kufan: false },
  { match: /ابن جماز/, en: "Ibn Jammaz 'an Abu Ja'far", ar: 'ابن جماز عن أبي جعفر', kufan: false },
]

const STYLES: { match: RegExp; name: Names | null }[] = [
  { match: /المجود/, name: { en: 'Mujawwad', ar: 'مجوّد' } },
  { match: /المعلم/, name: { en: 'Teaching', ar: 'المصحف المعلّم' } },
  { match: /تلاوة مميزة/, name: { en: 'Featured', ar: 'تلاوة مميزة' } },
  { match: /1967/, name: { en: 'Recorded 1967', ar: 'تسجيل ١٩٦٧' } },
  { match: /مرتل/, name: { en: 'Murattal', ar: 'مرتّل' } },
]

/** Details some labels carry between the narration and the style. */
const VARIANTS: { match: RegExp; name: Names }[] = [
  { match: /الأزرق/, name: { en: 'Al-Azraq', ar: 'طريق الأزرق' } },
  { match: /الأصبهاني/, name: { en: 'Al-Asbahani', ar: 'طريق الأصبهاني' } },
  { match: /أبي نشيط/, name: { en: 'Abu Nashit', ar: 'طريق أبي نشيط' } },
  { match: /صلة ميم الجمع/, name: { en: 'with silah', ar: 'مع صلة ميم الجمع' } },
  { match: /بالجمع/, name: { en: "bil-jam'", ar: 'بالجمع' } },
  { match: /بالقصر مع السكون/, name: { en: 'with qasr', ar: 'بالقصر مع السكون' } },
  { match: /القصر/, name: { en: 'with qasr', ar: 'بالقصر' } },
  { match: /التوسط/, name: { en: 'with tawassut', ar: 'بالتوسط' } },
]

interface RawNarration {
  id: number
  name: string
  server: string
  surah_list: string
}
interface RawReciter {
  id: number
  name: string
  moshaf: RawNarration[]
}

function narrationName(label: string, fallback: string): { name: Names; hafsNumbering: boolean } {
  const known = NARRATIONS.find((n) => n.match.test(label))
  if (!known) return { name: { en: fallback, ar: label }, hafsNumbering: false }
  const variant = VARIANTS.find((v) => v.match.test(label))
  return {
    name: {
      en: variant ? `${known.en}, ${variant.name.en}` : known.en,
      ar: variant ? `${known.ar}، ${variant.name.ar}` : known.ar,
    },
    hafsNumbering: known.kufan,
  }
}

/** Combines the English and Arabic API lists into one clean list. */
export function parseReciters(en: RawReciter[], ar: RawReciter[]): Reciter[] {
  const arabic = new Map(ar.map((r) => [r.id, r]))
  const arabicLabels = new Map(ar.flatMap((r) => r.moshaf.map((m) => [m.id, m.name] as const)))
  const tidy = (s: string) => s.replace(/\s+/g, ' ').trim()

  return en.flatMap((r) => {
    const narrations = r.moshaf.flatMap((m): Narration[] => {
      const label = tidy(arabicLabels.get(m.id) ?? m.name)
      const surahs = m.surah_list
        .split(',')
        .map(Number)
        .filter((n) => n >= 1 && n <= 114)
      if (!surahs.length || !m.server) return []
      return [
        {
          id: m.id,
          ...narrationName(label, tidy(m.name)),
          style: STYLES.find((s) => s.match.test(label))?.name ?? null,
          server: m.server.endsWith('/') ? m.server : `${m.server}/`,
          surahs,
        },
      ]
    })
    if (!narrations.length) return []
    // Full Hafs murattal first: it is what most listeners expect by default.
    const rank = (n: Narration) =>
      (n.surahs.length === 114 ? 0 : 4) + (/^Hafs 'an 'Asim$/.test(n.name.en) ? 0 : 2) + (n.style?.en === 'Murattal' ? 0 : 1)
    narrations.sort((a, b) => rank(a) - rank(b) || a.id - b.id)
    const name = NAMES[r.id] ?? { en: tidy(r.name), ar: tidy(arabic.get(r.id)?.name ?? r.name) }
    return [{ id: r.id, name, narrations }]
  })
}

/** Compact form used for the snapshot and the browser cache. */
export type Packed = [number, string, string, [number, string, string, string, string, string, number[] | 0, 0 | 1][]]

export const pack = (list: Reciter[]): Packed[] =>
  list.map((r) => [
    r.id,
    r.name.en,
    r.name.ar,
    r.narrations.map((n) => [
      n.id,
      n.name.en,
      n.name.ar,
      n.style?.en ?? '',
      n.style?.ar ?? '',
      n.server,
      n.surahs.length === 114 ? 0 : n.surahs,
      n.hafsNumbering ? 1 : 0,
    ]),
  ])

const ALL = Array.from({ length: 114 }, (_, i) => i + 1)

export const unpack = (list: Packed[]): Reciter[] =>
  list.map(([id, en, ar, narrations]) => ({
    id,
    name: { en, ar },
    narrations: narrations.map(([nid, nen, nar, sen, sar, server, surahs, h]) => ({
      id: nid,
      name: { en: nen, ar: nar },
      style: sen ? { en: sen, ar: sar } : null,
      server,
      surahs: surahs === 0 ? ALL : surahs,
      hafsNumbering: h === 1,
    })),
  }))

interface ReciterState {
  list: Reciter[]
  byNarration: Map<number, { reciter: Reciter; narration: Narration }>
}

export const useReciters = create<ReciterState>(() => ({ list: [], byNarration: new Map() }))

export function setReciters(list: Reciter[]): void {
  useReciters.setState({
    list,
    byNarration: new Map(list.flatMap((r) => r.narrations.map((n) => [n.id, { reciter: r, narration: n }] as const))),
  })
}

export const findNarration = (id: number) => useReciters.getState().byNarration.get(id)
export const findReciter = (id: number) => useReciters.getState().list.find((r) => r.id === id)

/** "Hafs 'an 'Asim, Mujawwad" in the interface language. */
export const narrationLabel = (n: Narration, lang: Lang) =>
  [n.name[lang], n.style?.[lang]].filter(Boolean).join(lang === 'ar' ? '، ' : ', ')

export const audioUrl = (n: Narration, surah: number) => `${n.server}${String(surah).padStart(3, '0')}.mp3`

export async function loadReciters(): Promise<void> {
  if (useReciters.getState().list.length) return
  const cached = read<Packed[]>('reciter-list', true)
  if (cached?.length) return setReciters(unpack(cached))
  const res = await fetch('/data/reciters.json')
  if (!res.ok) throw new Error(`Reciter list: ${res.status}`)
  setReciters(unpack((await res.json()) as Packed[]))
}

/** Picks up new reciters once a day without holding up the interface. */
export async function refreshReciters(): Promise<void> {
  if (read('reciter-list')) return
  try {
    const [en, ar] = await Promise.all(
      ['eng', 'ar'].map(async (l) => {
        const res = await fetch(`${API}?language=${l}`)
        if (!res.ok) throw new Error(String(res.status))
        return ((await res.json()) as { reciters: RawReciter[] }).reciters
      }),
    )
    const list = parseReciters(en, ar)
    // A truncated reply must never replace a good list.
    if (list.length < useReciters.getState().list.length * 0.8) return
    write('reciter-list', pack(list), DAY)
    setReciters(list)
  } catch {
    // Offline or the source is down: the snapshot keeps working.
  }
}
