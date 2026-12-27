import type { ReactNode } from 'react'
import { Cover, CoverName } from './Cover'

/** The top of a page about one part of the Quran. */
export function CoverHeader({ surah, title, note, children }: { surah: number; title: ReactNode; note?: ReactNode; children?: ReactNode }) {
  return (
    <Cover
      surah={surah}
      moving={2}
      className="-mx-5 grid gap-4 px-5 pb-6 pt-4 sm:mx-0 sm:mt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] sm:items-end sm:rounded-xl sm:p-10 lg:mt-8"
    >
      <div className="[container-type:inline-size] sm:order-2">
        <CoverName surah={surah} most={34} />
      </div>
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{title}</h1>
        {note && <p className="mt-2 text-[0.9375rem]">{note}</p>}
        {children && (
          <div className="mt-6 grid gap-3" data-live>
            {children}
          </div>
        )}
      </div>
    </Cover>
  )
}
