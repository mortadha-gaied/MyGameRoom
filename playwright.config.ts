import { defineConfig } from '@playwright/test'
const baseURL = process.env.E2E_URL || 'http://127.0.0.1:4173/MyGameRoom/'
export default defineConfig({
  testDir: './e2e',
  timeout: 110000,
  expect: { timeout: 12000 },
  use: { baseURL, viewport: { width: 390, height: 844 }, hasTouch: true },
  webServer: process.env.E2E_URL
    ? undefined
    : {
        command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
        url: baseURL,
        reuseExistingServer: true,
      },
})
