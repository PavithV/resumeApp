import { defineConfig, devices } from '@playwright/test'

const port = 4173

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${port}`,
    // English is tested in language.spec.ts
    locale: 'de-DE',
    // Otherwise Chromium gives downloads with an umlaut another name
    launchOptions: { env: { ...process.env, LC_ALL: 'C.UTF-8' } },
    screenshot: 'on'
  },
  projects: [
    { name: 'phone', use: { ...devices['Galaxy S9+'] } },
    { name: 'tablet', use: { ...devices['Galaxy Tab S4'] } }
  ],
  webServer: {
    // The dev server uses the fake compiler, see src/main.tsx
    command: `npx vite --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI
  }
})
