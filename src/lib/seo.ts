import { useEffect } from 'react'

export const SITE_URL = 'https://quran.4ys.org'
const BASE_TITLE = 'Tilawah · تلاوة'
const JSONLD_ID = 'sama-page-jsonld'

interface SeoOptions {
  title?: string
  description?: string
  /** path for canonical/og:url; defaults to the current location */
  path?: string
  /** page-specific JSON-LD (replaces any previous page JSON-LD) */
  jsonLd?: Record<string, unknown>
}

function upsertMeta(attr: 'name' | 'property', key: string, content?: string) {
  if (content == null) return
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

function setJsonLd(data: Record<string, unknown>) {
  let el = document.getElementById(JSONLD_ID) as HTMLScriptElement | null
  if (!el) {
    el = document.createElement('script')
    el.id = JSONLD_ID
    el.type = 'application/ld+json'
    document.head.appendChild(el)
  }
  el.textContent = JSON.stringify(data)
}

function clearJsonLd() {
  document.getElementById(JSONLD_ID)?.remove()
}

/** Per-page document head (title, description, canonical, OG/Twitter, JSON-LD). */
export function useSeo({ title, description, path, jsonLd }: SeoOptions) {
  useEffect(() => {
    const fullTitle = title ? `${title} — ${BASE_TITLE}` : `${BASE_TITLE} — Listen to the Holy Quran`
    document.title = fullTitle
    const url = SITE_URL + (path ?? window.location.pathname)

    upsertMeta('name', 'description', description)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:url', url)
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', description)
    upsertCanonical(url)

    if (jsonLd) setJsonLd(jsonLd)
    return () => clearJsonLd()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, path, JSON.stringify(jsonLd)])
}
