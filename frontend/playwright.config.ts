import { defineConfig } from '@playwright/test';

/** Playwright configuration for frontend end-to-end tests. */
export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000' },
});
