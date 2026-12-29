import { defineConfig } from "@playwright/test";
const local = "http://127.0.0.1:4438";
export default defineConfig({
  testDir: "scripts",
  testMatch: "*.spec.ts",
  timeout: 90000,
  use: {
    baseURL: process.env.SITE_URL || local,
    channel: process.env.BROWSER_CHANNEL || undefined,
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  },
  webServer: process.env.SITE_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4438 --strictPort",
        url: local,
      },
});
