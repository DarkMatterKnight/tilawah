import { create } from 'zustand'

/** Things on screen that several parts of the app need to know. */
export const useView = create(() => ({
  dark: false,
  nowPlaying: false,
}))

/** Opens the full-screen player as a step the Back button can undo. */
export function openNowPlaying(): void {
  if (useView.getState().nowPlaying) return
  history.pushState(history.state, '')
  useView.setState({ nowPlaying: true })
}

/** Resolves once the page underneath is current again. */
export function closeNowPlaying(): Promise<void> {
  if (!useView.getState().nowPlaying) return Promise.resolve()
  return new Promise((done) => {
    addEventListener('popstate', () => done(), { once: true })
    history.back()
  })
}
