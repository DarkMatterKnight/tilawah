# Reciter photos

Drop reciter photos here as `{slug}.jpg`, where `slug` matches an entry in
`src/data/reciterImages.ts`. The app shows a generated geometric avatar for any
reciter without a photo, so partial coverage is fine.

Populate automatically with:

```
node scripts/fetch-reciter-images.mjs
```

then commit the images. Edit the `SOURCES` map in that script to add/replace
sources (defaults pull from Wikimedia Commons).
