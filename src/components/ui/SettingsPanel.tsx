import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '@/store/uiStore'
import { useSettingsStore, type TextView } from '@/store/settingsStore'
import type { PlaybackRate } from '@/types'
import { cn } from '@/lib/cn'

const TEXT_VIEWS: { value: TextView; label: string }[] = [
  { value: 'arabic', label: 'Arabic Only' },
  { value: 'both', label: 'Arabic + Translation' },
  { value: 'translation', label: 'Translation Only' },
]

const RATES: PlaybackRate[] = [0.75, 1, 1.25, 1.5]

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-pill border border-border-subtle bg-bg-base p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 whitespace-nowrap rounded-pill px-3 py-1.5 text-xs font-medium transition-colors',
            value === o.value ? 'bg-primary text-bg-base' : 'text-text-secondary hover:text-text-primary',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-text-primary">{label}</p>
      {children}
    </div>
  )
}

export function SettingsPanel() {
  const open = useUIStore((s) => s.settingsOpen)
  const close = useUIStore((s) => s.closeSettings)
  const s = useSettingsStore()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm"
          onClick={close}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="scrollbar-custom absolute right-0 top-0 h-full w-[min(400px,90vw)] overflow-y-auto border-l border-border-default bg-bg-surface p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-text-primary">Settings</h2>
              <button onClick={close} aria-label="Close settings" className="text-text-muted hover:text-text-primary">
                <X size={20} />
              </button>
            </div>

            <div className="mt-8 space-y-7">
              <Row label="Interface language">
                <Segmented
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'ar', label: 'العربية' },
                  ]}
                  value={s.language}
                  onChange={s.setLanguage}
                />
              </Row>

              <Row label="Text display">
                <Segmented options={TEXT_VIEWS} value={s.textView} onChange={s.setTextView} />
              </Row>

              <Row label={`Arabic text size · ${Math.round(s.arabicFontScale * 100)}%`}>
                <input
                  type="range"
                  min={0.8}
                  max={1.8}
                  step={0.1}
                  value={s.arabicFontScale}
                  onChange={(e) => s.setArabicFontScale(Number(e.target.value))}
                  className="w-full accent-primary"
                  aria-label="Arabic text size"
                />
              </Row>

              <Row label="Tajweed colors (approximate)">
                <button
                  onClick={() => s.setTajweed(!s.tajweed)}
                  className={cn(
                    'relative h-7 w-12 rounded-pill transition-colors',
                    s.tajweed ? 'bg-primary' : 'bg-border-default',
                  )}
                  role="switch"
                  aria-checked={s.tajweed}
                  aria-label="Toggle Tajweed colors"
                >
                  <span
                    className={cn(
                      'absolute top-1 h-5 w-5 rounded-full bg-text-primary transition-transform',
                      s.tajweed ? 'translate-x-6' : 'translate-x-1',
                    )}
                  />
                </button>
              </Row>

              <Row label="Default playback speed">
                <Segmented
                  options={RATES.map((r) => ({ value: r, label: `${r}×` }))}
                  value={s.defaultPlaybackRate}
                  onChange={s.setDefaultPlaybackRate}
                />
              </Row>

              <Row label="Prayer-times location">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={s.prayerCity}
                    onChange={(e) => s.setPrayerLocation(e.target.value, s.prayerCountry)}
                    placeholder="City"
                    className="rounded-lg border border-border-default bg-bg-base px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                    aria-label="Prayer city"
                  />
                  <input
                    value={s.prayerCountry}
                    onChange={(e) => s.setPrayerLocation(s.prayerCity, e.target.value)}
                    placeholder="Country"
                    className="rounded-lg border border-border-default bg-bg-base px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                    aria-label="Prayer country"
                  />
                </div>
              </Row>

              <p className="border-t border-border-subtle pt-5 text-xs leading-relaxed text-text-muted">
                Sama streams audio from mp3quran.net & everyayah.com and text from AlQuran.cloud.
                All free, no account, no tracking. Made for the sake of Allah.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
