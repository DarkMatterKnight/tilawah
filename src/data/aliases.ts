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
  parts: { surah: number; from: number; to: number }[]
  name: { en: string; ar: string }
  aliases: string[]
}

/** Well-known passages that people look for by name. */
export const PASSAGES: Passage[] = [
  {
    slug: 'ayat-al-kursi',
    parts: [{ surah: 2, from: 255, to: 255 }],
    name: { en: 'Ayat al-Kursi', ar: 'آية الكرسي' },
    aliases: ['ayatul kursi', 'ayat ul kursi', 'ayatul kursy', 'throne verse', 'verse of the throne'],
  },
  {
    slug: 'last-two-verses-of-al-baqarah',
    parts: [{ surah: 2, from: 285, to: 286 }],
    name: { en: 'Last two verses of Al-Baqarah', ar: 'آخر آيتين من سورة البقرة' },
    aliases: ['last 2 verses of baqarah', 'last two ayat of surah baqarah', 'amanar rasul', 'آمن الرسول', 'خواتيم سورة البقرة', 'أواخر سورة البقرة'],
  },
  {
    slug: 'al-muawwidhat',
    parts: [
      { surah: 112, from: 1, to: 4 },
      { surah: 113, from: 1, to: 5 },
      { surah: 114, from: 1, to: 6 },
    ],
    name: { en: 'Al-Mu\'awwidhat', ar: 'المعوذات' },
    aliases: ['muawwidhat', 'muawwizat', 'three quls', '3 quls', 'المعوذتين', 'المعوذتان', 'المعوذات الثلاث', 'المعوذتين والإخلاص'],
  },
  {
    slug: 'first-ten-verses-of-al-kahf',
    parts: [{ surah: 18, from: 1, to: 10 }],
    name: { en: 'First ten verses of Al-Kahf', ar: 'أول عشر آيات من سورة الكهف' },
    aliases: ['first 10 verses of surah kahf', 'first ten ayat of surah kahf', 'العشر الأوائل من سورة الكهف', 'عشر آيات من أول سورة الكهف'],
  },
  {
    slug: 'last-verses-of-al-hashr',
    parts: [{ surah: 59, from: 22, to: 24 }],
    name: { en: 'Last three verses of Al-Hashr', ar: 'أواخر سورة الحشر' },
    aliases: ['last 3 verses of surah hashr', 'last ayat of surah hashr', 'خواتيم سورة الحشر', 'آخر ثلاث آيات من سورة الحشر', 'آخر سورة الحشر'],
  },
  {
    slug: 'last-verses-of-aal-imran',
    parts: [{ surah: 3, from: 190, to: 200 }],
    name: { en: 'Last verses of Aal-E-Imran', ar: 'خواتيم سورة آل عمران' },
    aliases: ['last 10 verses of surah al imran', 'last ayat of ali imran', 'أواخر سورة آل عمران', 'آخر سورة آل عمران', 'إن في خلق السماوات والأرض'],
  },
  {
    // The six verses in which the Quran uses the word itself.
    slug: 'ayat-as-sakinah',
    parts: [
      { surah: 2, from: 248, to: 248 },
      { surah: 9, from: 26, to: 26 },
      { surah: 9, from: 40, to: 40 },
      { surah: 48, from: 4, to: 4 },
      { surah: 48, from: 18, to: 18 },
      { surah: 48, from: 26, to: 26 },
    ],
    name: { en: 'Verses of Sakinah', ar: 'آيات السكينة' },
    aliases: ['ayat sakina', 'verses of tranquility', 'ayatus sakinah', 'آيات السكينة والطمأنينة'],
  },
]

/** The reciters and surahs people ask for together: "سورة الكهف بصوت ماهر المعيقلي". */
export const ASKED_RECITERS = [102, 253, 92, 54, 31, 51, 112, 118, 123, 30, 5, 86, 81, 76]
export const ASKED_SURAHS = [2, 18, 36, 67, 12, 19, 55, 56, 3]

/** Narrations other than Hafs with recordings by more than one reciter. */
export const RIWAYAT: { slug: string; en: string; ar: string }[] = [
  { slug: 'warsh', en: "Warsh 'an Nafi'", ar: 'ورش عن نافع' },
  { slug: 'qalun', en: "Qalun 'an Nafi'", ar: 'قالون عن نافع' },
  { slug: 'al-duri-abu-amr', en: "Al-Duri 'an Abu 'Amr", ar: 'الدوري عن أبي عمرو' },
  { slug: 'al-duri-al-kisai', en: "Al-Duri 'an Al-Kisa'i", ar: 'الدوري عن الكسائي' },
  { slug: 'shubah', en: "Shu'bah 'an 'Asim", ar: 'شعبة عن عاصم' },
  { slug: 'al-susi', en: "Al-Susi 'an Abu 'Amr", ar: 'السوسي عن أبي عمرو' },
  { slug: 'khalaf', en: "Khalaf 'an Hamzah", ar: 'خلف عن حمزة' },
  { slug: 'al-bazzi', en: "Al-Bazzi 'an Ibn Kathir", ar: 'البزي عن ابن كثير' },
  { slug: 'ibn-dhakwan', en: "Ibn Dhakwan 'an Ibn 'Amir", ar: 'ابن ذكوان عن ابن عامر' },
]

/** Juz with a name of their own. */
export const JUZ_ALIASES: Partial<Record<number, string[]>> = {
  28: ['Qad Sami Allah', 'قد سمع'],
  29: ['Tabarak', 'تبارك'],
  30: ['Amma', 'عم'],
}

export const findPassage = (slug: string) => PASSAGES.find((p) => p.slug === slug)
export const findRiwayah = (slug: string) => RIWAYAT.find((r) => r.slug === slug)
