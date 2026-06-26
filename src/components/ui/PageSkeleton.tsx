import { Skeleton, ReciterCardSkeleton } from './Skeleton'

/** Generic page-level loading skeleton used as the lazy-route Suspense fallback. */
export function PageSkeleton() {
  return (
    <div className="px-4 py-6 sm:px-8">
      <Skeleton className="h-48 w-full rounded-modal" />
      <Skeleton className="mt-8 h-6 w-48" />
      <div className="mt-4 flex gap-4 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <ReciterCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}
