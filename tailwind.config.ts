import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      page: 'var(--page)',
      raised: 'var(--raised)',
      pressed: 'var(--pressed)',
      line: 'var(--line)',
      control: 'var(--control)',
      ink: 'var(--ink)',
      soft: 'var(--soft)',
      // The colours of the surah on this page, or the one playing.
      accent: 'var(--accent)',
      'on-accent': 'var(--on-accent)',
      tint: 'var(--tint)',
      recited: 'var(--recited)',
      cover: 'var(--cover-ink)',
      danger: 'var(--danger)',
    },
    fontFamily: {
      sans: ['"Readex Pro Variable"', 'system-ui', 'sans-serif'],
      quran: ['"Amiri Quran"', '"Traditional Arabic"', 'serif'],
    },
    borderRadius: { none: '0', sm: '8px', md: '12px', lg: '20px', xl: '28px', full: '999px' },
    extend: {},
  },
} satisfies Config
