import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: "http://localhost:5173/ev-charging-calculator/",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173/ev-charging-calculator/",
    reuseExistingServer: !process.env.CI,
  },
  // Every test runs once per language, see e2e/test.ts
  projects: [
    {
      name: "English",
      use: { browserName: "chromium", locale: "en-US" },
    },
    {
      name: "Bulgarian",
      use: { browserName: "chromium", locale: "bg-BG" },
    },
  ],
});
