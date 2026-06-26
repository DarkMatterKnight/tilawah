import { FAMOUS_RECITATIONS } from '@/data/famousRecitations'
import { FamousCard } from '@/components/sections/FamousSection'
import { useT } from '@/i18n'
import { useSeo } from '@/lib/seo'

export default function Famous() {
  const t = useT()
  useSeo({
    path: '/famous',
    title: 'Famous Recitations',
    description: 'Legendary Quran recitations — Al-Minshawi & Muhammad Ayyoub Surah Ta-Ha, Yasser Al-Dosari, Abdul Basit and more.',
  })
  return (
    <div className="px-4 py-6 sm:px-8">
      <h1 className="text-2xl font-bold text-text-primary">{t('famous.title')}</h1>
      <p className="mt-1 text-sm text-text-secondary">{t('famous.subtitle')}</p>

      <div className="mt-6 flex flex-wrap justify-center gap-4 sm:justify-start">
        {FAMOUS_RECITATIONS.map((e) => (
          <FamousCard key={e.id} entry={e} />
        ))}
      </div>
    </div>
  )
}
