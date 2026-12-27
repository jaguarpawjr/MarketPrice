import { defineConfig, devices } from '@playwright/test'

/** Uses the installed Google Chrome, so no browser download is needed. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: '50%',
  use: { baseURL: 'http://localhost:4173', channel: 'chrome', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
})
