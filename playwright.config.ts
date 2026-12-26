import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://127.0.0.1:5173', trace: 'retain-on-failure' },
  fullyParallel: true,
  workers: 2,
  timeout: 60000,
  expect: { timeout: 10000 },
  webServer: [
    {
      reuseExistingServer: !process.env.CI,
      command: 'pnpm --filter frontend dev --port 5173',
      url: 'http://127.0.0.1:5173',
    },
    {
      cwd: 'frontend',
      command: 'node --run preview -- --host 127.0.0.1 --port 4174 --strictPort',
      url: 'http://127.0.0.1:4174',
    },
  ],
})
