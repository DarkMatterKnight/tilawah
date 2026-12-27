export interface SurahText {
  /** Uthmani text, one entry per verse. */
  ar: string[]
  /** Saheeh International translation, one entry per verse. */
  en: string[]
}

export const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'

/** Al-Fatihah counts the basmala as its first verse; At-Tawbah has none. */
export const hasBasmala = (surah: number) => surah !== 1 && surah !== 9

const loaded = new Map<number, SurahText>()
const loading = new Map<number, Promise<SurahText>>()

export const getText = (n: number) => loaded.get(n)
export const setText = (n: number, text: SurahText) => void loaded.set(n, text)

export function loadText(n: number): Promise<SurahText> {
  const ready = loaded.get(n)
  if (ready) return Promise.resolve(ready)
  let pending = loading.get(n)
  if (!pending) {
    pending = fetch(`/data/surah/${n}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Surah ${n}: ${res.status}`)
        return res.json() as Promise<SurahText>
      })
      .then((text) => {
        loaded.set(n, text)
        return text
      })
      .finally(() => loading.delete(n))
    loading.set(n, pending)
  }
  return pending
}
