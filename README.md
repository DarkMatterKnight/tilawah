# Tilawah · تلاوة

> Free, open-source Quran recitation streaming platform — a Spotify-like
> listening experience whose look itself shifts through the day. 100% static
> frontend, no backend, no database, no API keys.

Tilawah ("تلاوة" — *recitation*) lets you browse 150+ reciters, play any of the
114 surahs, follow along with synchronized Arabic text and translation, switch
to verse-by-verse playback, track a khatam, share verses, and download
recitations for offline listening — all streamed at runtime from free public
CDNs, no account required.

**Use it as-is at your own domain, or fork it and make it yours** — see
[Deploy your own](#deploy-your-own) below. MIT licensed, PRs welcome.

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
- **Prayer times** — geolocation-based (or manual city) daily schedule, live
  countdown, optional browser notification when a prayer begins.
- **Khatam tracker** — auto-marks surahs listened to completion, a progress
  ring on Home, and a celebration when you finish all 114.
- **Shareable ayah cards** — any verse renders as a PNG (Arabic + translation +
  reciter credit) for the native share sheet or download.
- **Installable PWA** — offline-ready (cache-first text, network-first audio),
  home-screen install prompt, manifest shortcuts (Continue Listening, Sleep in
  20 min), deep-link-safe SPA fallback.
- **A visual identity that shifts with the day** — Manuscript (parchment +
  rubrication) mornings, Muqarnas (teal + terracotta tessellation) afternoons,
  Night Vigil (near-black + moonlight) after dusk — auto by clock, or pin one
  in Settings.
- **Generated artwork** — every reciter avatar and all 114 surah thumbnails are
  deterministic SVG geometry, recolored per identity. No images in the repo.
- **Bilingual, RTL-correct** — full English/Arabic UI, not just the Quran text.
- **One-shot onboarding** — a few coach-marks on first use, never repeated.

## Data sources (all free, no keys)

| Source | Use |
| --- | --- |
| [mp3quran.net](https://mp3quran.net/ar/api) v3 API | Reciters + full-surah audio (primary) |
| [everyayah.com](https://everyayah.com) | Verse-by-verse audio |
| [AlQuran.cloud](https://alquran.cloud) | Quran text + translation (primary) |
| [fawazahmed0/quran-api](https://github.com/fawazahmed0/quran-api) (jsDelivr) | Text fallback |
| [aladhan.com](https://aladhan.com) | Prayer times |
| [bigdatacloud.net](https://www.bigdatacloud.com/) | Reverse geocoding (city label for GPS-based prayer times) |

Reciter list is cached 24h; surah text and prayer times are cached
appropriately. If a primary source fails, Tilawah falls back automatically and
shows graceful error states — never a blank screen.

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS v3 (custom CSS-variable token
theme) · Zustand · React Router v6 · Framer Motion · Lucide ·
`@tanstack/react-virtual` · vite-plugin-pwa.

## Develop

```bash
npm install
npm run dev      # start the dev server
npm run build    # typecheck + production build to dist/
npm run preview  # serve the production build locally
```

No `.env` is required — clone and run.

## Deploy your own

This is a static site — any static host works.

**Cloudflare Pages** (what this project uses):
- Build command: `npm run build`
- Output directory: `dist`
- `public/_redirects` provides the SPA fallback (`/* /index.html 200`).

**Netlify / Vercel / GitHub Pages**: same build command and output directory;
just add the equivalent SPA-fallback rewrite (`/* -> /index.html`) for your
host, since all routes are client-side.

Want to make it your own? Everything visual is CSS-variable tokens (see
`src/styles/globals.css` and `src/lib/theme.ts`) — swap the palettes, add a
fourth identity, or point `SITE_URL` in `src/lib/seo.ts` at your own domain.
No API keys or backend to provision.

## Contributing

Issues and PRs are welcome — bug fixes, new reciters/narrations surfaced by
the mp3quran API, translations, or new identities. Keep it dependency-light
and keep the "no backend, no account, no tracking" constraint; that's the
point of the project.

## License

MIT. Made for the sake of Allah — may it benefit whoever listens.
