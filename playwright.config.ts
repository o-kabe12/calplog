import { defineConfig } from "@playwright/test";

const port = process.env.RECORD_APP ? 3201 : 3199;
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "./tests",
  testIgnore: process.env.RECORD_APP ? [] : ["**/records/**"],
  testMatch: "**/*.spec.ts",
  forbidOnly: !!process.env.CI,
  updateSnapshots: "none",
  snapshotPathTemplate: "{testDir}/visual/__screenshots__/{projectName}/{arg}{ext}",
  reporter: "list",
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.001,
    },
  },
  use: {
    baseURL,
    browserName: "chromium",
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    deviceScaleFactor: 1,
    serviceWorkers: "block",
  },
  projects: [
    {
      name: "mobile",
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: "pnpm start --hostname 127.0.0.1 --port " + port,
    cwd: process.env.RECORD_APP,
    url: baseURL,
    reuseExistingServer: false,
  },
});
