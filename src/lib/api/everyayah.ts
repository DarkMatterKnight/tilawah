import { pad3 } from '../arabic'

/**
 * Curated everyayah.com reciter → folder map for verse-by-verse mode.
 * Sourced from everyayah.com/recitations_ayat.html (44 Quran-recitation
 * folders as of writing — translation/tafsir audio folders excluded).
 *
 * Each entry maps a lowercase name token (matched against the active reciter's
 * name) to the everyayah data folder. The verse-mode toggle is only enabled
 * when the active reciter resolves to one of these folders. Where a reciter
 * has multiple bitrate variants, the highest-bitrate main (murattal) one wins.
 */
export const EVERYAYAH_FOLDERS: { match: string; folder: string; label: string }[] = [
  { match: 'abdulsamad', folder: 'AbdulSamad_64kbps_QuranExplorer.Com', label: 'Abdul Samad' },
  { match: 'juhaynee', folder: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', label: "Abdullaah 3awwaad Al-Juhaynee" },
  { match: 'basfar', folder: 'Abdullah_Basfar_192kbps', label: 'Abdullah Basfar' },
  { match: 'matroud', folder: 'Abdullah_Matroud_128kbps', label: 'Abdullah Matroud' },
  { match: 'sudais', folder: 'Abdurrahmaan_As-Sudais_192kbps', label: 'Abdul Rahman Al-Sudais' },
  { match: 'shatri', folder: 'Abu_Bakr_Ash-Shaatree_128kbps', label: 'Abu Bakr Al-Shatri' },
  { match: 'shaatree', folder: 'Abu_Bakr_Ash-Shaatree_128kbps', label: 'Abu Bakr Al-Shatri' },
  { match: 'al ajamy', folder: 'ahmed_ibn_ali_al_ajamy_128kbps', label: 'Ahmed ibn Ali Al-Ajamy' },
  { match: 'al-ajamy', folder: 'ahmed_ibn_ali_al_ajamy_128kbps', label: 'Ahmed ibn Ali Al-Ajamy' },
  { match: 'neana', folder: 'Ahmed_Neana_128kbps', label: 'Ahmed Neana' },
  { match: 'alaqimy', folder: 'Akram_AlAlaqimy_128kbps', label: 'Akram Al-Alaqimy' },
  { match: 'alafasy', folder: 'Alafasy_128kbps', label: 'Mishary Alafasy' },
  { match: 'ali jaber', folder: 'Ali_Jaber_64kbps', label: 'Ali Jaber' },
  { match: 'alsuesy', folder: 'Ali_Hajjaj_AlSuesy_128kbps', label: 'Ali Hajjaj Al-Suesy' },
  { match: 'sowaid', folder: 'Ayman_Sowaid_64kbps', label: 'Ayman Sowaid' },
  { match: 'alili', folder: 'aziz_alili_128kbps', label: 'Aziz Alili' },
  { match: 'fares abbad', folder: 'Fares_Abbad_64kbps', label: 'Fares Abbad' },
  { match: 'ghamdi', folder: 'Ghamadi_40kbps', label: 'Saad Al-Ghamdi' },
  { match: 'ghamadi', folder: 'Ghamadi_40kbps', label: 'Saad Al-Ghamdi' },
  { match: 'hani rifai', folder: 'Hani_Rifai_192kbps', label: 'Hani Rifai' },
  { match: 'hudhaify', folder: 'Hudhaify_128kbps', label: 'Ali Al-Hudhaify' },
  { match: 'huthaify', folder: 'Hudhaify_128kbps', label: 'Ali Al-Hudhaify' },
  { match: 'husary', folder: 'Husary_128kbps', label: 'Mahmoud Al-Husary' },
  { match: 'muallim', folder: 'Husary_Muallim_128kbps', label: 'Al-Husary (Muallim)' },
  { match: 'akhdar', folder: 'Ibrahim_Akhdar_64kbps', label: 'Ibrahim Akhdar' },
  { match: 'mansoori', folder: 'Karim_Mansoori_40kbps', label: 'Karim Mansoori' },
  { match: 'tunaiji', folder: 'khalefa_al_tunaiji_64kbps', label: 'Khalefa Al-Tunaiji' },
  { match: 'qahtaanee', folder: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', label: 'Khalid Al-Qahtanee' },
  { match: 'qahtanee', folder: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', label: 'Khalid Al-Qahtanee' },
  { match: 'muaiqly', folder: 'MaherAlMuaiqly128kbps', label: 'Maher Al-Muaiqly' },
  { match: 'maher', folder: 'MaherAlMuaiqly128kbps', label: 'Maher Al-Muaiqly' },
  { match: 'al-banna', folder: 'mahmoud_ali_al_banna_32kbps', label: 'Mahmoud Ali Al-Banna' },
  { match: 'minshawi', folder: 'Minshawy_Murattal_128kbps', label: 'Al-Minshawi (Murattal)' },
  { match: 'minshawy', folder: 'Minshawy_Murattal_128kbps', label: 'Al-Minshawi (Murattal)' },
  { match: 'menshawi', folder: 'Minshawy_Murattal_128kbps', label: 'Al-Minshawi (Murattal)' },
  { match: 'mujawwad', folder: 'Minshawy_Mujawwad_192kbps', label: 'Al-Minshawi (Mujawwad)' },
  { match: 'tablaway', folder: 'Mohammad_al_Tablaway_128kbps', label: 'Mohammad Al-Tablaway' },
  { match: 'abdulkareem', folder: 'Muhammad_AbdulKareem_128kbps', label: 'Muhammad AbdulKareem' },
  { match: 'ayyoub', folder: 'Muhammad_Ayyoub_128kbps', label: 'Muhammad Ayyoub' },
  { match: 'jibreel', folder: 'Muhammad_Jibreel_128kbps', label: 'Muhammad Jibreel' },
  { match: 'al qasim', folder: 'Muhsin_Al_Qasim_192kbps', label: 'Muhsin Al-Qasim' },
  { match: 'mustafa ismail', folder: 'Mustafa_Ismail_48kbps', label: 'Mustafa Ismail' },
  { match: 'rifa3i', folder: 'Nabil_Rifa3i_48kbps', label: 'Nabil Rifa3i' },
  { match: 'qatami', folder: 'Nasser_Alqatami_128kbps', label: 'Nasser Al-Qatami' },
  { match: 'sahl yassin', folder: 'Sahl_Yassin_128kbps', label: 'Sahl Yassin' },
  { match: 'bukhatir', folder: 'Salaah_AbdulRahman_Bukhatir_128kbps', label: 'Salaah AbdulRahman Bukhatir' },
  { match: 'budair', folder: 'Salah_Al_Budair_128kbps', label: 'Salah Al-Budair' },
  { match: 'shuraim', folder: 'Saood_ash-Shuraym_128kbps', label: 'Saud Al-Shuraim' },
  { match: 'shuraym', folder: 'Saood_ash-Shuraym_128kbps', label: 'Saud Al-Shuraim' },
  { match: 'yaser salamah', folder: 'Yaser_Salamah_128kbps', label: 'Yaser Salamah' },
  { match: 'dossari', folder: 'Yasser_Ad-Dussary_128kbps', label: 'Yasser Al-Dosari' },
  { match: 'dosari', folder: 'Yasser_Ad-Dussary_128kbps', label: 'Yasser Al-Dosari' },
  { match: 'dussary', folder: 'Yasser_Ad-Dussary_128kbps', label: 'Yasser Al-Dosari' },
  { match: 'abdul basit', folder: 'Abdul_Basit_Murattal_192kbps', label: 'Abdul Basit (Murattal)' },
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
