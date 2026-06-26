import { useEffect, useState } from 'react'
import type { SurahText } from '@/types'
import { getSurahText } from '@/lib/api/alquran'

interface UseQuranDataResult {
  text: SurahText | null
  loading: boolean
  error: boolean
  retry: () => void
}

/** Load Arabic + translation for a surah (cached indefinitely once fetched). */
export function useQuranData(surahNumber: number | null): UseQuranDataResult {
  const [text, setText] = useState<SurahText | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (surahNumber == null) {
      setText(null)
      return
    }
    let active = true
    setLoading(true)
    setError(false)
    setText(null)
    getSurahText(surahNumber)
      .then((t) => {
        if (!active) return
        setText(t)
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
  }, [surahNumber, attempt])

  return { text, loading, error, retry: () => setAttempt((a) => a + 1) }
}
