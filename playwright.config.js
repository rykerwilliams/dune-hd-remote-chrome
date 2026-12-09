import { defineConfig, devices } from "@playwright/test";

// Use an installed Chrome instead of Playwright's download, e.g. CHROME_PATH=/usr/bin/google-chrome
const chromeLaunch = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    viewport: { width: 380, height: 800 },
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chrome",
      use: { ...devices["Desktop Chrome"], viewport: { width: 380, height: 800 }, launchOptions: chromeLaunch },
    },
    {
      // The same popup tests in Firefox's engine. Package checks only need to run once.
      name: "firefox",
      use: { ...devices["Desktop Firefox"], viewport: { width: 380, height: 800 } },
      testIgnore: /package\.spec\.js/,
    },
  ],
});
