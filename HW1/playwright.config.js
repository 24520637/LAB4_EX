import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4175';

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL },
  webServer: {
    command: 'node tests/start-browser-server.js',
    url: baseURL,
    timeout: 120_000,
  },
});
