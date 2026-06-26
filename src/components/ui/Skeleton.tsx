import { cn } from '@/lib/cn'

/** Shimmer skeleton block — used instead of spinners. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-card bg-bg-elevated', className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
    </div>
  )
}

export function ReciterCardSkeleton() {
  return (
    <div className="w-[180px] shrink-0 rounded-card bg-gradient-card p-4 shadow-card">
      <Skeleton className="mx-auto aspect-square w-full rounded-full" />
      <Skeleton className="mx-auto mt-4 h-4 w-3/4" />
      <Skeleton className="mx-auto mt-2 h-3 w-1/2" />
    </div>
  )
}

export function SurahCardSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-card bg-gradient-card p-3 shadow-card">
      <Skeleton className="h-12 w-12 rounded-card" />
      <div className="flex-1">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-2 h-3 w-1/3" />
      </div>
    </div>
  )
}

export function AyahSkeleton() {
  return (
    <div className="px-4 py-5">
      <Skeleton className="ml-auto h-6 w-4/5" />
      <Skeleton className="ml-auto mt-3 h-6 w-3/5" />
      <Skeleton className="mt-4 h-3 w-2/3" />
    </div>
  )
}
