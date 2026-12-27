import { defineConfig, devices } from '@playwright/test'

/** Uses the installed Google Chrome, so no browser download is needed. Run `npm run test:e2e`, which builds first. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: '50%',
  use: {
    // Tests read final values, so motion is off except where a test turns it on.
    contextOptions: { reducedMotion: 'reduce' },
    channel: 'chrome',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
})
