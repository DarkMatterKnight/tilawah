import { createContext, useContext } from 'react'

/**
 * The app's main scrollable element (provided by AppShell). Pages that need to
 * virtualize against the real page scroller — rather than nesting their own
 * scroll container — read it from here.
 */
export const ScrollElementContext = createContext<HTMLElement | null>(null)

export function useScrollElement(): HTMLElement | null {
  return useContext(ScrollElementContext)
}
