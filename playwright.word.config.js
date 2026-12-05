import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './examples/word/tests',
  testMatch: 'reload.spec.js',
  use: { baseURL: 'http://127.0.0.1:5199' },
  webServer: { command: 'npx vite --host 127.0.0.1 --strictPort --port 5199', url: 'http://127.0.0.1:5199/examples/word/', reuseExistingServer: false, timeout: 30000 },
})
