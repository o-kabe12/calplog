import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "../guest";

test("ゲストがキーボードで計算でき、ホームにアクセシビリティ違反がない", async ({ page }) => {
  const session = page.waitForResponse("**/api/auth/session");
  await page.goto("/");
  await session;
  await expect(page.getByRole("heading", { name: "CalPlog" })).toBeVisible();
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      violations.map(({ id, nodes }) => [id, nodes.map((n) => [n.target, n.failureSummary])]),
    ).toEqual([]);
  };
  await scan();
  const name = page.getByRole("textbox", { name: "食材名" });
  await name.focus();
  await page.keyboard.type("test");
  for (const [label, value] of [
    ["カロリー", "120"],
    ["たんぱく質", "8.5"],
  ]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("spinbutton", { name: label })).toBeFocused();
    await page.keyboard.type(value);
  }
  for (const label of ["自由入力1行目を削除", "＋ 自由入力欄を追加", "出力"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: label })).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(page.getByText("120 kcal", { exact: true })).toBeVisible();
  await expect(page.getByText("8.5 g", { exact: true })).toBeVisible();
  await scan();
});
