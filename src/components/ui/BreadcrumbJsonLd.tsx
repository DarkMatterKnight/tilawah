import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useBreadcrumbs } from '@/hooks/useBreadcrumbs'
import { SITE_URL } from '@/lib/seo'

const ID = 'breadcrumb-jsonld'

/** Site-wide BreadcrumbList structured data, for free — reuses TopNav's own breadcrumb trail. */
export function BreadcrumbJsonLd() {
  const crumbs = useBreadcrumbs()
  const { pathname } = useLocation()

  useEffect(() => {
    const data = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.label,
        item: SITE_URL + (c.to ?? (i === crumbs.length - 1 ? pathname : '/')),
      })),
    }
    let el = document.getElementById(ID) as HTMLScriptElement | null
    if (!el) {
      el = document.createElement('script')
      el.id = ID
      el.type = 'application/ld+json'
      document.head.appendChild(el)
    }
    el.textContent = JSON.stringify(data)
    return () => el?.remove()
  }, [crumbs, pathname])

  return null
}
