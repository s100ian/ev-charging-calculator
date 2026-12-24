import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    locale: "en-US",
    baseURL: "http://localhost:5173/ev-charging-calculator/",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173/ev-charging-calculator/",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
});
