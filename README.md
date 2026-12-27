# Tilawah · تلاوة

Listen to the Quran and follow every verse as it is recited, in Arabic or English.

**[quran.4ys.org](https://quran.4ys.org)** · free, no account, no ads, no tracking.

- **247 reciters, 303 narrations**, including Hafs, Warsh, Qalun and others. Switch at any time and the recitation continues from the same verse.
- **Exact verse following.** The highlighted verse comes from published timings for that recording, never from a guess. Where a recording has no timings, or a narration numbers its verses differently, the app says so and doesn't mark any.
- **The text ships with the app**, so every surah can be read offline.
- **English and Arabic**, each with its own addresses: `/surah/18` and `/ar/surah/18`. Link to a verse with `?v=10`.
- **The printed page.** All 604 pages of the Madinah Mushaf, line for line, that turn with the recitation: `/page/562`.
- **Juz and well-known passages** have pages of their own, such as `/juz/30` and `/ayat-al-kursi`.
- **Links for teachers.** Choose the verses, reciter and repeats at `/memorise`, and send one link. The plan is in the link itself, so there are no accounts and nothing is stored.
- **Memorisation.** Repeat a verse or a range, leave yourself a turn after each verse, and hide the text until you tap it.
- **A cover for every surah.** 16 palettes, each with a light and a dark version. The build stops if any text would be hard to read.
- Prayer times, khatam progress, sleep timer, playback speed, downloads, and verse images to share.

## Run it

```bash
npm install
npm run dev        # development
npm run build      # checks the Quran text and types, then builds dist/
npm run preview    # serves dist/ the way Cloudflare Pages does
npm test           # browser tests (after a build)
LIVE=1 npm test    # follows real recordings from the audio host
```

Any static host works. On Cloudflare Pages the build command is `npm run build` and the output directory is `dist`. There are no keys or environment variables. If you publish your own copy, change the address in `src/lib/head.ts` and `scripts/prerender.mjs`.

## How it is put together

| | |
| --- | --- |
| `src/player/engine.ts` | The player: one audio element, five states, one retry before asking the listener |
| `src/player/timings.ts` | Verse timings, and when they may be trusted |
| `src/lib/reciters.ts` | Reciter list: bundled copy first, refreshed once a day |
| `src/state/` | What is saved on the listener's device |
| `src/data/palettes.json` | The colours. `npm run data:covers` checks them and redraws the covers |
| `scripts/prerender.mjs` | Writes one HTML page per address and language, the sitemap, redirects and service worker |
| `public/data/` | Quran text, translation and reciter list |

### Changing the Quran text

Don't edit `public/data/surah/` by hand. `npm run data:text` downloads it again from the Tanzil Project. Every build compares all 6,236 verses with a second published source and **stops if a single mark differs**.

`npm run data:pages` downloads the Mushaf page layout. The build checks that every verse is on it once, in order, with every word in place.

### Being found

The build stops if a page has no title, repeats another's, links nowhere, or can't be reached by links (`scripts/check-seo.mjs`). After changing what pages say, run `npm run data:dates` and commit the result: it records which pages changed, for the sitemap and for IndexNow, which tells Bing and others once `main` is live.

`npm run data:reciters` refreshes the bundled reciter list, and `npm run data:images` redraws the icons and share images.

## Sources

- Quran text: [Tanzil Project](https://tanzil.net), Uthmani, CC BY 3.0, used unchanged. Checked against [quran.com](https://quran.com).
- Mushaf pages: Madinah Mushaf, 1421 AH. Layout from [quran.com](https://quran.com); page fonts by the King Fahd Quran Printing Complex, loaded from Quran Foundation.
- Translation: Saheeh International.
- Recordings and verse timings: [mp3quran.net](https://www.mp3quran.net).
- Prayer times: [aladhan.com](https://aladhan.com). City names: bigdatacloud.com.
- Photos of reciters: Wikimedia Commons, credited one by one on the site's About page, and the open-source app [Bayaan](https://github.com/thebayaan/Bayaan). See `public/reciters/NOTICE.md`.

## Contributing

Issues and pull requests are welcome. Please keep it free of accounts, tracking and servers, and add a test for anything a listener would notice.

## Licence

MIT, except the photos in `public/reciters/` (see the notice there) and `src/components/reactbits/`. The latter come from [React Bits](https://reactbits.dev) under **MIT with the Commons Clause** (see the licence in that folder): you may use them in a site or app, but not sell or republish them as components.

May it benefit whoever listens.
