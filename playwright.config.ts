import { defineConfig, devices } from '@playwright/test';

// Runs against the live site by default. Point it elsewhere with BASE_URL, e.g. a local preview.
export const BASE_URL = process.env.BASE_URL ?? 'https://kornut.be';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'results.json' }],
    ['html', { open: 'never' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'kornut.be', use: { ...devices['Desktop Chrome'] } }],
});
