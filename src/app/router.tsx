import { lazy } from 'react'
import { createBrowserRouter, Link } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { RouteError } from './RouteError'
import { useT } from '@/i18n'

const Home = lazy(() => import('@/pages/Home'))
const Reciters = lazy(() => import('@/pages/Reciters'))
const ReciterProfile = lazy(() => import('@/pages/ReciterProfile'))
const Surahs = lazy(() => import('@/pages/Surahs'))
const SurahPlayer = lazy(() => import('@/pages/SurahPlayer'))
const Favorites = lazy(() => import('@/pages/Favorites'))
const Recent = lazy(() => import('@/pages/Recent'))
const JuzPage = lazy(() => import('@/pages/JuzPage'))
const Search = lazy(() => import('@/pages/Search'))
const Famous = lazy(() => import('@/pages/Famous'))
const Settings = lazy(() => import('@/pages/Settings'))

function NotFound() {
  const t = useT()
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-32 text-center">
      <p dir="rtl" className="font-naskh text-5xl text-gold">
        ٤٠٤
      </p>
      <p className="text-sm text-text-secondary">{t('notFound.message')}</p>
      <Link to="/" className="text-sm font-medium text-primary hover:text-primary-dim">
        {t('notFound.returnHome')}
      </Link>
    </div>
  )
}

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/reciters', element: <Reciters /> },
      { path: '/reciter/:id', element: <ReciterProfile /> },
      { path: '/surahs', element: <Surahs /> },
      { path: '/surah/:number', element: <SurahPlayer /> },
      { path: '/surah/:number/:reciter', element: <SurahPlayer /> },
      { path: '/favorites', element: <Favorites /> },
      { path: '/recent', element: <Recent /> },
      { path: '/juz/:number', element: <JuzPage /> },
      { path: '/famous', element: <Famous /> },
      { path: '/settings', element: <Settings /> },
      { path: '/search', element: <Search /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
