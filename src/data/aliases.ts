/** Other ways people write a surah's name, beyond the one we show. */
export const SURAH_ALIASES: Partial<Record<number, string[]>> = {
  1: ['Al Fatiha', 'Fatihah', 'الحمد'],
  2: ['Baqara', 'Bakara', 'Baqarah'],
  3: ['Al Imran', 'Ali Imran', 'Ale Imran'],
  4: ['Nisa', 'An Nisaa'],
  5: ['Maidah', 'Maida'],
  6: ['Anam'],
  7: ['Araf'],
  9: ['Tawba', 'Taubah', 'براءة'],
  10: ['Younus', 'Yunus'],
  12: ['Yousuf', 'Yusuf'],
  13: ['Rad'],
  17: ['Isra', 'Bani Israil', 'بني إسرائيل'],
  18: ['Kahf', 'Kahaf'],
  19: ['Mariam', 'Maryam'],
  20: ['Taha'],
  21: ['Anbiya'],
  23: ['Muminoon', 'Muminun'],
  24: ['Noor', 'Nur'],
  25: ['Furqan'],
  31: ['Luqman', 'Lukman'],
  32: ['Sajda', 'Sajdah', 'الم السجدة'],
  36: ['Yaseen', 'Yasin', 'Yaasin'],
  37: ['Saffat'],
  38: ['Saad'],
  40: ['Al Mumin', 'المؤمن'],
  41: ['Ha Mim Sajdah', 'Hamim', 'حم السجدة'],
  44: ['Dukhan'],
  47: ['القتال'],
  48: ['Fatah', 'Fath'],
  49: ['Hujurat'],
  55: ['Rahman', 'Rehman', 'Ar Rehman'],
  56: ['Waqia', 'Waqiah', 'Waqiyah'],
  62: ['Jumma', 'Jumuah'],
  67: ['Mulk', 'Tabarak', 'تبارك'],
  68: ['Noon', 'Nun'],
  73: ['Muzammil', 'Muzzammil'],
  74: ['Mudassir', 'Muddathir'],
  75: ['Qiyamah', 'Qiyama'],
  76: ['Dahr', 'Insan', 'الدهر'],
  78: ['Naba', 'Amma', 'عم'],
  87: ['Ala'],
  93: ['Duha', 'Dhuha', 'Zuha'],
  94: ['Inshirah', 'Alam Nashrah', 'الانشراح', 'ألم نشرح'],
  95: ['Teen', 'Tin'],
  96: ['Iqra', 'Alaq', 'اقرأ'],
  97: ['Qadr', 'Laylatul Qadr'],
  99: ['Zilzal', 'Zalzalah', 'الزلزال'],
  103: ['Asr'],
  106: ['Quraish', 'Quraysh'],
  107: ['Maun'],
  108: ['Kausar', 'Kawthar', 'Kauthar'],
  109: ['Kafirun', 'Kafiroon'],
  110: ['Nasr'],
  111: ['Lahab', 'Masad', 'اللهب', 'المسد'],
  112: ['Ikhlas', 'Qul Huwallah', 'قل هو الله أحد'],
  113: ['Falaq'],
  114: ['Naas', 'Nas'],
}

export interface Passage {
  /** Its address: /ayat-al-kursi */
  slug: string
  surah: number
  from: number
  to: number
  name: { en: string; ar: string }
  aliases: string[]
}

/** Well-known passages that people look for by name. */
export const PASSAGES: Passage[] = [
  {
    slug: 'ayat-al-kursi',
    surah: 2,
    from: 255,
    to: 255,
    name: { en: 'Ayat al-Kursi', ar: 'آية الكرسي' },
    aliases: ['ayatul kursi', 'ayat ul kursi', 'ayatul kursy', 'throne verse', 'verse of the throne', 'اية الكرسي'],
  },
  {
    slug: 'last-two-verses-of-al-baqarah',
    surah: 2,
    from: 285,
    to: 286,
    name: { en: 'Last two verses of Al-Baqarah', ar: 'خواتيم سورة البقرة' },
    aliases: ['last 2 verses of baqarah', 'last two ayat of surah baqarah', 'amanar rasul', 'آمن الرسول', 'آخر آيتين من سورة البقرة'],
  },
  {
    slug: 'first-ten-verses-of-al-kahf',
    surah: 18,
    from: 1,
    to: 10,
    name: { en: 'First ten verses of Al-Kahf', ar: 'أول عشر آيات من سورة الكهف' },
    aliases: ['first 10 verses of surah kahf', 'first ten ayat of surah kahf', 'العشر الأوائل من سورة الكهف'],
  },
]

/** Juz with a name of their own. */
export const JUZ_ALIASES: Partial<Record<number, string[]>> = {
  28: ['Qad Sami Allah', 'قد سمع'],
  29: ['Tabarak', 'تبارك'],
  30: ['Amma', 'عم'],
}
