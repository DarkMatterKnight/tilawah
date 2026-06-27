import { registerSW } from 'virtual:pwa-register'

/**
 * Keep the deployed app fresh. With autoUpdate the new service worker activates
 * itself (skipWaiting + clientsClaim); we then reload once so the page actually
 * runs the new CSS/JS instead of the previously-cached bundle. The reload only
 * fires when a *new* worker replaces an existing one — never on first install.
 */
export function setupPWA() {
  if (typeof window === 'undefined') return

  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (registration) {
        // periodically check for a newer deploy
        setInterval(() => registration.update().catch(() => {}), 60_000)
      }
    },
  })

  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller
    let reloaded = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded || !hadController) return
      reloaded = true
      window.location.reload()
    })
  }
}
