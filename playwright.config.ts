import { defineConfig } from '@playwright/test';

// E2E идут против production-сборки (в dev-режиме подмешиваются seed-данные).
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', acceptDownloads: true, channel: process.env.PW_CHANNEL || undefined },
  webServer: { command: 'npm run build && npm run preview -- --port 4173', port: 4173, reuseExistingServer: true, timeout: 120_000 },
});
