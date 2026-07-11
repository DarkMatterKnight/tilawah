import { Suspense, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ScrollElementContext } from '@/app/scrollContext'
import { Sidebar } from './Sidebar'
import { MobileNav } from './MobileNav'
import { TopNav } from './TopNav'
import { BottomPlayer } from '@/components/player/BottomPlayer'
import { FullscreenPlayer } from '@/components/player/FullscreenPlayer'
import { SearchOverlay } from '@/components/ui/SearchOverlay'
import { OfflineBanner } from '@/components/ui/OfflineBanner'
import { InstallPrompt } from '@/components/ui/InstallPrompt'
import { KhatamCelebration } from '@/components/ui/KhatamCelebration'
import { ToastHost } from '@/components/ui/Toast'
import { PageSkeleton } from '@/components/ui/PageSkeleton'
import { BreadcrumbJsonLd } from '@/components/ui/BreadcrumbJsonLd'
import { usePrayerNotifications } from '@/hooks/usePrayerNotifications'

export function AppShell() {
  const location = useLocation()
  const [mainEl, setMainEl] = useState<HTMLElement | null>(null)
  usePrayerNotifications()

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-bg-base">
      <OfflineBanner />
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav />
        <main
          ref={setMainEl}
          className="scrollbar-custom flex-1 overflow-y-auto pb-[calc(150px+env(safe-area-inset-bottom))] lg:pb-[104px]"
        >
          <ScrollElementContext.Provider value={mainEl}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </ScrollElementContext.Provider>
        </main>
      </div>

      <BottomPlayer />
      <MobileNav />
      <InstallPrompt />

      {/* Overlays */}
      <FullscreenPlayer />
      <SearchOverlay />
      <ToastHost />
      <KhatamCelebration />
      <BreadcrumbJsonLd />
    </div>
  )
}
