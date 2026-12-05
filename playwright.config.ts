import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;

/**
 * Playwright (E2E テスト) の設定。
 * ビルドした dist/ を vite preview で配信し、Chromium で動かす。
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",

  use: {
    baseURL: `http://localhost:${PORT}/`,
    trace: "retain-on-failure",
  },

  projects: [{
    name: "chromium", use: { ...devices["Desktop Chrome"] },
  }],

  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort --open false`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: true,
  },
});
