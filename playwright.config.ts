import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/buildApi.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // Dates are shown the way the browser's language writes them.
    locale: 'en-GB',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: devices['Pixel 7'] },
    // The pages are the same on a computer, so only the main path is repeated there.
    { name: 'computer', use: devices['Desktop Chrome'], testMatch: 'trainingWeek.spec.ts' },
  ],
})
