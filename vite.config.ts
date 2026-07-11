import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Tilawah — Quran Recitations',
        short_name: 'Tilawah',
        description: 'Listen to the Holy Quran — 150+ reciters, all 114 surahs.',
        theme_color: '#0A0A0B',
        background_color: '#0A0A0B',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          { src: '/icon-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any maskable' },
          { src: '/icon-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
        shortcuts: [
          {
            name: 'Continue Listening',
            url: '/?continue=1',
            icons: [{ src: '/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' }],
          },
          {
            name: 'Sleep in 20 min',
            url: '/?continue=1&sleep=20',
            icons: [{ src: '/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' }],
          },
        ],
      },
      workbox: {
        // SPA deep-link safety: refreshes on /surah/2 etc. resolve to the shell
        // both before and after the SW takes control. Asset/API paths are excluded.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/, /\.[a-z0-9]+$/i],
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        // Ship fresh: new SW activates immediately and old caches are purged.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Quran text JSON — immutable, cache-first.
            urlPattern: ({ url }) =>
              url.hostname.includes('alquran.cloud') || url.hostname.includes('jsdelivr.net'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'sama-quran-text',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Reciter audio — large; network-first, keep only the last few.
            urlPattern: ({ url }) =>
              url.hostname.includes('mp3quran.net') || url.hostname.includes('everyayah.com'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'sama-audio',
              expiration: { maxEntries: 5, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          player: ['zustand', 'framer-motion'],
        },
      },
    },
  },
})
