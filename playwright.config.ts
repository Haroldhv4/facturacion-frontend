import { defineConfig, devices } from "@playwright/test";
const baseURL = process.env.MOCK_FRONTEND_URL || "http://127.0.0.1:5173";
export default defineConfig({
  testDir: "./e2e",
  timeout: 60000,
  workers: 2,
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- --strictPort --port " + new URL(baseURL).port,
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
});
