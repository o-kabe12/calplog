import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .include(".cp-ui")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual(
    [],
  );
  expect(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll(".cp-ui")).every(
        (e) =>
          e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth + 1,
      ),
    ),
  ).toBe(true);
}
for (const colorScheme of ["light", "dark"] as const) {
  test(colorScheme, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/iframe.html?id=calplog-core--system&viewMode=story");
    const open = page.getByRole("button", { name: "食事を追加" });
    await expect(open).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(open).toHaveCSS(
      "background-color",
      colorScheme === "light" ? "rgb(17, 102, 78)" : "rgb(114, 219, 180)",
    );
    await audit(page);
    const favorite = page.getByRole("button", { name: /のお気に入り/ });
    await favorite.click();
    await expect(favorite).toHaveAttribute("aria-pressed", "false");
    await open.focus();
    await page.keyboard.press("Enter");
    const sheet = page.getByRole("dialog", { name: "食事を追加" });
    await expect(sheet.getByRole("button", { name: "完了" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(sheet.locator(":focus")).toHaveCount(1);
    await audit(page);
    await sheet.getByRole("tab", { name: "食材を検索" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(sheet.getByRole("tab", { name: "直接入力" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(sheet.getByLabel("今回の分量（ml）")).toBeVisible();
    for (const unit of ["kcal", "ml"]) {
      const box = await sheet.getByText(unit, { exact: true }).boundingBox();
      expect(box?.height).toBeLessThan(26);
    }
    await audit(page);
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    const remove = page.getByRole("button", { name: "アカウントとデータを削除" });
    await remove.click();
    await expect(page.getByRole("dialog", { name: "すべて削除しますか？" })).toBeVisible();
    await page.getByRole("button", { name: "キャンセル" }).click();
    await expect(remove).toBeFocused();
  });
}
test("入力状態とエラーの読み上げ", async ({ page }) => {
  await page.goto("/iframe.html?id=calplog-core--fields&viewMode=story");
  await expect(page.getByRole("alert")).toHaveCount(2);
  await expect(page.getByLabel("タンパク質（g）").first()).toHaveAccessibleDescription(
    "0以上の値を入力してください",
  );
  await expect(page.getByLabel("今回の分量（ml）").first()).toBeDisabled();
  await audit(page);
});
