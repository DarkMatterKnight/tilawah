import shared from './portraits.json' with { type: 'json' }

/**
 * Reciters with a photo from the open-source app Bayaan. To take one away,
 * delete it from scripts/portraits.json and run: npm run data:portraits
 */
export const SHARED_PORTRAITS: readonly number[] = shared
export const hasPortrait = (id: number) => id in PORTRAITS || SHARED_PORTRAITS.includes(id)

/** Freely licensed photos from Wikimedia Commons, cropped. */
export const PORTRAITS: Record<number, { file: string; author: string; license: string }> = {
  30: { file: 'Saad al Ghamdi.jpg', author: 'الشيخ هيثم الدخين', license: 'CC BY-SA 4.0' },
  31: { file: 'Saud Shuraim doing the Khutbah.png', author: 'Sobi2203', license: 'CC BY-SA 4.0' },
  43: { file: 'Salah Ibn Mohammed Al Budair.jpg', author: 'Salah Al Budair', license: 'CC BY-SA 4.0' },
  54: { file: 'Abdul-Rahman Al-Sudais (Cropped, 2011).jpg', author: "Prime Minister's Office, India", license: 'GODL-India' },
  62: { file: 'Abdullah Al Juhany (Cropped).png', author: 'الشيخ هيثم الدخين', license: 'CC BY-SA 4.0' },
  92: { file: 'Yasser Al-Dosari (cropped).jpg', author: 'MAL MALDIVE', license: 'CC BY-SA 4.0' },
  102: { file: 'Maher Al Mueaqly.png', author: 'وليد أيوب', license: 'CC BY-SA 3.0' },
  112: { file: 'Elminshwey.jpg', author: 'Unknown', license: 'Public domain' },
  118: { file: 'Hussary.jpg', author: 'Zubairkhan1', license: 'Public domain' },
  125: { file: 'Mostafa Ismaeel.jpg', author: 'Riad Shehata', license: 'Public domain' },
  137: { file: 'أحمد بن طالب.jpg', author: 'SirAbdulbarr', license: 'CC0' },
  217: { file: 'Bandar Baleela.jpg', author: 'محبين يحيى الزعبي', license: 'CC BY-SA 3.0' },
}
