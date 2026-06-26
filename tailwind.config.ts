import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Core backgrounds — deep, warm blacks (not cold grays)
        bg: {
          base: '#0A0A0B',
          surface: '#111114',
          elevated: '#1A1A1F',
          overlay: '#242429',
        },
        // Primary accent — deep teal/emerald
        primary: {
          DEFAULT: '#1DB88A',
          dim: '#14916D',
          muted: '#0D5C45',
          glow: 'rgba(29,184,138,0.15)',
        },
        // Gold — premium elements, verse numbers, decorations
        gold: {
          DEFAULT: '#C9A84C',
          light: '#E4C76B',
          muted: '#7A6230',
        },
        // Text hierarchy
        text: {
          primary: '#F0EDE8',
          secondary: '#A39E97',
          muted: '#5A5650',
          arabic: '#EDE8DF',
        },
        // Borders
        border: {
          subtle: '#1E1E24',
          DEFAULT: '#2A2A32',
          strong: '#3D3D48',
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
        'gradient-card': 'linear-gradient(145deg, #1A1A1F 0%, #111114 100%)',
        'gradient-player': 'linear-gradient(180deg, transparent 0%, #0A0A0B 40%)',
        'gradient-hero':
          'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(29,184,138,0.12) 0%, transparent 70%)',
        'gradient-surah':
          'linear-gradient(135deg, rgba(201,168,76,0.08) 0%, rgba(29,184,138,0.05) 100%)',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)',
        'card-hover': '0 4px 20px rgba(0,0,0,0.6), 0 0 0 1px rgba(29,184,138,0.15)',
        player: '0 -4px 40px rgba(0,0,0,0.8)',
        'glow-green': '0 0 20px rgba(29,184,138,0.3)',
        'glow-gold': '0 0 20px rgba(201,168,76,0.25)',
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
