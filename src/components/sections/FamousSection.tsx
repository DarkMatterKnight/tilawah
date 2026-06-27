import { Play } from 'lucide-react'
import { motion } from 'framer-motion'
import { FAMOUS_RECITATIONS, type FamousRecitation } from '@/data/famousRecitations'
import { getSurah } from '@/data/surahs'
import { playFamous } from '@/lib/playback'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { Section, HScroll } from '@/components/ui/Section'
import { useSettingsStore } from '@/store/settingsStore'
import { useT, type TranslationKey } from '@/i18n'
import { cn } from '@/lib/cn'

export function FamousCard({ entry, className }: { entry: FamousRecitation; className?: string }) {
  const t = useT()
  const lang = useSettingsStore((s) => s.language)
  const surah = getSurah(entry.surahNumber)
  if (!surah) return null
  const tagKey = `tag.${entry.tag.toLowerCase()}` as TranslationKey
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      onClick={() => playFamous(entry)}
      className={cn(
        'group flex w-[200px] shrink-0 flex-col rounded-card bg-gradient-card p-3 text-start shadow-card transition-shadow hover:shadow-card-hover',
        className,
      )}
    >
      <div className="relative">
        <SurahArtwork surahNumber={surah.number} size={176} className="w-full" />
        <span className="absolute inset-0 flex items-center justify-center rounded-card bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-accent shadow-glow-green">
            <Play size={20} className="ml-0.5" fill="currentColor" />
          </span>
        </span>
        <span className="absolute end-2 top-2 rounded-pill bg-bg-base/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold-light backdrop-blur">
          {t(tagKey)}
        </span>
      </div>
      <p dir="rtl" className="mt-3 truncate font-naskh text-base text-text-primary">
        {surah.nameArabic}
      </p>
      <p dir="auto" className="truncate text-xs text-text-secondary">
        {lang === 'ar' ? entry.reciterArabic : entry.reciterName}
      </p>
    </motion.button>
  )
}

export function FamousSection() {
  const t = useT()
  return (
    <Section title={t('home.famous')} seeAllTo="/famous">
      <HScroll>
        {FAMOUS_RECITATIONS.map((e) => (
          <FamousCard key={e.id} entry={e} />
        ))}
      </HScroll>
    </Section>
  )
}
