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
        sans: ['Inter', 'system-ui', 'sans-serif'],
        arabic: ['"Amiri Quran"', '"Noto Naskh Arabic"', 'serif'],
        naskh: ['"Noto Naskh Arabic"', 'serif'],
        ui: ['Inter', 'sans-serif'],
      },
      fontSize: {
        'arabic-sm': ['1.1rem', { lineHeight: '2.2', letterSpacing: '0.02em' }],
        'arabic-md': ['1.4rem', { lineHeight: '2.4', letterSpacing: '0.02em' }],
        'arabic-lg': ['1.8rem', { lineHeight: '2.6', letterSpacing: '0.03em' }],
        'arabic-xl': ['2.2rem', { lineHeight: '2.8', letterSpacing: '0.03em' }],
      },
      backgroundImage: {
        // Gradients reference the color vars, so they adapt to the active theme.
        'gradient-card':
          'linear-gradient(145deg, rgb(var(--c-bg-elevated)) 0%, rgb(var(--c-bg-surface)) 100%)',
        'gradient-player':
          'linear-gradient(180deg, transparent 0%, rgb(var(--c-bg-base)) 40%)',
        'gradient-hero':
          'radial-gradient(ellipse 80% 50% at 50% -10%, rgb(var(--c-primary) / 0.12) 0%, transparent 70%)',
        'gradient-surah':
          'linear-gradient(135deg, rgb(var(--c-gold) / 0.08) 0%, rgb(var(--c-primary) / 0.05) 100%)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-card-hover)',
        player: 'var(--shadow-player)',
        'glow-green': '0 0 20px rgb(var(--c-primary) / 0.3)',
        'glow-gold': '0 0 20px rgb(var(--c-gold) / 0.25)',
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
