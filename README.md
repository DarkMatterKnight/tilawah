# Tilawah · تلاوة

> Free, open-source Quran recitation streaming platform — a Spotify-like, dark,
> deeply Islamic listening experience. 100% static frontend, no backend, no
> database, no API keys.

Tilawah ("تلاوة" — *recitation*) lets you browse 150+ reciters, play any of the
114 surahs, follow along with synchronized Arabic text and translation, switch
to verse-by-verse playback, build a queue, and download recitations — all
streamed at runtime from free public CDNs.

## Features

- **Premium player** — persistent bottom bar + slide-up full-screen player,
  queue, shuffle, repeat (one/all), playback speed (0.75–1.5×), sleep timer,
  keyboard shortcuts (`Space`, `←/→`, `M`, `J/K`).
- **Synchronized text** — per-ayah Arabic (Uthmani) + English (Sahih
  International), three view modes, adjustable font size, optional (approximate)
  Tajweed coloring, virtualized for performance.
- **Verse-by-verse mode** — ayah-by-ayah playback via everyayah.com with live
  highlighting and auto-scroll (for supported reciters).
- **Browse** — reciters (filter by narration), all surahs, 30-juz navigator,
  favorites, recently played, instant search.
- **Generated artwork** — every reciter avatar and all 114 surah thumbnails are
  deterministic SVG geometry. No images in the repo.
- **Offline-ready PWA** — cache-first Quran text, network-first audio, offline
  banner, deep-link-safe SPA fallback.
- **Islamic aesthetic** — warm-black palette, emerald + gold accents, Bismillah
  headers, Meccan/Medinan badges, Arabic-Indic numerals, arabesque dividers.

## Data sources (all free, no keys)

| Source | Use |
| --- | --- |
| [mp3quran.net](https://mp3quran.net/ar/api) v3 API | Reciters + full-surah audio (primary) |
| [everyayah.com](https://everyayah.com) | Verse-by-verse audio |
| [AlQuran.cloud](https://alquran.cloud) | Quran text + translation (primary) |
| [fawazahmed0/quran-api](https://github.com/fawazahmed0/quran-api) (jsDelivr) | Text fallback |
| [aladhan.com](https://aladhan.com) | Prayer-times widget |

Reciter list is cached 24h; surah text is cached indefinitely (immutable). If a
primary source fails, Tilawah falls back automatically and shows graceful
error states — never a blank screen.

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS v3 (custom token theme) · Zustand ·
React Router v6 · Framer Motion · Lucide · `@tanstack/react-virtual` ·
vite-plugin-pwa.

## Develop

```bash
npm install
npm run dev      # start the dev server
npm run build    # typecheck + production build to dist/
npm run preview  # serve the production build locally
```

No `.env` is required — clone and run.

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- `public/_redirects` provides the SPA fallback (`/* /index.html 200`).

## License

MIT. Made for the sake of Allah — may it benefit whoever listens.
