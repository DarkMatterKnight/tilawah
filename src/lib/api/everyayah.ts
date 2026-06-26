import { pad3 } from '../arabic'

/**
 * Curated everyayah.com reciter → folder map for verse-by-verse mode.
 * Folder list sourced from everyayah.com/recitations_ayat.html.
 *
 * Each entry maps a lowercase name token (matched against the active reciter's
 * name) to the everyayah data folder. The verse-mode toggle is only enabled
 * when the active reciter resolves to one of these folders.
 */
export const EVERYAYAH_FOLDERS: { match: string; folder: string; label: string }[] = [
  { match: 'alafasy', folder: 'Alafasy_128kbps', label: 'Mishary Alafasy' },
  { match: 'husary', folder: 'Husary_128kbps', label: 'Mahmoud Al-Husary' },
  { match: 'muallim', folder: 'Husary_Muallim_128kbps', label: 'Al-Husary (Muallim)' },
  { match: 'minshawi', folder: 'Minshawy_Murattal_128kbps', label: 'Al-Minshawi (Murattal)' },
  { match: 'minshawy', folder: 'Minshawy_Murattal_128kbps', label: 'Al-Minshawi (Murattal)' },
  { match: 'mujawwad', folder: 'Minshawy_Mujawwad_192kbps', label: 'Al-Minshawi (Mujawwad)' },
  { match: 'basit', folder: 'Abdul_Basit_Murattal_192kbps', label: 'Abdul Basit (Murattal)' },
  { match: 'sudais', folder: 'Abdurrahmaan_As-Sudais_192kbps', label: 'Abdul Rahman Al-Sudais' },
  { match: 'shuraim', folder: 'Saood_ash-Shuraym_128kbps', label: 'Saud Al-Shuraim' },
  { match: 'shuraym', folder: 'Saood_ash-Shuraym_128kbps', label: 'Saud Al-Shuraim' },
  { match: 'ghamdi', folder: 'Ghamadi_40kbps', label: 'Saad Al-Ghamdi' },
  { match: 'ghamadi', folder: 'Ghamadi_40kbps', label: 'Saad Al-Ghamdi' },
  { match: 'hudhaify', folder: 'Hudhaify_128kbps', label: 'Ali Al-Hudhaify' },
  { match: 'huthaify', folder: 'Hudhaify_128kbps', label: 'Ali Al-Hudhaify' },
  { match: 'shatri', folder: 'Abu_Bakr_Ash-Shaatree_128kbps', label: 'Abu Bakr Al-Shatri' },
  { match: 'shaatree', folder: 'Abu_Bakr_Ash-Shaatree_128kbps', label: 'Abu Bakr Al-Shatri' },
  { match: 'tablaway', folder: 'Mohammad_al_Tablaway_128kbps', label: 'Mohammad Al-Tablaway' },
  { match: 'ayyoub', folder: 'Muhammad_Ayyoub_128kbps', label: 'Muhammad Ayyoub' },
  { match: 'sowaid', folder: 'Ayman_Sowaid_64kbps', label: 'Ayman Sowaid' },
  { match: 'dossari', folder: 'Yasser_Ad-Dussary_128kbps', label: 'Yasser Al-Dosari' },
  { match: 'dosari', folder: 'Yasser_Ad-Dussary_128kbps', label: 'Yasser Al-Dosari' },
  { match: 'dussary', folder: 'Yasser_Ad-Dussary_128kbps', label: 'Yasser Al-Dosari' },
  { match: 'qatami', folder: 'Nasser_Alqatami_128kbps', label: 'Nasser Al-Qatami' },
  { match: 'muaiqly', folder: 'MaherAlMuaiqly128kbps', label: 'Maher Al-Muaiqly' },
  { match: 'maher', folder: 'MaherAlMuaiqly128kbps', label: 'Maher Al-Muaiqly' },
]

/** Find an everyayah folder for a reciter name, or null if unsupported. */
export function everyayahFolderForReciter(reciterName: string): string | null {
  const lower = reciterName.toLowerCase()
  const hit = EVERYAYAH_FOLDERS.find((e) => lower.includes(e.match))
  return hit ? hit.folder : null
}

/** Build an everyayah ayah audio URL. */
export function everyayahUrl(folder: string, surahNumber: number, ayahNumber: number): string {
  return `https://everyayah.com/data/${folder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`
}
