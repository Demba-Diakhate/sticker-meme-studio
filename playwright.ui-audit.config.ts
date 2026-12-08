import { defineConfig } from '@playwright/test';

/**
 * Configuration dédiée au kit d'audit UI (`UI_AUDIT.md`).
 * Elle ne remplace pas `playwright.config.ts` utilisé par `npm run e2e`.
 */
export default defineConfig({
  testDir: './tests/ui-audit',
  timeout: 60_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  workers: 2,
  retries: 0,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000', trace: 'off' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
