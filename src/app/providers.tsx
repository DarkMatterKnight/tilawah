import { Component, type ReactNode } from 'react'

interface ErrorBoundaryState {
  hasError: boolean
}

/** App-level error boundary — never show a blank white screen. */
class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    // eslint-disable-next-line no-console
    console.error('Sama crashed:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-bg-base px-6 text-center">
          <p dir="rtl" className="font-naskh text-4xl text-gold">
            سماع
          </p>
          <p className="text-sm text-text-secondary">Something went wrong. Please reload the page.</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-pill bg-primary px-6 py-2.5 text-sm font-semibold text-bg-base transition-colors hover:bg-primary-dim"
          >
            Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export function Providers({ children }: { children: ReactNode }) {
  return <ErrorBoundary>{children}</ErrorBoundary>
}
