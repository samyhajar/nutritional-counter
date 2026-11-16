import { defineConfig, devices } from "@playwright/test";

// Dedicated port so a dev server or Docker forward on 3000 is never mistaken for the build under test.
const E2E_PORT = 3417;
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${E2E_PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Neon scales to zero after 5 minutes idle; the first query after that can take seconds.
  expect: { timeout: 20_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    // iPhone viewport on Chromium: WebKit on Windows is not representative of iOS;
    // real-device Safari QA is a manual gate (see docs/IMPLEMENTATION_PLAN.md §12).
    { name: "iphone", use: { ...devices["iPhone 15"], defaultBrowserType: "chromium" } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: `pnpm start -p ${E2E_PORT}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
