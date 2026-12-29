import { defineConfig } from 'playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : 3,
  fullyParallel: true,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
});
