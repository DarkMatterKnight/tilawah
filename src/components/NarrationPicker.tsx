import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { narrationLabel, useReciters, type Reciter } from '@/lib/reciters'
import { useLang } from '@/lib/router'
import { findReciters, orderReciters } from '@/lib/search'
import { Dialog, Portrait } from './ui'

interface Props {
  surah: number
  selected: number
  onChoose: (narrationId: number) => void
  onClose: () => void
}

export function NarrationPicker({ surah, selected, onChoose, onClose }: Props) {
  const { lang, t } = useLang()
  const { list, byNarration } = useReciters()
  const [query, setQuery] = useState('')
  const current = byNarration.get(selected)?.reciter

  const groups = useMemo(() => {
    // Only recordings that include this surah can be chosen here.
    const able = list.flatMap((r) => {
      const narrations = r.narrations.filter((n) => n.surahs.includes(surah))
      return narrations.length ? [{ ...r, narrations }] : []
    })
    if (query.trim()) return [{ title: '', reciters: findReciters(able, query) }]
    const { wellKnown, others } = orderReciters(able, lang)
    const chosen = able.find((r) => r.id === current?.id)
    return [
      ...(chosen ? [{ title: t('currentReciter'), reciters: [chosen] }] : []),
      { title: t('wellKnown'), reciters: wellKnown.filter((r) => r !== chosen) },
      { title: t('allReciters'), reciters: others.filter((r) => r !== chosen) },
    ]
  }, [list, query, surah, lang, current?.id, t])

  const choose = (id: number) => {
    onChoose(id)
    onClose()
  }

  return (
    <Dialog title={t('chooseReciter')} onClose={onClose}>
      <input
        className="field mb-5"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('filterReciters')}
        aria-label={t('filterReciters')}
      />
      {groups.map(
        (g) =>
          g.reciters.length > 0 && (
            <section key={g.title} className="mb-6">
              {g.title && <h3 className="mb-1 text-sm font-medium text-soft">{g.title}</h3>}
              <ul>
                {g.reciters.map((r) => (
                  <ReciterChoice key={r.id} reciter={r} selected={selected} onChoose={choose} />
                ))}
              </ul>
            </section>
          ),
      )}
      {groups.every((g) => !g.reciters.length) && <p className="py-6 text-center text-soft">{t('noReciters', { q: query })}</p>}
    </Dialog>
  )
}

function ReciterChoice({ reciter, selected, onChoose }: { reciter: Reciter; selected: number; onChoose: (id: number) => void }) {
  const { lang } = useLang()
  const only = reciter.narrations.length === 1 ? reciter.narrations[0] : null
  const heading = (
    <>
      <Portrait reciter={reciter} />
      <span className="min-w-0 flex-1 text-start">
        <span className="block truncate font-medium">{reciter.name[lang]}</span>
        {only && <span className="block truncate text-sm text-soft">{narrationLabel(only, lang)}</span>}
      </span>
    </>
  )
  if (only) {
    return (
      <li>
        <button
          className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-md px-2 py-2 hover:bg-raised"
          onClick={() => onChoose(only.id)}
          aria-pressed={only.id === selected}
        >
          {heading}
          {only.id === selected && <Check size={20} className="text-action" />}
        </button>
      </li>
    )
  }
  return (
    <li className="py-2">
      <div className="flex items-center gap-3">{heading}</div>
      <ul className="ms-14 mt-1">
        {reciter.narrations.map((n) => (
          <li key={n.id}>
            <button
              className="-ms-3 flex min-h-11 w-[calc(100%+0.75rem)] items-center justify-between gap-3 rounded-md px-3 text-start text-sm hover:bg-raised"
              onClick={() => onChoose(n.id)}
              aria-pressed={n.id === selected}
            >
              {narrationLabel(n, lang)}
              {n.id === selected && <Check size={20} className="shrink-0 text-action" />}
            </button>
          </li>
        ))}
      </ul>
    </li>
  )
}
