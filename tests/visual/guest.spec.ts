import { expect, test } from "../guest";

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });

    test("ゲストの入力前と計算後", async ({ page }) => {
      await page.goto("/");
      await expect(
        page.getByRole("button", { name: "Googleでログイン", exact: true }),
      ).toBeVisible();
      await expect(page).toHaveScreenshot(`home-${colorScheme}.png`, { fullPage: true });

      await page.getByRole("button", { name: "食事を追加" }).click();
      await page.getByRole("tab", { name: "直接入力" }).click();
      await page.getByPlaceholder("食材名", { exact: true }).fill("テスト食材");
      await page.getByPlaceholder("カロリー", { exact: true }).fill("120");
      await page.getByPlaceholder("タンパク質", { exact: true }).fill("8.5");
      await page.getByRole("button", { name: "追加する" }).click();
      await page.getByRole("button", { name: "完了" }).click();
      await expect(page.getByText("テスト食材", { exact: true })).toBeVisible();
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
