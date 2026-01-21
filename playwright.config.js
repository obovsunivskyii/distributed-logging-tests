import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './',
  testMatch: '**/*.spec.js',
  timeout: 60000,
  retries: 0,
  workers: 1,
  globalSetup: './setup.js',
  globalTeardown: './teardown.js',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results.json' }]
  ],
  use: {
    trace: 'retain-on-failure',
  },
});
