import { test as base, expect } from "@playwright/test";
export { expect };
export const test = base.extend({
  page: async ({ page, baseURL }, runTest) => {
    // A new context per test keeps the guest's localStorage empty.
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== baseURL) return route.abort();
      return route.continue();
    });
    await runTest(page);
  },
});
