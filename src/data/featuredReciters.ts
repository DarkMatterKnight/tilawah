/**
 * Curated featured reciters for the Home page.
 *
 * Each entry carries its own display metadata so the Home hero renders
 * meaningful content on first paint — before the full mp3quran.net list loads.
 *
 * Resolution against the live API is two-tiered for robustness:
 *   1. by `id` (mp3quran reciter id) when known and present, else
 *   2. by `match` (a lowercase token searched in the API reciter's name).
 * Any entry that resolves to neither is hidden gracefully (no broken card).
 */
export interface FeaturedReciter {
  /** mp3quran.net reciter id when known; 0 means "resolve by name only". */
  id: number
  name: string
  arabicName: string
  country: string
  flag: string
  /** lowercase token matched against the API reciter name as a fallback */
  match: string
}

export const FEATURED_RECITERS: FeaturedReciter[] = [
  { id: 137, name: 'Mishary Rashid Alafasy', arabicName: 'مشاري راشد العفاسي', country: 'Kuwait', flag: '🇰🇼', match: 'alafasy' },
  { id: 6, name: 'Abdul Rahman Al-Sudais', arabicName: 'عبد الرحمن السديس', country: 'Saudi Arabia', flag: '🇸🇦', match: 'sudais' },
  { id: 3, name: 'Mahmoud Khalil Al-Husary', arabicName: 'محمود خليل الحصري', country: 'Egypt', flag: '🇪🇬', match: 'husary' },
  { id: 0, name: 'Abdul Basit Abdus-Samad', arabicName: 'عبد الباسط عبد الصمد', country: 'Egypt', flag: '🇪🇬', match: 'basit' },
  { id: 0, name: 'Maher Al-Muaiqly', arabicName: 'ماهر المعيقلي', country: 'Saudi Arabia', flag: '🇸🇦', match: 'muaiqly' },
  { id: 0, name: 'Saud Al-Shuraim', arabicName: 'سعود الشريم', country: 'Saudi Arabia', flag: '🇸🇦', match: 'shuraim' },
  { id: 0, name: 'Saad Al-Ghamdi', arabicName: 'سعد الغامدي', country: 'Saudi Arabia', flag: '🇸🇦', match: 'ghamdi' },
  { id: 0, name: 'Muhammad Siddiq Al-Minshawi', arabicName: 'محمد صديق المنشاوي', country: 'Egypt', flag: '🇪🇬', match: 'minshawi' },
  { id: 0, name: 'Ali Al-Hudhaify', arabicName: 'علي الحذيفي', country: 'Saudi Arabia', flag: '🇸🇦', match: 'hudhaify' },
  { id: 0, name: 'Yasser Al-Dosari', arabicName: 'ياسر الدوسري', country: 'Saudi Arabia', flag: '🇸🇦', match: 'dosari' },
  { id: 0, name: 'Abu Bakr Al-Shatri', arabicName: 'أبو بكر الشاطري', country: 'Saudi Arabia', flag: '🇸🇦', match: 'shatri' },
  { id: 0, name: 'Nasser Al-Qatami', arabicName: 'ناصر القطامي', country: 'Saudi Arabia', flag: '🇸🇦', match: 'qatami' },
]
