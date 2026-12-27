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
      action: 'var(--action)',
      'action-hover': 'var(--action-hover)',
      'on-action': 'var(--on-action)',
      panel: 'var(--panel)',
      'on-panel': 'var(--on-panel)',
      'on-panel-soft': 'var(--on-panel-soft)',
      danger: 'var(--danger)',
      // Only for the verse being recited.
      recited: 'var(--recited)',
      'recited-ink': 'var(--recited-ink)',
      'recited-mark': 'var(--recited-mark)',
    },
    fontFamily: {
      sans: ['"Readex Pro Variable"', 'system-ui', 'sans-serif'],
      quran: ['"Amiri Quran"', '"Traditional Arabic"', 'serif'],
    },
    borderRadius: { none: '0', sm: '6px', md: '10px', lg: '16px', full: '999px' },
    extend: {},
  },
} satisfies Config
