import { defineConfig, devices } from '@playwright/test'

const live = !!process.env.LIVE
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 3 : 4,
  timeout: 45_000,
  reporter: process.env.CI ? 'github' : 'line',
  // Tests against the real audio hosts run weekly and by hand: LIVE=1 npm test
  grep: live ? /@live/ : undefined,
  grepInvert: live ? undefined : /@live/,
  use: {
    baseURL: 'http://localhost:4173',
    ...devices['iPhone 13'],
    browserName: 'chromium',
    locale: 'en-GB',
    colorScheme: 'light',
    serviceWorkers: 'block',
    launchOptions: { executablePath: process.env.CHROMIUM, args: ['--autoplay-policy=no-user-gesture-required'] },
  },
  webServer: { command: 'node tests/server.mjs', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
})
