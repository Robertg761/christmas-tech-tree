import { defineConfig } from '@playwright/test'
import { randomBytes } from 'node:crypto'

process.env.TREE_PLAYWRIGHT_KEY ??= randomBytes(32).toString('base64url')

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 25000,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4188',
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1366, height: 768 } } },
    {
      name: 'mobile',
      use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4188 --strictPort',
    url: 'http://127.0.0.1:4188',
    env: {
      TREE_DATA_DIR: '.local-data/tests-' + process.pid,
      ANALYTICS_KEY: process.env.TREE_PLAYWRIGHT_KEY,
    },
    reuseExistingServer: false,
  },
})
