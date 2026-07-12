import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // All tokens are CSS variables (RGB triplets) so themes can swap them
        // at runtime; <alpha-value> keeps Tailwind opacity utilities working.
        bg: {
          base: 'rgb(var(--c-bg-base) / <alpha-value>)',
          surface: 'rgb(var(--c-bg-surface) / <alpha-value>)',
          elevated: 'rgb(var(--c-bg-elevated) / <alpha-value>)',
          overlay: 'rgb(var(--c-bg-overlay) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--c-primary) / <alpha-value>)',
          dim: 'rgb(var(--c-primary-dim) / <alpha-value>)',
          muted: 'rgb(var(--c-primary-muted) / <alpha-value>)',
          glow: 'rgb(var(--c-primary) / 0.15)',
        },
        // Fixed near-black that reads on accent/gold fills in every theme.
        'on-accent': 'rgb(var(--c-on-accent) / <alpha-value>)',
        danger: 'rgb(var(--c-danger) / <alpha-value>)',
        gold: {
          DEFAULT: 'rgb(var(--c-gold) / <alpha-value>)',
          light: 'rgb(var(--c-gold-light) / <alpha-value>)',
          muted: 'rgb(var(--c-gold-muted) / <alpha-value>)',
        },
        text: {
          primary: 'rgb(var(--c-text-primary) / <alpha-value>)',
          secondary: 'rgb(var(--c-text-secondary) / <alpha-value>)',
          muted: 'rgb(var(--c-text-muted) / <alpha-value>)',
          arabic: 'rgb(var(--c-text-arabic) / <alpha-value>)',
        },
        border: {
          subtle: 'rgb(var(--c-border-subtle) / <alpha-value>)',
          DEFAULT: 'rgb(var(--c-border) / <alpha-value>)',
          strong: 'rgb(var(--c-border-strong) / <alpha-value>)',
        },
      },
      fontFamily: {
        // Manrope carries the Latin UI: warm, geometric, and distinct enough
        // not to read as the default AI-generated "Inter everywhere" choice.
        // The Arabic script (Amiri Quran / Noto Naskh) stays the genuine
        // editorial anchor — no second, generic Western display serif added
        // on top of it.
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        arabic: ['"Amiri Quran"', '"Noto Naskh Arabic"', 'serif'],
        naskh: ['"Noto Naskh Arabic"', 'serif'],
        ui: ['Manrope', 'sans-serif'],
      },
      fontSize: {
        'arabic-sm': ['1.1rem', { lineHeight: '2.2', letterSpacing: '0.02em' }],
        'arabic-md': ['1.4rem', { lineHeight: '2.4', letterSpacing: '0.02em' }],
        'arabic-lg': ['1.8rem', { lineHeight: '2.6', letterSpacing: '0.03em' }],
        'arabic-xl': ['2.2rem', { lineHeight: '2.8', letterSpacing: '0.03em' }],
      },
      backgroundImage: {
        // Flat by design (minimalist redesign): same color at both stops, so
        // every existing bg-gradient-* call site keeps a real background
        // (many use it as their *only* fill) without rendering a visible
        // gradient. Cheaper than touching every card/panel that uses these.
        'gradient-card': 'linear-gradient(0deg, rgb(var(--c-bg-elevated)), rgb(var(--c-bg-elevated)))',
        'gradient-player':
          'linear-gradient(180deg, transparent 0%, rgb(var(--c-bg-base)) 40%)',
        'gradient-hero': 'linear-gradient(0deg, rgb(var(--c-bg-elevated)), rgb(var(--c-bg-elevated)))',
        'gradient-surah': 'linear-gradient(0deg, rgb(var(--c-bg-elevated)), rgb(var(--c-bg-elevated)))',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-card-hover)',
        player: 'var(--shadow-player)',
        // Ultra-diffuse per the flat-minimalist direction — a whisper of lift,
        // not a glow. Kept as named utilities; only the values changed.
        'glow-green': '0 1px 2px rgb(var(--c-primary) / 0.06)',
        'glow-gold': '0 1px 2px rgb(var(--c-gold) / 0.06)',
      },
      borderRadius: {
        card: '12px',
        pill: '999px',
        modal: '16px',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'eq-bar': {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease both',
        'fade-in-up': 'fade-in-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
        shimmer: 'shimmer 1.6s infinite',
        'spin-slow': 'spin-slow 24s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
