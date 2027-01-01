import { test, expect } from "../guest";

test("起動先・ホーム画面アイコンとAPIのキャッシュ制御", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBe("/manifest.webmanifest");
  const response = await request.get(href!);
  expect(response.headers()["content-type"]).toContain("application/manifest+json");
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    name: "CalPlog",
    start_url: "/",
    scope: "/",
    display: "standalone",
  });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: "192x192" }),
      expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
    ]),
  );
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  expect(apple).toBeTruthy();
  for (const icon of [...manifest.icons, { src: apple, sizes: "180x180" }]) {
    const png = await request.get(icon.src);
    expect(png.headers()["content-type"]).toContain("image/png");
    const bytes = await png.body();
    expect(bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20)).toBe(icon.sizes);
  }
  const denied = await request.delete("/api/account");
  expect(denied.status()).toBe(401);
  expect(denied.headers()["cache-control"]).toContain("no-store");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(colorScheme + " 小画面・PCでの入力とフォーカス復帰", async ({ page, isMobile }) => {
    await page.emulateMedia({ colorScheme });
    if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/");
    const add = page.getByRole("button", { name: "食事を追加" });
    await add.focus();
    await page.keyboard.press("Enter");
    const search = page.getByRole("searchbox");
    await search.fill("とり");
    if (isMobile) await page.setViewportSize({ width: 320, height: 330 });
    await expect(
      page.getByRole("button", { name: /鶏むね肉 皮なし・生/ }).first(),
    ).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.keyboard.press("Escape");
    await expect(add).toBeFocused();
  });
}
