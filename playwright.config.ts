import { defineConfig, devices } from '@playwright/test';
import { loadE2eEnv } from './tests/e2e/env';

loadE2eEnv();

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000';

export default defineConfig({
  testDir: './tests/e2e',
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: {
    timeout: 20_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.002,
      animations: 'disabled',
      caret: 'hide',
    },
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    actionTimeout: 20_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'flow-chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      testMatch: /flow\.spec\.ts/,
    },
    {
      name: 'security-api',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /security\.spec\.ts/,
    },
    {
      name: 'smoke-chromium',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /smoke\.spec\.ts/,
    },
    {
      name: 'smoke-firefox',
      use: { ...devices['Desktop Firefox'] },
      testMatch: /smoke\.spec\.ts/,
    },
    {
      name: 'smoke-webkit',
      use: { ...devices['Desktop Safari'] },
      testMatch: /smoke\.spec\.ts/,
    },
    {
      name: 'a11y',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      testMatch: /a11y\.spec\.ts/,
    },
    {
      name: 'responsive',
      // Émule un pointeur tactile : `pointer: coarse` doit s'activer comme sur
      // un vrai téléphone, quelle que soit la largeur (y compris en paysage).
      use: { ...devices['Desktop Chrome'], hasTouch: true },
      testMatch: /responsive\.spec\.ts/,
    },
    {
      name: 'interaction',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      testMatch: /interaction\.spec\.ts/,
    },
    {
      name: 'visual',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      testMatch: /visual\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'npm run dev -- -p 3000',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
