import { defineConfig, devices } from "@playwright/test";
const baseURL = process.env.ACCEPTANCE_FRONTEND_URL;
if (
  !baseURL ||
  !process.env.ACCEPTANCE_API_URL ||
  !process.env.ACCEPTANCE_PASSWORD
)
  throw new Error(
    "Use scripts/acceptance-full.ps1; real tests require an isolated environment.",
  );
export default defineConfig({
  testDir: "./e2e-real",
  timeout: 180000,
  expect: { timeout: 15000 },
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: !!process.env.CI,
  outputDir: process.env.ACCEPTANCE_RESULTS + "/test-results",
  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: process.env.ACCEPTANCE_RESULTS + "/playwright-report",
        open: "never",
      },
    ],
    [
      "json",
      { outputFile: process.env.ACCEPTANCE_RESULTS + "/playwright.json" },
    ],
    ["junit", { outputFile: process.env.ACCEPTANCE_RESULTS + "/junit.xml" }],
  ],
  use: {
    baseURL,
    actionTimeout: 15000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    serviceWorkers: "block",
  },
  webServer: {
    command: "npm run dev -- --strictPort --port " + new URL(baseURL).port,
    url: baseURL,
    reuseExistingServer: false,
    env: { VITE_API_URL: process.env.ACCEPTANCE_API_URL! },
    timeout: 60000,
  },
  projects: [
    { name: "real-desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "real-mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
});
