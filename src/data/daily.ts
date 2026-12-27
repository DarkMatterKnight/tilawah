/** Recordings offered as Recitation of the Day: [surah, narration id]. */
export const DAILY: [number, number][] = [
  [67, 123], // Al-Mulk, Mishary Alafasy
  [55, 92], // Ar-Rahman, Yasser Al-Dosari
  [20, 113], // Ta-Ha, El-Minshawi, Mujawwad
  [12, 118], // Yusuf, Al-Husary
  [36, 31], // Ya-Sin, Saud Al-Shuraim
  [19, 51], // Maryam, Abdul Basit, Mujawwad
  [56, 102], // Al-Waqi'ah, Maher Al-Muaiqly
  [50, 109], // Qaf, Muhammad Ayyub
  [32, 54], // As-Sajdah, Al-Sudais
  [75, 53], // Al-Qiyamah, Abdul Basit
  [25, 86], // Al-Furqan, Nasser Al-Qatami
  [20, 109], // Ta-Ha, Muhammad Ayyub
  [76, 30], // Al-Insan, Saad Al-Ghamdi
  [14, 112], // Ibrahim, El-Minshawi
]

export const FRIDAY = 5
export const AL_KAHF = 18

export const dailyFor = (date: Date): [number, number] => {
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000)
  return DAILY[day % DAILY.length]
}
