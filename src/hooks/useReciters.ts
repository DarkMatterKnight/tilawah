import { useEffect, useState } from 'react'
import type { Reciter, Moshaf } from '@/types'
import { getReciters } from '@/lib/api/mp3quran'
import { CURATED_RECITERS, CURATED_SYNTHETIC_IDS } from '@/lib/api/curatedRecitations'
import { SURAHS } from '@/data/surahs'

const ALL_SURAH_NUMBERS = SURAHS.map((s) => s.number)

function curatedMoshaf(id: number): Moshaf {
  return { id, name: 'Murattal', server: '', surahTotal: 114, moshafType: 0, surahList: ALL_SURAH_NUMBERS }
}

/** Enriches existing reciters with curated exact timing, or appends new synthetic reciters not on mp3quran at all. */
function mergeCuratedReciters(reciters: Reciter[]): Reciter[] {
  const result = [...reciters]
  for (const cr of CURATED_RECITERS) {
    if (cr.enrichesReciterId != null) {
      const existing = result.find((r) => r.id === cr.enrichesReciterId)
      if (existing) existing.curatedSlug = cr.slug
      continue
    }
    const id = CURATED_SYNTHETIC_IDS[cr.slug]
    result.push({
      id,
      name: cr.name,
      arabicName: cr.arabicName,
      curatedSlug: cr.slug,
      moshaf: [curatedMoshaf(id)],
    })
  }
  return result
}

// Shared in-flight promise so multiple components trigger only one fetch.
let sharedPromise: Promise<Reciter[]> | null = null
let sharedData: Reciter[] | null = null

function load(): Promise<Reciter[]> {
  if (sharedData) return Promise.resolve(sharedData)
  if (!sharedPromise) {
    sharedPromise = getReciters()
      .then((r) => {
        sharedData = mergeCuratedReciters(r)
        return sharedData
      })
      .catch((e) => {
        sharedPromise = null // allow retry
        throw e
      })
  }
  return sharedPromise
}

interface UseRecitersResult {
  reciters: Reciter[]
  loading: boolean
  error: boolean
  retry: () => void
}

export function useReciters(): UseRecitersResult {
  const [reciters, setReciters] = useState<Reciter[]>(sharedData ?? [])
  const [loading, setLoading] = useState(!sharedData)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    if (sharedData) {
      setReciters(sharedData)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(false)
    load()
      .then((r) => {
        if (!active) return
        setReciters(r)
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setError(true)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [attempt])

  return { reciters, loading, error, retry: () => setAttempt((a) => a + 1) }
}

/** Look up a reciter by id from already-loaded data (or null). */
export function findReciterById(reciters: Reciter[], id: number): Reciter | null {
  return reciters.find((r) => r.id === id) ?? null
}
