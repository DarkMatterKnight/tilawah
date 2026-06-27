import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, Mic2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '@/store/uiStore'
import { useReciters } from '@/hooks/useReciters'
import { SURAHS } from '@/data/surahs'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { ReciterAvatar } from '@/components/quran/ReciterAvatar'
import { useSettingsStore } from '@/store/settingsStore'
import { reciterDisplayName } from '@/lib/displayName'
import { useT } from '@/i18n'

function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return v
}

export function SearchOverlay() {
  const open = useUIStore((s) => s.searchOpen)
  const close = useUIStore((s) => s.closeSearch)
  const { reciters } = useReciters()
  const navigate = useNavigate()
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  const [query, setQuery] = useState('')
  const debounced = useDebounced(query, 300)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  const q = debounced.trim().toLowerCase()
  const surahResults = useMemo(() => {
    if (!q) return []
    return SURAHS.filter(
      (s) =>
        s.nameTransliteration.toLowerCase().includes(q) ||
        s.nameEnglish.toLowerCase().includes(q) ||
        s.nameArabic.includes(debounced.trim()) ||
        String(s.number) === q,
    ).slice(0, 8)
  }, [q, debounced])

  const reciterResults = useMemo(() => {
    if (!q) return []
    return reciters
      .filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          (r.arabicName ? r.arabicName.includes(debounced.trim()) : false),
      )
      .slice(0, 8)
  }, [q, debounced, reciters])

  const goSurah = (n: number) => {
    close()
    navigate(`/surah/${n}`)
  }
  const goReciter = (id: number) => {
    close()
    navigate(`/reciter/${id}`)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[90] bg-bg-base/80 backdrop-blur-xl"
          onClick={close}
        >
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-[8vh] w-[min(640px,92vw)] overflow-hidden rounded-modal border border-border-default bg-bg-surface shadow-card"
          >
            <div className="flex items-center gap-3 border-b border-border-subtle px-4">
              <Search size={20} className="text-text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search surahs and reciters…"
                className="h-14 flex-1 bg-transparent text-base text-text-primary placeholder:text-text-muted focus:outline-none"
              />
              <button onClick={close} aria-label="Close search" className="text-text-muted hover:text-text-primary">
                <X size={20} />
              </button>
            </div>

            <div className="scrollbar-custom max-h-[60vh] overflow-y-auto p-2">
              {!q && (
                <p className="px-3 py-8 text-center text-sm text-text-muted">
                  {t('search.hint', { n: reciters.length || '150+' })}
                </p>
              )}

              {q && surahResults.length === 0 && reciterResults.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-text-muted">
                  {t('search.noResults', { q: debounced.trim() })}
                </p>
              )}

              {surahResults.length > 0 && (
                <div className="mb-2">
                  <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">{t('search.surahs')}</p>
                  {surahResults.map((s) => (
                    <button
                      key={s.number}
                      onClick={() => goSurah(s.number)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-bg-elevated"
                    >
                      <SurahArtwork surahNumber={s.number} size={36} />
                      <div className="min-w-0">
                        <p className="truncate text-sm text-text-primary">
                          <span className="font-naskh">{s.nameArabic}</span> · {s.nameTransliteration}
                        </p>
                        <p className="truncate text-xs text-text-secondary">{s.nameEnglish}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {reciterResults.length > 0 && (
                <div>
                  <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">{t('nav.reciters')}</p>
                  {reciterResults.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => goReciter(r.id)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start transition-colors hover:bg-bg-elevated"
                    >
                      <ReciterAvatar name={r.name} size={36} />
                      <div className="min-w-0 flex-1">
                        <p dir="auto" className="truncate text-sm text-text-primary">{reciterDisplayName(r, lang)}</p>
                      </div>
                      <Mic2 size={14} className="text-text-muted" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
