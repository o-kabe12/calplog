import { expect, test } from "../guest";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });

    test("ゲストの入力前と計算後", async ({ page }) => {
      const session = page.waitForResponse("**/api/auth/session");
      await page.goto("/");
      await session;
      await expect(page.getByRole("link", { name: "ログイン", exact: true })).toBeVisible();
      await expect(page).toHaveScreenshot(`home-${colorScheme}.png`, { fullPage: true });

      await page.getByPlaceholder("食材名", { exact: true }).fill("テスト食材");
      await page.getByPlaceholder("カロリー", { exact: true }).fill("120");
      await page.getByPlaceholder("たんぱく質", { exact: true }).fill("8.5");
      await page.getByRole("button", { name: "出力", exact: true }).click();
      await expect(page.getByText("120 kcal", { exact: true })).toBeVisible();
      await expect(page.getByText("8.5 g", { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "ログインして結果を保存" })).toBeVisible();
      await page.mouse.move(0, 0);
      await expect(page).toHaveScreenshot(`result-${colorScheme}.png`, { fullPage: true });
    });

    test("ログイン画面", async ({ page }) => {
      await page.goto("/login");
      await expect(page.getByRole("button", { name: "Googleでログイン" })).toBeVisible();
      await expect(page).toHaveScreenshot(`login-${colorScheme}.png`, { fullPage: true });
    });
  });
}
