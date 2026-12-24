import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { createPwaPlugin } from "./pwa.config.ts";
import { resolveAppVersion } from "./scripts/app-version.ts";

// https://vite.dev/config/
const base = "/ev-charging-calculator/";
const buildVersion = new Date().toISOString();
const appVersion = resolveAppVersion();

export default defineConfig({
  plugins: [
    react(),
    createPwaPlugin({
      appName: "EV Charging Calculator",
      base,
      publicAssets: [
        "manifest.webmanifest",
        "apple-touch-icon.png",
        "pwa-192.png",
        "pwa-512.png",
        "maskable-icon-512.png",
        "ev-charger-icon-2.png",
      ],
      version: buildVersion,
    }),
  ],
  base,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["e2e/**", "node_modules/**"],
    // Every test runs once per language, see src/test/language.ts
    projects: ["en", "bg"].map((language) => ({
      extends: true as const,
      test: { name: language, env: { TEST_LANGUAGE: language } },
    })),
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/vite-env.d.ts", "src/**/*.test.{ts,tsx}", "src/test/**"],
      thresholds: {
        branches: 93,
        functions: 97,
        lines: 97,
        statements: 97,
      },
    },
  },
})
