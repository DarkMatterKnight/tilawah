<img src="store/logo.svg" width="96" alt="">

# Tilawah for Android

Listen to the Quran, read it, memorise it and teach it. Free, with no ads, no accounts and no tracking.
The website lives on the `main` branch: https://quran.4ys.org

## What it does

- **Listen:** 247 reciters, with the screen off, from the lock screen and headphones. Each verse is marked as it is recited, but only in recordings with exact times.
- **Read:** verse by verse, or the 604 pages of the Madinah Mushaf.
- **Finish the Quran:** choose Ramadan or any number of days. Each day has its part, and a missed day is shared over the rest.
- **Memorise:** repeat verses, join them, take turns with the reciter, test yourself with the text hidden, and hear your own recording beside the reciter's.
- **Review:** what you know comes back on a schedule, and verses with similar wording are shown together.
- **Teach:** a notebook for students. Touch each word a student misses, give a mark, and send a report with the next homework as a link.
- **Offline:** the text is inside the app, and any surah can be downloaded.

Ready to install: [`release/tilawah-1.0.0.apk`](release/tilawah-1.0.0.apk), for Android 8 and newer.

## Building

Needs JDK 21 and the Android SDK. Gradle fetches the rest.

```sh
./gradlew assembleDebug        # an app to try
./gradlew testDebugUnitTest    # the tests; screenshots go to app/build/shots
```

To check every word on all 604 Mushaf pages, download the fonts (`p1.woff` to `p604.woff`) to a folder and add `-PmushafFonts=/that/folder`.

## Publishing

`signing.properties` and the key are **never** committed. Keep both somewhere safe: without the key you can't update the app.

```sh
./gradlew bundleRelease -Psigning=/path/to/signing.properties
```

Upload `app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in `app/build.gradle.kts` for each upload. The store text, answers for the forms and pictures are in [`store/`](store/).

## The Quran text

Don't edit `assets/surah/` or `assets/page/`. The text comes from the website's branch, where it is checked against two published sources. A test here fails if a single mark differs.

## Credits

| What | From | Licence |
|---|---|---|
| Verse text | [Tanzil](https://tanzil.net) | CC BY 3.0, unchanged |
| Translation | Saheeh International | |
| Recordings and verse times | [mp3quran.net](https://www.mp3quran.net) | |
| Mushaf page fonts | King Fahd Complex, through the [Quran Foundation](https://quran.foundation) | |
| Player | [AndroidX Media3](https://github.com/androidx/media) | Apache 2.0 |
| Prayer times | [Adhan](https://github.com/batoulapps/adhan-kotlin) | MIT |
| Images | [Coil](https://github.com/coil-kt/coil) | Apache 2.0 |
| Icons | [Lucide](https://lucide.dev) | ISC |
| Fonts | Amiri Quran, Readex Pro | SIL OFL 1.1 |
| Photos in the app | Wikimedia Commons, listed in the app under "About" | as listed there |

Code: MIT.
