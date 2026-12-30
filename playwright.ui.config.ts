import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:6206";
export default defineConfig({
  testDir: "./ui-tests",
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: { baseURL, locale: "ja-JP", serviceWorkers: "block" },
  webServer: {
    command:
      "pnpm exec vite preview --outDir storybook-static --host 127.0.0.1 --port 6206 --strictPort",
    url: baseURL,
  },
  projects: [
    { name: "small", use: { viewport: { width: 320, height: 640 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 880 } } },
  ],
});
